import { json, type AdminContext } from '../../lib/admin-http.ts';
import { loadAdminSnapshot } from '../../lib/catalog-mutations.ts';

export const onRequestGet = async ({ env }: AdminContext) => json(200, { ok: true, ...(await loadAdminSnapshot(env.DB)) });
