import { json, readJson, type AdminContext } from '../../../lib/admin-http.ts';
import { createAttribute } from '../../../lib/catalog-mutations.ts';

export const onRequestPost = async ({ request, env }: AdminContext) => {
  await createAttribute(env.DB, await readJson(request), new Date().toISOString());
  return json(201, { ok: true });
};
