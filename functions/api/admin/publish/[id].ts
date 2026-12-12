import { ApiError, json, type AdminContext } from '../../../lib/admin-http.ts';
import { githubFor, refreshPublishStatus } from '../../../lib/publish.ts';

export const onRequestGet = async ({ env, params }: AdminContext) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, 'field_invalid', 'id');
  const status = await refreshPublishStatus(env.DB, githubFor(env), id, new Date());
  if (!status) throw new ApiError(404, 'publish_not_found', String(id));
  return json(200, { ok: true, ...status });
};
