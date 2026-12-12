import { json, type AdminContext } from '../../../lib/admin-http.ts';
import { githubFor, runPublish } from '../../../lib/publish.ts';

export const onRequestPost = async ({ env }: AdminContext) => {
  const result = await runPublish({ db: env.DB, github: githubFor(env), now: () => new Date() });
  if (result.ok) return json(202, result);
  if (result.reason === 'busy') return json(409, { ok: false, error: 'publish_busy' });
  return json(422, { ok: false, error: 'publish_invalid', issues: result.issues });
};
