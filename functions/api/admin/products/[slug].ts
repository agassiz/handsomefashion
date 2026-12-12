import { json, readJson, type AdminContext } from '../../../lib/admin-http.ts';
import { deleteProduct, parseProductInput, updateProduct } from '../../../lib/catalog-mutations.ts';

export const onRequestPut = async ({ request, env, params }: AdminContext) => {
  const product = await updateProduct(env.DB, String(params.slug), parseProductInput(await readJson(request)), new Date().toISOString());
  return json(200, { ok: true, product });
};

export const onRequestDelete = async ({ request, env, params }: AdminContext) => {
  const body = await readJson(request);
  await deleteProduct(env.DB, String(params.slug), body.confirm, new Date().toISOString());
  return json(200, { ok: true });
};
