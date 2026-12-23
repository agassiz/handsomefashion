import type { AdminContext } from '../../../lib/admin-http.ts';
import { readImage } from '../../../lib/admin-images.ts';
import { githubFor } from '../../../lib/publish.ts';

export const onRequestGet = async ({ env, params }: AdminContext) =>
  readImage(env.DB, String(params.key), (path) => githubFor(env).readFile(path));
