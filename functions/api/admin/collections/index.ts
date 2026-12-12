import { json, readJson, type AdminContext } from '../../../lib/admin-http.ts';
import { createCollection } from '../../../lib/catalog-mutations.ts';

export const onRequestPost = async ({ request, env }: AdminContext) => {
  await createCollection(env.DB, await readJson(request), new Date().toISOString());
  return json(201, { ok: true });
};
