// 后台鉴权：唯一管理员用固定用户名密码登录，登录成功后发放 HMAC 签名的会话 Cookie；
// 每个 /api/admin 请求都校验这个 Cookie，不依赖“页面藏起来”。
// 用户名和密码哈希只存在服务端 Secret 中；只接受 ADMIN_HOST 这个域名（*.pages.dev 等一律 403）。
import { ApiError, readJson, requireConfig, type AdminEnv } from './admin-http.ts';

export const SESSION_COOKIE = 'hf_admin_session';
export const SESSION_TTL_SECONDS = 12 * 60 * 60;
/** 同一 IP 在窗口期内连续失败达到次数即锁定一段时间 */
export const LOGIN_MAX_FAILURES = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const LOGIN_LOCK_MS = 15 * 60 * 1000;
/** Cloudflare Workers 的 PBKDF2 迭代次数上限为 100000 */
export const PBKDF2_ITERATIONS = 100_000;

const SAFE_METHODS = new Set(['GET', 'HEAD']);
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array {
  const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

/** 等长字节比较，耗时与内容无关 */
function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
}

async function pbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256));
}

/** 密码哈希格式：pbkdf2-sha256$<迭代次数>$<base64url 盐>$<base64url 哈希> */
export async function hashPassword(password: string, salt: Uint8Array = crypto.getRandomValues(new Uint8Array(16))): Promise<string> {
  const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2-sha256$${PBKDF2_ITERATIONS}$${toBase64Url(salt)}$${toBase64Url(hash)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  const iterations = Number(parts[1]);
  // 配置格式错误属于服务端问题，不能当作“密码错误”掩盖
  if (parts.length !== 4 || parts[0] !== 'pbkdf2-sha256' || !Number.isInteger(iterations) || iterations < 1 || iterations > PBKDF2_ITERATIONS) {
    throw new ApiError(500, 'server_not_configured', 'ADMIN_PASSWORD_HASH');
  }
  return constantTimeEqual(await pbkdf2(password, fromBase64Url(parts[2]), iterations), fromBase64Url(parts[3]));
}

function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

/** 会话内容：用户名 + 过期时间（秒），格式 <base64url(JSON)>.<base64url(HMAC)> */
export async function signSession(login: string, now: Date, secret: string): Promise<string> {
  const payload = toBase64Url(encoder.encode(JSON.stringify({ login, exp: Math.floor(now.getTime() / 1000) + SESSION_TTL_SECONDS })));
  const signature = await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(payload));
  return `${payload}.${toBase64Url(new Uint8Array(signature))}`;
}

/** 签名正确且未过期时返回用户名，否则返回 null */
export async function verifySession(token: string, now: Date, secret: string): Promise<string | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  let claims: unknown;
  try {
    const valid = await crypto.subtle.verify('HMAC', await hmacKey(secret), fromBase64Url(signature), encoder.encode(payload));
    if (!valid) return null;
    claims = JSON.parse(new TextDecoder().decode(fromBase64Url(payload)));
  } catch {
    return null;
  }
  if (!claims || typeof claims !== 'object') return null;
  const { login, exp } = claims as { login?: unknown; exp?: unknown };
  if (typeof login !== 'string' || typeof exp !== 'number') return null;
  return exp > now.getTime() / 1000 ? login : null;
}

function readCookie(request: Request, name: string): string | null {
  for (const part of (request.headers.get('cookie') ?? '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return null;
}

// 登录与后台都是同源请求，用 Strict 即可
const sessionCookie = (value: string, maxAge: number) =>
  `${SESSION_COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;

export const clearSessionCookie = () => sessionCookie('', 0);

function requireAdminHost(url: URL, env: AdminEnv): void {
  if (url.hostname !== env.ADMIN_HOST) throw new ApiError(403, 'wrong_host');
}

function requireCsrfHeader(request: Request): void {
  // 写操作必须带自定义请求头：跨站表单或脚本带不上它（跨域需预检，而我们不开放 CORS），用来防 CSRF
  if (!SAFE_METHODS.has(request.method) && request.headers.get('x-admin-request') !== '1') {
    throw new ApiError(403, 'csrf_header_missing');
  }
}

/** 返回已登录的管理员用户名；不通过时抛出 ApiError */
export async function authenticateAdmin(request: Request, env: AdminEnv, now: Date = new Date()): Promise<string> {
  requireCsrfHeader(request);

  const url = new URL(request.url);
  if (env.ADMIN_DEV_BYPASS === '1' && LOCAL_HOSTS.has(url.hostname)) {
    requireConfig(env, ['ADMIN_USERNAME']);
    return env.ADMIN_USERNAME;
  }

  requireConfig(env, ['ADMIN_HOST', 'ADMIN_USERNAME', 'SESSION_SECRET']);
  requireAdminHost(url, env);
  const token = readCookie(request, SESSION_COOKIE);
  const login = token ? await verifySession(token, now, env.SESSION_SECRET) : null;
  if (login === null) throw new ApiError(401, 'not_authenticated');
  // 改了用户名后，旧会话立即失效
  if (login !== env.ADMIN_USERNAME) throw new ApiError(401, 'not_authenticated');
  return login;
}

interface FailureRow {
  count: number;
  first_failed_at: string;
  locked_until: string | null;
}

/**
 * POST /api/auth/login：校验用户名密码，成功后发会话 Cookie。
 * 同一 IP 15 分钟内连续失败 5 次锁定 15 分钟（锁定期间即使密码正确也拒绝）。
 */
export async function login(request: Request, env: AdminEnv, now: Date): Promise<Response> {
  requireCsrfHeader(request);
  requireConfig(env, ['ADMIN_HOST', 'ADMIN_USERNAME', 'ADMIN_PASSWORD_HASH', 'SESSION_SECRET']);
  requireAdminHost(new URL(request.url), env);
  const ip = request.headers.get('cf-connecting-ip');
  if (!ip) throw new ApiError(400, 'client_ip_missing');

  const failure = await env.DB.prepare('SELECT count, first_failed_at, locked_until FROM login_failures WHERE ip = ?1')
    .bind(ip)
    .first<FailureRow>();
  if (failure?.locked_until && failure.locked_until > now.toISOString()) throw new ApiError(429, 'login_locked');

  const body = await readJson(request);
  const username = typeof body.username === 'string' ? body.username : '';
  const password = typeof body.password === 'string' ? body.password : '';
  // 用户名与密码都完整比对一遍，避免从响应耗时判断用户名是否正确
  const userOk = constantTimeEqual(await sha256(username), await sha256(env.ADMIN_USERNAME));
  const passOk = await verifyPassword(password, env.ADMIN_PASSWORD_HASH);

  if (!userOk || !passOk) {
    const windowStart = new Date(now.getTime() - LOGIN_WINDOW_MS).toISOString();
    const fresh = !failure || failure.first_failed_at <= windowStart;
    const count = fresh ? 1 : failure.count + 1;
    const lockedUntil = count >= LOGIN_MAX_FAILURES ? new Date(now.getTime() + LOGIN_LOCK_MS).toISOString() : null;
    await env.DB.prepare(
      `INSERT INTO login_failures (ip, count, first_failed_at, locked_until) VALUES (?1, ?2, ?3, ?4)
       ON CONFLICT (ip) DO UPDATE SET count = ?2, first_failed_at = ?3, locked_until = ?4`,
    )
      .bind(ip, count, fresh ? now.toISOString() : failure.first_failed_at, lockedUntil)
      .run();
    throw lockedUntil ? new ApiError(429, 'login_locked') : new ApiError(401, 'login_failed');
  }

  await env.DB.prepare('DELETE FROM login_failures WHERE ip = ?1').bind(ip).run();
  const session = await signSession(env.ADMIN_USERNAME, now, env.SESSION_SECRET);
  return new Response(JSON.stringify({ ok: true, login: env.ADMIN_USERNAME }), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Set-Cookie': sessionCookie(session, SESSION_TTL_SECONDS),
    },
  });
}
