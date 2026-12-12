import type { AdminContext } from '../../../lib/admin-http.ts';
import { readImage } from '../../../lib/admin-images.ts';

export const onRequestGet = async ({ env, params }: AdminContext) => readImage(env.DB, String(params.key));
