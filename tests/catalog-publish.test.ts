import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFromJson, catalogToSql, imageRowsFromFiles } from '../functions/lib/catalog-import.ts';
import type { ProductJson, TaxonomyJson } from '../functions/lib/catalog-model.ts';
import { runPublish, refreshPublishStatus } from '../functions/lib/publish.ts';
import { GitHubError, summarizeChecks, type GitHubClient, type TreeEntry } from '../functions/lib/github-publish.ts';
import { asD1, createDb, type FakeD1 } from './helpers/d1-sqlite.ts';

const root = new URL('../', import.meta.url);
// 固定样例：线上目录会随后台发布变化，测试不能依赖它的款数和内容
const fixtures = new URL('tests/fixtures/catalog/', root);
const products = JSON.parse(readFileSync(new URL('products.json', fixtures), 'utf8')) as ProductJson[];
const taxonomy = JSON.parse(readFileSync(new URL('taxonomy.json', fixtures), 'utf8')) as TaxonomyJson;
const imageFiles = JSON.parse(readFileSync(new URL('image-files.json', fixtures), 'utf8')) as string[];
const pagePaths = ['design/fabric.md', 'design/craft.md'];
const pageTexts = pagePaths.map((p) => readFileSync(new URL(`src/content/pages/${p}`, root), 'utf8'));
const NOW = new Date('2026-12-12T08:00:00.000Z');

async function seededDb(): Promise<FakeD1> {
  const db = createDb();
  const iso = '2026-12-01T00:00:00.000Z';
  await db.exec(catalogToSql(catalogFromJson(products, taxonomy, iso), imageRowsFromFiles(imageFiles, iso), iso));
  return db;
}

const storeImage = (db: FakeD1, key: string) =>
  db.prepare(`INSERT INTO image_data (image_key, part, base64) VALUES (?1, 0, '/9j/')`).bind(key).run();
const storedParts = async (db: FakeD1, key: string) =>
  (await db.prepare('SELECT COUNT(*) AS n FROM image_data WHERE image_key = ?1').bind(key).first<{ n: number }>())?.n;

interface Recorded {
  blobs: { content: string; encoding: string }[];
  trees: { base: string; entries: { path: string; sha: string | null }[] }[];
  commits: { message: string; tree: string; parent: string }[];
  refs: string[];
}

function fakeGitHub(options: { failUpdateRefTimes?: number; failOn?: 'listTree' } = {}) {
  const rec: Recorded = { blobs: [], trees: [], commits: [], refs: [] };
  let head = { commitSha: 'head-1', treeSha: 'tree-1' };
  let updateRefFailures = options.failUpdateRefTimes ?? 0;
  const tree: TreeEntry[] = [
    ...imageFiles.map((f) => ({ path: `src/assets/images/catalog/${f}`, type: 'blob' as const, sha: `img-${f}` })),
    ...pagePaths.map((p, i) => ({ path: `src/content/pages/${p}`, type: 'blob' as const, sha: `page-${i}` })),
  ];
  const client: GitHubClient = {
    async headCommit() {
      return head;
    },
    async listTree() {
      if (options.failOn === 'listTree') throw new GitHubError('GitHub GET /git/trees 失败（401）', 401);
      return tree;
    },
    async readBlobText(sha: string) {
      return pageTexts[Number(sha.replace('page-', ''))];
    },
    async readFile(path: string): Promise<Uint8Array> {
      throw new Error(`测试未提供文件：${path}`);
    },
    async createBlob(content: string, encoding: 'utf-8' | 'base64') {
      rec.blobs.push({ content, encoding });
      return `blob-${rec.blobs.length}`;
    },
    async createTree(base: string, entries: { path: string; sha: string | null }[]) {
      rec.trees.push({ base, entries });
      return `newtree-${rec.trees.length}`;
    },
    async createCommit(message: string, treeSha: string, parent: string) {
      rec.commits.push({ message, tree: treeSha, parent });
      return `commit-${rec.commits.length}`;
    },
    async updateRef(sha: string) {
      if (updateRefFailures > 0) {
        updateRefFailures--;
        head = { commitSha: 'head-2', treeSha: 'tree-2' };
        throw new GitHubError('GitHub PATCH 失败（422）', 422);
      }
      rec.refs.push(sha);
    },
    async commitChecks() {
      return { runs: [], statuses: [] };
    },
  };
  return { client, rec };
}

test('无改动发布：只提交两个 JSON，不增删图片，网址全部锁定', async () => {
  const db = await seededDb();
  const { client, rec } = fakeGitHub();
  const result = await runPublish({ db: asD1(db), github: client, now: () => NOW });

  assert.equal(result.ok, true);
  assert.ok(result.ok);
  assert.deepEqual(result.summary, { products: 116, addedImages: 0, removedImages: 0 });
  assert.deepEqual(rec.trees[0].entries.map((e) => e.path), ['src/data/catalog/products.json', 'src/data/catalog/taxonomy.json']);
  assert.equal(rec.trees[0].base, 'tree-1');
  assert.equal(rec.commits[0].parent, 'head-1');
  assert.deepEqual(rec.refs, ['commit-1']);

  const row = await db.prepare('SELECT status, commit_sha FROM publishes WHERE id = ?1').bind(result.publishId).first<{ status: string; commit_sha: string }>();
  assert.deepEqual({ ...row }, { status: 'building', commit_sha: 'commit-1' });
});

test('新产品带新图：图片从 D1 分段拼回 base64 提交，首次发布时间写入', async () => {
  const db = await seededDb();
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
  const b64 = Buffer.from(jpeg).toString('base64');
  await db.exec(`INSERT INTO images (key, content_type, in_repo, uploaded_at)
                 VALUES ('new-tee-1', 'image/jpeg', 0, '2026-12-12');
                 INSERT INTO image_data (image_key, part, base64) VALUES ('new-tee-1', 1, '${b64.slice(4)}'), ('new-tee-1', 0, '${b64.slice(0, 4)}');`);
  const base = products[0];
  await db
    .prepare(`INSERT INTO products (slug, sku, title, category, subcategory, attrs, moq, lead_time, summary, body, specs, images,
              collection, tags, featured, sort_order, generated, status, position, first_published_at, updated_at)
              VALUES ('new-tee', 'HF-NEW-1', 'New Tee', ?1, ?2, ?3, '50 pcs', '15-20 days', 'S', '[]', '[]', '["new-tee-1"]',
              NULL, '[]', 0, 500, 0, 'published', 999, NULL, '2026-12-12')`)
    .bind(base.category, base.subcategory, JSON.stringify(base.attrs))
    .run();

  const { client, rec } = fakeGitHub();
  const result = await runPublish({
    db: asD1(db),
    github: client,
    now: () => NOW,
  });
  assert.ok(result.ok);
  assert.equal(result.summary.addedImages, 1);
  const imgEntry = rec.trees[0].entries.find((e) => e.path === 'src/assets/images/catalog/new-tee-1.jpg');
  assert.ok(imgEntry);
  const blob = rec.blobs.find((b) => b.encoding === 'base64');
  assert.equal(blob?.content, Buffer.from(jpeg).toString('base64'));

  const exported = JSON.parse(rec.blobs[0].content) as ProductJson[];
  assert.equal(exported.at(-1)?.slug, 'new-tee');

  const p = await db.prepare(`SELECT first_published_at FROM products WHERE slug = 'new-tee'`).first<{ first_published_at: string }>();
  assert.equal(p?.first_published_at, NOW.toISOString());
  const img = await db.prepare(`SELECT in_repo FROM images WHERE key = 'new-tee-1'`).first<{ in_repo: number }>();
  assert.equal(img?.in_repo, 1);
  // 内容已进仓库，D1 不再保留副本
  assert.equal(await storedParts(db, 'new-tee-1'), 0);
});

test('发布后只清理上架产品的图片内容：草稿图保留，提交失败时一张都不清理', async () => {
  const db = await seededDb();
  const [live, draft] = [products[0].images[0], 'draft-only'];
  await db.exec(`INSERT INTO images (key, content_type, in_repo, uploaded_at) VALUES ('${draft}', 'image/jpeg', 0, '2026-12-12');`);
  await storeImage(db, live);
  await storeImage(db, draft);

  await assert.rejects(runPublish({ db: asD1(db), github: fakeGitHub({ failOn: 'listTree' }).client, now: () => NOW }));
  assert.equal(await storedParts(db, live), 1);

  const result = await runPublish({ db: asD1(db), github: fakeGitHub().client, now: () => NOW });
  assert.ok(result.ok);
  assert.equal(await storedParts(db, live), 0);
  assert.equal(await storedParts(db, draft), 1);
});

test('下架产品的图只剩仓库一份时，不从仓库删除', async () => {
  const db = await seededDb();
  await db.prepare(`UPDATE products SET status = 'unpublished' WHERE slug = ?1`).bind(products[0].slug).run();
  const { client, rec } = fakeGitHub();
  const result = await runPublish({ db: asD1(db), github: client, now: () => NOW });
  assert.ok(result.ok);
  assert.deepEqual(rec.trees[0].entries.filter((e) => e.sha === null), []);
});

test('下架后不再使用的图被删除，但内页引用的图与仍被共享的图保留', async () => {
  const db = await seededDb();
  const pageKey = 'mens-tees-01-front'; // craft.md 引用
  // 找一张没被内页引用的图，并把引用它的产品全部下架
  const users = (key: string) => products.filter((p) => p.images.includes(key)).map((p) => p.slug);
  const freeKey = products.flatMap((p) => p.images).find((k) => k !== pageKey && !pageTexts.some((t) => t.includes(k)))!;
  const toUnpublish = new Set([...users(pageKey), ...users(freeKey)]);
  for (const slug of toUnpublish) {
    await db.prepare(`UPDATE products SET status = 'unpublished' WHERE slug = ?1`).bind(slug).run();
  }
  for (const file of imageFiles) await storeImage(db, file.replace(/\.[a-z]+$/, '')); // D1 留有副本的图才允许从仓库删除
  const stillUsed = new Set(products.filter((p) => !toUnpublish.has(p.slug)).flatMap((p) => p.images));

  const { client, rec } = fakeGitHub();
  const result = await runPublish({ db: asD1(db), github: client, now: () => NOW });
  assert.ok(result.ok);
  const removed = rec.trees[0].entries.filter((e) => e.sha === null).map((e) => e.path);
  assert.ok(!removed.some((p) => p.includes(`/${pageKey}.`)), '内页引用的图不能删');
  for (const path of removed) {
    const key = path.split('/').pop()!.replace(/\.[a-z]+$/, '');
    assert.ok(!stillUsed.has(key), `仍被上架产品使用的图被删：${key}`);
  }
  // 引用 freeKey 的产品已全部下架，且内页没引用它，必须被删除
  assert.ok(!stillUsed.has(freeKey));
  assert.ok(removed.some((p) => p.includes(`/${freeKey}.`)), `未被引用的图没有删除：${freeKey}`);
});

test('校验不通过时不占用发布、不访问 GitHub', async () => {
  const db = await seededDb();
  await db.prepare(`UPDATE products SET images = '["does-not-exist"]' WHERE slug = ?1`).bind(products[0].slug).run();
  const { client, rec } = fakeGitHub();
  const result = await runPublish({ db: asD1(db), github: client, now: () => NOW });
  assert.equal(result.ok, false);
  assert.ok(!result.ok && result.reason === 'invalid');
  assert.ok(!result.ok && result.reason === 'invalid' && result.issues.some((i) => i.code === 'image_missing'));
  assert.equal(rec.blobs.length, 0);
  const count = await db.prepare('SELECT COUNT(*) AS n FROM publishes').first<{ n: number }>();
  assert.equal(count?.n, 0);
});

test('已有发布在提交中时拒绝；超时的中断记录不再阻挡', async () => {
  const db = await seededDb();
  await db.exec(`INSERT INTO publishes (status, created_at) VALUES ('committing', '${new Date(NOW.getTime() - 60_000).toISOString()}')`);
  const busy = await runPublish({ db: asD1(db), github: fakeGitHub().client, now: () => NOW });
  assert.deepEqual(busy, { ok: false, reason: 'busy' });

  const later = new Date(NOW.getTime() + 11 * 60_000);
  const ok = await runPublish({ db: asD1(db), github: fakeGitHub().client, now: () => later });
  assert.equal(ok.ok, true);
});

test('main 被并发推进时基于新 head 重试一次', async () => {
  const db = await seededDb();
  const { client, rec } = fakeGitHub({ failUpdateRefTimes: 1 });
  const result = await runPublish({ db: asD1(db), github: client, now: () => NOW });
  assert.ok(result.ok);
  assert.equal(rec.commits.length, 2);
  assert.equal(rec.commits[1].parent, 'head-2');
  assert.equal(rec.trees[1].base, 'tree-2');
});

test('GitHub 出错时发布记录为失败，错误信息不含令牌', async () => {
  const db = await seededDb();
  const { client } = fakeGitHub({ failOn: 'listTree' });
  await assert.rejects(runPublish({ db: asD1(db), github: client, now: () => NOW }), GitHubError);
  const row = await db.prepare('SELECT status, error FROM publishes ORDER BY id DESC').first<{ status: string; error: string }>();
  assert.equal(row?.status, 'failure');
  assert.match(row?.error ?? '', /401/);
});

test('构建状态汇总与写回', async () => {
  assert.equal(summarizeChecks({ runs: [], statuses: [] }).state, 'building');
  assert.equal(
    summarizeChecks({ runs: [{ name: 'Cloudflare Pages', status: 'in_progress', conclusion: null, html_url: null, details_url: 'u' }], statuses: [] }).state,
    'building',
  );
  assert.deepEqual(
    summarizeChecks({ runs: [], statuses: [{ context: 'Cloudflare Pages', state: 'failure', target_url: 'log' }] }),
    { state: 'failure', url: 'log' },
  );
  assert.equal(
    summarizeChecks({ runs: [{ name: 'Cloudflare Pages', status: 'completed', conclusion: 'success', html_url: null, details_url: 'u' }], statuses: [] }).state,
    'success',
  );

  const db = await seededDb();
  // 5 分钟前提交，尚未超时
  await db.exec(`INSERT INTO publishes (status, commit_sha, created_at) VALUES ('building', 'abc', '2026-12-12T07:55:00.000Z')`);
  const github = fakeGitHub().client;
  github.commitChecks = async () => ({
    runs: [{ name: 'Cloudflare Pages', status: 'completed', conclusion: 'success', html_url: null, details_url: 'u' }],
    statuses: [],
  });
  const status = await refreshPublishStatus(asD1(db), github, 1, NOW);
  assert.equal(status?.state, 'success');
  const row = await db.prepare('SELECT status FROM publishes WHERE id = 1').first<{ status: string }>();
  assert.equal(row?.status, 'success');
});

test('构建状态超过 30 分钟仍未出结果时记为失败，不再阻挡发布按钮', async () => {
  const db = await seededDb();
  await db.exec(`INSERT INTO publishes (status, commit_sha, created_at) VALUES ('building', 'abc', '2026-12-12T07:00:00.000Z')`);
  const github = fakeGitHub().client;
  github.commitChecks = async () => ({ runs: [], statuses: [] });
  const status = await refreshPublishStatus(asD1(db), github, 1, NOW);
  assert.deepEqual(status, { state: 'failure', url: null });
  const row = await db.prepare('SELECT status, error FROM publishes WHERE id = 1').first<{ status: string; error: string }>();
  assert.deepEqual({ ...row }, { status: 'failure', error: 'build_status_timeout' });
});

test('超过 30 分钟才查询时，以 GitHub 上的实际构建结果为准', async () => {
  const cloudflare = (status: string, conclusion: string | null) => ({
    runs: [{ name: 'Cloudflare Pages', status, conclusion, html_url: null, details_url: 'u' }],
    statuses: [],
  });
  const refresh = async (checks: Record<string, ReturnType<typeof cloudflare> | 'error'>) => {
    const db = await seededDb();
    await db.exec(`INSERT INTO publishes (status, commit_sha, created_at) VALUES ('building', 'abc', '2026-12-12T07:00:00.000Z')`);
    const github = fakeGitHub().client;
    github.commitChecks = async (sha: string) => {
      const result = checks[sha];
      if (result === 'error') throw new GitHubError('GitHub GET /check-runs 失败（401）', 401);
      return result;
    };
    await refreshPublishStatus(asD1(db), github, 1, NOW);
    return { ...(await db.prepare('SELECT status, error FROM publishes WHERE id = 1').first<{ status: string; error: string | null }>()) };
  };

  // 发布时页面被关掉，之后才回来查询
  assert.deepEqual(await refresh({ abc: cloudflare('completed', 'success') }), { status: 'success', error: null });
  assert.deepEqual(await refresh({ abc: cloudflare('completed', 'failure') }), { status: 'failure', error: null });
  // 该提交的构建被后来的提交取代、状态停在进行中：分支最新提交已构建成功，内容已上线
  assert.deepEqual(await refresh({ abc: cloudflare('in_progress', null), 'head-1': cloudflare('completed', 'success') }), {
    status: 'success',
    error: null,
  });
  // 最新提交失败不能说明这次发布的结果；令牌读不到状态时也不能一直阻挡发布按钮
  const timeout = { status: 'failure', error: 'build_status_timeout' };
  assert.deepEqual(await refresh({ abc: cloudflare('in_progress', null), 'head-1': cloudflare('completed', 'failure') }), timeout);
  assert.deepEqual(await refresh({ abc: 'error' }), timeout);
});

test('没有待删图片时不读取内页 Markdown（节省外部请求）', async () => {
  const db = await seededDb();
  const { client } = fakeGitHub();
  let reads = 0;
  const original = client.readBlobText;
  client.readBlobText = async (sha: string) => {
    reads++;
    return original(sha);
  };
  const result = await runPublish({ db: asD1(db), github: client, now: () => NOW });
  assert.ok(result.ok);
  assert.equal(reads, 0);
});

test('两个构建状态接口一个失败时用另一个的结果，都失败才报错', async () => {
  const { createGitHubClient } = await import('../functions/lib/github-publish.ts');
  const respond = (routes: Record<string, number | object>) =>
    (async (input: RequestInfo | URL) => {
      const url = String(input);
      const key = Object.keys(routes).find((k) => url.endsWith(k))!;
      const value = routes[key];
      return typeof value === 'number' ? new Response('{}', { status: value }) : new Response(JSON.stringify(value), { status: 200 });
    }) as typeof fetch;
  const config = { token: 't', repo: 'o/r', branch: 'main' };

  const onlyStatus = createGitHubClient(config, respond({ '/check-runs': 403, '/status': { statuses: [{ context: 'cf', state: 'success', target_url: 'u' }] } }));
  assert.equal(summarizeChecks(await onlyStatus.commitChecks('abc')).state, 'success');

  const bothFail = createGitHubClient(config, respond({ '/check-runs': 403, '/status': 403 }));
  await assert.rejects(bothFail.commitChecks('abc'), GitHubError);
});
