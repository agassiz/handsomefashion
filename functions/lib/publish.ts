// 一键发布：校验 → 导出 JSON → 规划图片增删 → 提交到 GitHub → 更新数据库状态。
import { exportCatalog } from './catalog-export.ts';
import { requireConfig, type AdminEnv } from './admin-http.ts';
import { loadCatalogState, loadImages } from './catalog-store.ts';
import { validateForPublish, type Issue } from './catalog-validate.ts';
import { loadImageBase64, loadStoredImageKeys } from './admin-images.ts';
import {
  CATALOG_DIR,
  commitCatalog,
  imagePath,
  pageImageRefs,
  planImages,
  createGitHubClient,
  GitHubError,
  summarizeChecks,
  type BuildState,
  type GitHubClient,
} from './github-publish.ts';

export function githubFor(env: AdminEnv): GitHubClient {
  requireConfig(env, ['GITHUB_TOKEN', 'GITHUB_REPO', 'GITHUB_BRANCH']);
  return createGitHubClient({ token: env.GITHUB_TOKEN!, repo: env.GITHUB_REPO, branch: env.GITHUB_BRANCH });
}

// 超过这个时间仍处于“提交中”的记录视为中断，不再阻止新的发布
const STALE_COMMITTING_MS = 10 * 60 * 1000;
// 提交后超过这个时间仍拿不到构建结果（如构建未触发、令牌读不到状态），记为失败，避免界面一直显示“构建中”
const BUILD_TIMEOUT_MS = 30 * 60 * 1000;
export const BUILD_TIMEOUT_ERROR = 'build_status_timeout';

export interface PublishSummary {
  products: number;
  addedImages: number;
  removedImages: number;
}

export type PublishResult =
  | { ok: true; publishId: number; commitSha: string; summary: PublishSummary }
  | { ok: false; reason: 'invalid'; issues: Issue[] }
  | { ok: false; reason: 'busy' };

export interface PublishDeps {
  db: D1Database;
  github: GitHubClient;
  now: () => Date;
}

export async function runPublish(deps: PublishDeps): Promise<PublishResult> {
  const { db, github } = deps;
  const now = deps.now();
  const nowIso = now.toISOString();

  const state = await loadCatalogState(db);
  const images = await loadImages(db);
  const files = exportCatalog(state);
  const issues = validateForPublish(state, files.products, new Set(images.map((i) => i.key)));
  if (issues.length > 0) return { ok: false, reason: 'invalid', issues };

  // 同一时间只允许一个发布在提交中（单条语句，避免并发点击各自插入）
  const staleBefore = new Date(now.getTime() - STALE_COMMITTING_MS).toISOString();
  const claim = await db
    .prepare(
      `INSERT INTO publishes (status, created_at)
       SELECT 'committing', ?1
       WHERE NOT EXISTS (SELECT 1 FROM publishes WHERE status = 'committing' AND created_at > ?2)`,
    )
    .bind(nowIso, staleBefore)
    .run();
  if (claim.meta.changes !== 1) return { ok: false, reason: 'busy' };
  const publishId = claim.meta.last_row_id;

  try {
    const head = await github.headCommit();
    const tree = await github.listTree(head.treeSha);
    // 发布过的图在 D1 里没有副本，仓库是唯一一份：产品下架后也不能从仓库删除
    const stored = await loadStoredImageKeys(db);
    const repoOnly = new Set(images.map((i) => i.key).filter((key) => !stored.has(key)));
    // 先不考虑内页引用算一次；只有存在待删图片时才去读内页 Markdown（每篇一次 GitHub 请求）
    let plan = planImages(files.products, images, tree, repoOnly);
    if (plan.remove.length > 0) {
      const pageFiles = tree.filter((e) => e.type === 'blob' && e.path.startsWith('src/content/pages/') && e.path.endsWith('.md'));
      const pageTexts = await Promise.all(pageFiles.map((e) => github.readBlobText(e.sha)));
      plan = planImages(files.products, images, tree, new Set([...repoOnly, ...pageImageRefs(pageTexts)]));
    }

    const newImages = [];
    for (const image of plan.add) {
      const base64 = await loadImageBase64(db, image.key);
      if (base64 === null) throw new Error(`数据库中没有图片内容：${image.key}`);
      newImages.push({ path: imagePath(image), base64 });
    }

    const summary: PublishSummary = {
      products: files.products.length,
      addedImages: plan.add.length,
      removedImages: plan.remove.length,
    };
    const commitSha = await commitCatalog(
      github,
      {
        productsJson: files.productsJson,
        taxonomyJson: files.taxonomyJson,
        newImages,
        removePaths: plan.remove,
        message: `chore: 后台发布产品目录（上架 ${summary.products} 款，新增图片 ${summary.addedImages} 张，删除图片 ${summary.removedImages} 张）`,
      },
      head,
    );

    const removedKeys = plan.remove.map((p) => p.slice(CATALOG_DIR.length + 1).replace(/\.[a-z]+$/i, ''));
    // 提交成功后，上架产品的图都已在仓库里
    const publishedKeys = JSON.stringify([...new Set(files.products.flatMap((p) => p.images))]);
    await db.batch([
      db
        .prepare(`UPDATE publishes SET status = 'building', commit_sha = ?1, summary = ?2 WHERE id = ?3`)
        .bind(commitSha, JSON.stringify(summary), publishId),
      // 首次上线即锁定网址
      db.prepare(`UPDATE products SET first_published_at = ?1 WHERE status = 'published' AND first_published_at IS NULL`).bind(nowIso),
      db.prepare('UPDATE categories SET first_published_at = ?1 WHERE first_published_at IS NULL').bind(nowIso),
      db.prepare('UPDATE collections SET first_published_at = ?1 WHERE first_published_at IS NULL').bind(nowIso),
      db.prepare('UPDATE images SET in_repo = 1 WHERE key IN (SELECT value FROM json_each(?1))').bind(publishedKeys),
      // 不再重复占用 D1 空间（免费版单库 500MB）：此后后台预览从仓库读取
      db.prepare('DELETE FROM image_data WHERE image_key IN (SELECT value FROM json_each(?1))').bind(publishedKeys),
      ...removedKeys.map((key) => db.prepare('UPDATE images SET in_repo = 0 WHERE key = ?1').bind(key)),
      db.prepare(`INSERT INTO meta (key, value) VALUES ('last_published_at', ?1)
                  ON CONFLICT(key) DO UPDATE SET value = excluded.value`).bind(nowIso),
    ]);

    return { ok: true, publishId, commitSha, summary };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await db
      .prepare(`UPDATE publishes SET status = 'failure', error = ?1, finished_at = ?2 WHERE id = ?3`)
      .bind(message, nowIso, publishId)
      .run();
    throw error;
  }
}

/**
 * 超时后再查一次实际结果：发布时页面可能早已关闭，构建其实已经完成。
 * 提交的构建被后来的提交取代时，状态会一直停在进行中；分支最新提交包含这次发布，它构建成功即表示内容已上线。
 * GitHub 读不到时按“没有结果”处理，由调用方记为超时，不阻挡下一次发布。
 */
async function lateBuildResult(github: GitHubClient, commitSha: string): Promise<{ state: BuildState; url: string | null }> {
  try {
    const own = summarizeChecks(await github.commitChecks(commitSha));
    if (own.state !== 'building') return own;
    const head = await github.headCommit();
    const latest = summarizeChecks(await github.commitChecks(head.commitSha));
    if (latest.state === 'success') return latest;
  } catch (error) {
    if (!(error instanceof GitHubError)) throw error;
  }
  return { state: 'building', url: null };
}

/** 查询构建结果；完成后写回发布记录，之后不再访问 GitHub */
export async function refreshPublishStatus(
  db: D1Database,
  github: GitHubClient,
  publishId: number,
  now: Date,
): Promise<{ state: BuildState | 'committing'; url: string | null } | null> {
  const row = await db
    .prepare('SELECT status, commit_sha, created_at FROM publishes WHERE id = ?1')
    .bind(publishId)
    .first<{ status: string; commit_sha: string | null; created_at: string }>();
  if (!row) return null;
  if (row.status === 'committing') return { state: 'committing', url: null };
  if (row.status === 'success' || row.status === 'failure' || !row.commit_sha) {
    return { state: row.status === 'success' ? 'success' : 'failure', url: null };
  }

  const timedOut = now.getTime() - new Date(row.created_at).getTime() > BUILD_TIMEOUT_MS;
  const result = timedOut
    ? await lateBuildResult(github, row.commit_sha)
    : summarizeChecks(await github.commitChecks(row.commit_sha));
  if (timedOut && result.state === 'building') {
    await db
      .prepare(`UPDATE publishes SET status = 'failure', error = ?1, finished_at = ?2 WHERE id = ?3`)
      .bind(BUILD_TIMEOUT_ERROR, now.toISOString(), publishId)
      .run();
    return { state: 'failure', url: null };
  }

  if (result.state !== 'building') {
    await db
      .prepare('UPDATE publishes SET status = ?1, finished_at = ?2 WHERE id = ?3')
      .bind(result.state, now.toISOString(), publishId)
      .run();
  }
  return result;
}
