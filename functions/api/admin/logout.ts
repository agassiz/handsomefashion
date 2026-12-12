// 退出登录：清除会话 Cookie（经过鉴权中间件，需带 X-Admin-Request 头）。
import { clearSessionCookie } from '../../lib/admin-auth.ts';
import type { AdminContext } from '../../lib/admin-http.ts';

export const onRequestPost = async (_context: AdminContext) =>
  new Response(JSON.stringify({ ok: true }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Set-Cookie': clearSessionCookie() },
  });
