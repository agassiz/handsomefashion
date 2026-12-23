import { ApiError, json, readJson, type AdminContext } from '../../../lib/admin-http.ts';
import { createProduct, loadAdminProducts, parseProductInput } from '../../../lib/catalog-mutations.ts';

export const onRequestGet = async ({ request, env }: AdminContext) => {
  const offset = Number(new URL(request.url).searchParams.get('offset') ?? '0');
  if (!Number.isInteger(offset) || offset < 0) throw new ApiError(400, 'field_invalid', 'offset');
  return json(200, { ok: true, products: await loadAdminProducts(env.DB, offset) });
};

export const onRequestPost = async ({ request, env }: AdminContext) => {
  const product = await createProduct(env.DB, parseProductInput(await readJson(request)), new Date().toISOString());
  return json(201, { ok: true, product });
};
