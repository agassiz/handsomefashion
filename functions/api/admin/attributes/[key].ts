import { json, readJson, type AdminContext } from '../../../lib/admin-http.ts';
import { deleteAttribute, updateAttribute } from '../../../lib/catalog-mutations.ts';

export const onRequestPut = async ({ request, env, params }: AdminContext) => {
  await updateAttribute(env.DB, String(params.key), await readJson(request), new Date().toISOString());
  return json(200, { ok: true });
};

export const onRequestDelete = async ({ env, params }: AdminContext) => {
  await deleteAttribute(env.DB, String(params.key), new Date().toISOString());
  return json(200, { ok: true });
};
