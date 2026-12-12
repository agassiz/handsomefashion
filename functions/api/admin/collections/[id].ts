import { json, readJson, type AdminContext } from '../../../lib/admin-http.ts';
import { deleteCollection, updateCollection } from '../../../lib/catalog-mutations.ts';

export const onRequestPut = async ({ request, env, params }: AdminContext) => {
  await updateCollection(env.DB, String(params.id), await readJson(request), new Date().toISOString());
  return json(200, { ok: true });
};

export const onRequestDelete = async ({ env, params }: AdminContext) => {
  await deleteCollection(env.DB, String(params.id), new Date().toISOString());
  return json(200, { ok: true });
};
