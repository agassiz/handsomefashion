import { json, type AdminContext } from '../../../lib/admin-http.ts';
import { uploadImage } from '../../../lib/admin-images.ts';

export const onRequestPost = async ({ request, env }: AdminContext) =>
  json(201, { ok: true, ...(await uploadImage(env.DB, request, new Date())) });
