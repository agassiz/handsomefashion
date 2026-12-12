import { json, readJson, type AdminContext } from '../../../lib/admin-http.ts';
import { createProduct, parseProductInput } from '../../../lib/catalog-mutations.ts';

export const onRequestPost = async ({ request, env }: AdminContext) => {
  const product = await createProduct(env.DB, parseProductInput(await readJson(request)), new Date().toISOString());
  return json(201, { ok: true, product });
};
