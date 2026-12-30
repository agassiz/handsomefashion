// 后台 API 的公共部分：环境变量、JSON 响应、请求体读取与业务错误。

export interface AdminEnv {
  DB: D1Database;
  /** 后台唯一允许的域名，例：www.handsomefashionfactory.com */
  ADMIN_HOST: string;
  /** Secret：唯一管理员的用户名 */
  ADMIN_USERNAME: string;
  /** Secret：管理员密码的 PBKDF2 哈希，由 scripts/hash-admin-password.ts 生成 */
  ADMIN_PASSWORD_HASH: string;
  /** Secret：会话 Cookie 的 HMAC 签名密钥（随机长字符串，更换即让所有会话失效） */
  SESSION_SECRET: string;
  /** owner/name */
  GITHUB_REPO: string;
  GITHUB_BRANCH: string;
  /** Secret：细粒度令牌，仅本仓库 Contents 读写 + Commit statuses 只读 */
  GITHUB_TOKEN?: string;
  /** 仅本地使用：为 1 且请求来自 localhost 时跳过登录校验 */
  ADMIN_DEV_BYPASS?: string;
}

export interface AdminData extends Record<string, unknown> {
  adminLogin: string;
}

export type AdminContext = EventContext<AdminEnv, string, AdminData>;

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

export function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

/** 可预期的业务错误：code 供后台界面按语言显示，detail 是出问题的对象 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly detail: string | undefined;
  constructor(status: number, code: string, detail?: string) {
    super(code);
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

export function errorResponse(error: unknown): Response {
  if (error instanceof ApiError) {
    return json(error.status, { ok: false, error: error.code, detail: error.detail });
  }
  // 未预期的错误只记录消息，不把内部细节返回给前端
  console.error('Admin API error:', error instanceof Error ? error.message : String(error));
  return json(500, { ok: false, error: 'internal_error' });
}

const MAX_JSON_BYTES = 256 * 1024;

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  if (!(request.headers.get('content-type') ?? '').toLowerCase().includes('application/json')) {
    throw new ApiError(415, 'json_required');
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_JSON_BYTES) throw new ApiError(413, 'payload_too_large');
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new ApiError(400, 'malformed_json');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ApiError(400, 'malformed_json');
  return body as Record<string, unknown>;
}

export function requireConfig<K extends keyof AdminEnv>(env: AdminEnv, keys: K[]): void {
  const missing = keys.filter((k) => !env[k]);
  // 只返回缺少的变量名，不涉及取值
  if (missing.length > 0) throw new ApiError(500, 'server_not_configured', missing.join(', '));
}
