// 管理员登录：校验用户名密码并发放会话 Cookie（不经过 /api/admin 的鉴权中间件）。
import { login } from '../../lib/admin-auth.ts';
import { errorResponse, type AdminEnv } from '../../lib/admin-http.ts';

export const onRequestPost = async ({ request, env }: EventContext<AdminEnv, string, Record<string, unknown>>) => {
  try {
    return await login(request, env, new Date());
  } catch (error) {
    return errorResponse(error);
  }
};
