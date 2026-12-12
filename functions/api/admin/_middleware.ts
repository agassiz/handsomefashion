// 所有 /api/admin/* 请求先在这里校验管理员身份，业务错误统一转成 JSON。
import { authenticateAdmin } from '../../lib/admin-auth.ts';
import { errorResponse, type AdminContext } from '../../lib/admin-http.ts';

export const onRequest = async (context: AdminContext): Promise<Response> => {
  try {
    context.data.adminLogin = await authenticateAdmin(context.request, context.env);
    return await context.next();
  } catch (error) {
    return errorResponse(error);
  }
};
