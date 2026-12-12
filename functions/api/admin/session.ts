import { json, type AdminContext } from '../../lib/admin-http.ts';

export const onRequestGet = async ({ data }: AdminContext) => json(200, { ok: true, login: data.adminLogin });
