import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { authenticateAdmin, hashPassword, login, signSession, verifyPassword, SESSION_TTL_SECONDS } from '../functions/lib/admin-auth.ts';
import { ApiError, type AdminEnv } from '../functions/lib/admin-http.ts';
import { catalogFromJson, catalogToSql, imageRowsFromFiles } from '../functions/lib/catalog-import.ts';
import type { ProductJson, TaxonomyJson } from '../functions/lib/catalog-model.ts';
import {
  createProduct,
  deleteCategory,
  deleteCollection,
  deleteProduct,
  ADMIN_PRODUCTS_PAGE,
  loadAdminProducts,
  loadAdminSnapshot,
  parseProductInput,
  updateAttribute,
  updateCategory,
  updateCollection,
  updateProduct,
  createCategory,
} from '../functions/lib/catalog-mutations.ts';
import { IMAGE_PART_CHARS, readImage, uploadImage } from '../functions/lib/admin-images.ts';
import { GitHubError } from '../functions/lib/github-publish.ts';
import { asD1, createDb } from './helpers/d1-sqlite.ts';

const root = new URL('../', import.meta.url);
// 固定样例：线上目录会随后台发布变化，测试不能依赖它的款数和内容
const fixtures = new URL('tests/fixtures/catalog/', root);
const products = JSON.parse(readFileSync(new URL('products.json', fixtures), 'utf8')) as ProductJson[];
const taxonomy = JSON.parse(readFileSync(new URL('taxonomy.json', fixtures), 'utf8')) as TaxonomyJson;
const imageFiles = JSON.parse(readFileSync(new URL('image-files.json', fixtures), 'utf8')) as string[];
const NOW = '2026-12-12T09:00:00.000Z';

async function seeded() {
  const db = createDb();
  await db.exec(catalogToSql(catalogFromJson(products, taxonomy, '2026-12-01T00:00:00.000Z'), imageRowsFromFiles(imageFiles, NOW), '2026-12-01T00:00:00.000Z'));
  return asD1(db);
}

const ENV = {
  ADMIN_HOST: 'www.handsomefashionfactory.com',
  ADMIN_USERNAME: 'owner',
  ADMIN_PASSWORD_HASH: 'set-in-tests',
  SESSION_SECRET: 'session-secret-for-tests',
  GITHUB_REPO: 'o/r',
  GITHUB_BRANCH: 'main',
} as AdminEnv;

const req = (method: string, headers: Record<string, string> = {}, url = 'https://www.handsomefashionfactory.com/api/admin/catalog') =>
  new Request(url, { method, headers });

async function expectApiError(promise: Promise<unknown>, code: string) {
  await assert.rejects(promise, (e: unknown) => e instanceof ApiError && e.code === code);
}

const sessionCookie = async (login: string, at = new Date(NOW), secret = ENV.SESSION_SECRET) =>
  `other=1; hf_admin_session=${await signSession(login, at, secret)}`;

// ---------- 鉴权 ----------

test('鉴权：没有会话、签名被改、会话过期、用户名已更换都返回 401', async () => {
  const now = new Date(NOW);
  await expectApiError(authenticateAdmin(req('GET'), ENV, now), 'not_authenticated');
  const good = await sessionCookie('owner');
  assert.equal(await authenticateAdmin(req('GET', { cookie: good }), ENV, now), 'owner');

  await expectApiError(authenticateAdmin(req('GET', { cookie: await sessionCookie('owner', now, 'other-secret') }), ENV, now), 'not_authenticated');
  const tampered = good.replace(/hf_admin_session=([^.]+)/, (_, p: string) => `hf_admin_session=${p.slice(0, -2)}xx`);
  await expectApiError(authenticateAdmin(req('GET', { cookie: tampered }), ENV, now), 'not_authenticated');
  const expired = new Date(now.getTime() + (SESSION_TTL_SECONDS + 1) * 1000);
  await expectApiError(authenticateAdmin(req('GET', { cookie: good }), ENV, expired), 'not_authenticated');
  await expectApiError(authenticateAdmin(req('GET', { cookie: await sessionCookie('someone') }), ENV, now), 'not_authenticated');
});

test('鉴权：只接受后台域名，pages.dev 带合法会话也拒绝', async () => {
  const cookie = await sessionCookie('owner');
  await expectApiError(
    authenticateAdmin(req('GET', { cookie }, 'https://handsomefashion.pages.dev/api/admin/catalog'), ENV, new Date(NOW)),
    'wrong_host',
  );
  await expectApiError(authenticateAdmin(req('GET', { cookie }), { ...ENV, SESSION_SECRET: '' }, new Date(NOW)), 'server_not_configured');
});

test('鉴权：写操作必须带 X-Admin-Request 头（防 CSRF）', async () => {
  const cookie = await sessionCookie('owner');
  await expectApiError(authenticateAdmin(req('POST', { cookie }), ENV, new Date(NOW)), 'csrf_header_missing');
  assert.ok(await authenticateAdmin(req('POST', { cookie, 'x-admin-request': '1' }), ENV, new Date(NOW)));
});

test('鉴权：本地放行只对 localhost 生效，线上域名开了开关也不放行', async () => {
  const env = { ...ENV, ADMIN_DEV_BYPASS: '1' };
  assert.equal(await authenticateAdmin(req('GET', {}, 'http://localhost:8788/api/admin/catalog'), env), 'owner');
  await expectApiError(authenticateAdmin(req('GET', {}, 'https://www.handsomefashionfactory.com/api/admin/catalog'), env), 'not_authenticated');
});

// ---------- 用户名密码登录 ----------

const PASSWORD = 'correct horse battery staple';

async function loginEnv() {
  const db = createDb();
  return { env: { ...ENV, DB: asD1(db), ADMIN_PASSWORD_HASH: await hashPassword(PASSWORD) } as AdminEnv, db };
}

const loginReq = (username: string, password: string, extra: Record<string, string> = {}, url = 'https://www.handsomefashionfactory.com/api/auth/login') =>
  new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-admin-request': '1', 'cf-connecting-ip': '203.0.113.7', ...extra },
    body: JSON.stringify({ username, password }),
  });

test('密码哈希：带随机盐，同一密码哈希不同；只认正确密码；格式错误视为服务端配置问题', async () => {
  const a = await hashPassword(PASSWORD);
  const b = await hashPassword(PASSWORD);
  assert.match(a, /^pbkdf2-sha256\$100000\$[\w-]+\$[\w-]+$/);
  assert.notEqual(a, b);
  assert.equal(await verifyPassword(PASSWORD, a), true);
  assert.equal(await verifyPassword(PASSWORD + '!', a), false);
  await expectApiError(verifyPassword(PASSWORD, 'plain-text'), 'server_not_configured');
});

test('登录：用户名密码正确发放会话 Cookie，可通过鉴权；错误返回 login_failed', async () => {
  const { env } = await loginEnv();
  const now = new Date(NOW);
  await expectApiError(login(loginReq('owner', 'wrong'), env, now), 'login_failed');
  await expectApiError(login(loginReq('other', PASSWORD), env, now), 'login_failed');

  const res = await login(loginReq('owner', PASSWORD), env, now);
  assert.equal(res.status, 200);
  const setCookie = res.headers.get('set-cookie')!;
  assert.match(setCookie, /^hf_admin_session=[\w-]+\.[\w-]+; Path=\/; Max-Age=43200; HttpOnly; Secure; SameSite=Strict$/);
  assert.equal(await authenticateAdmin(req('GET', { cookie: setCookie.split(';')[0] }), env, now), 'owner');
});

test('登录：必须带防伪请求头，且只接受后台域名', async () => {
  const { env } = await loginEnv();
  await expectApiError(login(loginReq('owner', PASSWORD, { 'x-admin-request': '' }), env, new Date(NOW)), 'csrf_header_missing');
  await expectApiError(
    login(loginReq('owner', PASSWORD, {}, 'https://handsomefashion.pages.dev/api/auth/login'), env, new Date(NOW)),
    'wrong_host',
  );
});

test('登录：同一 IP 连续失败 5 次锁定 15 分钟，锁定期间密码正确也拒绝，其他 IP 不受影响', async () => {
  const { env, db } = await loginEnv();
  const t0 = new Date(NOW).getTime();
  for (let i = 0; i < 4; i++) await expectApiError(login(loginReq('owner', 'wrong'), env, new Date(t0 + i * 1000)), 'login_failed');
  await expectApiError(login(loginReq('owner', 'wrong'), env, new Date(t0 + 5000)), 'login_locked');
  await expectApiError(login(loginReq('owner', PASSWORD), env, new Date(t0 + 60_000)), 'login_locked');
  assert.equal((await login(loginReq('owner', PASSWORD, { 'cf-connecting-ip': '198.51.100.1' }), env, new Date(t0 + 60_000))).status, 200);

  // 锁定到期后可以登录，成功即清除失败记录
  const after = new Date(t0 + 5000 + 15 * 60 * 1000 + 1);
  assert.equal((await login(loginReq('owner', PASSWORD), env, after)).status, 200);
  assert.equal(await db.prepare('SELECT count(*) AS n FROM login_failures').first<number>('n'), 0);
});

test('登录：失败计数超过 15 分钟窗口后重新计算', async () => {
  const { env, db } = await loginEnv();
  const t0 = new Date(NOW).getTime();
  for (let i = 0; i < 4; i++) await expectApiError(login(loginReq('owner', 'wrong'), env, new Date(t0 + i * 1000)), 'login_failed');
  await expectApiError(login(loginReq('owner', 'wrong'), env, new Date(t0 + 16 * 60 * 1000)), 'login_failed');
  assert.equal(await db.prepare('SELECT count FROM login_failures').first<number>('count'), 1);
});

// ---------- 产品 ----------

function inputFrom(p: ProductJson, overrides: Partial<ProductJson> & { status?: string } = {}) {
  const { status = 'draft', ...rest } = overrides;
  return { ...p, ...rest, collection: rest.collection ?? p.collection ?? null, status } as unknown as Record<string, unknown>;
}

test('新建产品：校验引用，slug 与 SKU 不能重复，新产品排在末尾', async () => {
  const db = await seeded();
  const base = products[0];
  const input = parseProductInput(inputFrom(base, { slug: 'brand-new-tee', sku: 'HF-NEW-001' }));
  await createProduct(db, input, NOW);
  const row = await db.prepare(`SELECT position, status, first_published_at FROM products WHERE slug = 'brand-new-tee'`).first<Record<string, unknown>>();
  assert.deepEqual({ ...row }, { position: 116, status: 'draft', first_published_at: null });

  await expectApiError(createProduct(db, parseProductInput(inputFrom(base, { slug: 'brand-new-tee', sku: 'X-1' })), NOW), 'slug_taken');
  await expectApiError(createProduct(db, parseProductInput(inputFrom(base, { slug: 'another', sku: base.sku })), NOW), 'sku_taken');
  await expectApiError(createProduct(db, parseProductInput(inputFrom(base, { slug: 'x2', sku: 'X-2', subcategory: 'kids-tops' })), NOW), 'subcategory_mismatch');
  await expectApiError(createProduct(db, parseProductInput(inputFrom(base, { slug: 'x3', sku: 'X-3', images: ['nope'] })), NOW), 'image_missing');
  await expectApiError(createProduct(db, parseProductInput(inputFrom(base, { slug: 'x4', sku: 'X-4', collection: 'nope' })), NOW), 'collection_missing');
  await expectApiError(createProduct(db, parseProductInput(inputFrom(base, { slug: 'x5', sku: 'X-5', attrs: { ...base.attrs, nope: 'x' } })), NOW), 'attr_unknown');
  await expectApiError(
    createProduct(db, parseProductInput(inputFrom(base, { slug: 'x4', sku: 'X-4', attrs: { ...base.attrs, fit: 'Huge' } })), NOW),
    'attr_value_unknown',
  );
  assert.throws(() => parseProductInput(inputFrom(base, { slug: 'Bad Slug' })), (e: unknown) => e instanceof ApiError && e.code === 'invalid_id');
});

test('已发布产品的 slug 锁定，未发布的可以改；删除需要输入 slug 确认', async () => {
  const db = await seeded();
  const live = products[0];
  await expectApiError(updateProduct(db, live.slug, parseProductInput(inputFrom(live, { slug: 'renamed', status: 'published' })), NOW), 'slug_locked');
  await updateProduct(db, live.slug, parseProductInput(inputFrom(live, { title: 'New Title', status: 'unpublished' })), NOW);
  const row = await db.prepare('SELECT title, status FROM products WHERE slug = ?1').bind(live.slug).first<Record<string, unknown>>();
  assert.deepEqual({ ...row }, { title: 'New Title', status: 'unpublished' });

  await createProduct(db, parseProductInput(inputFrom(live, { slug: 'draft-one', sku: 'D-1' })), NOW);
  await updateProduct(db, 'draft-one', parseProductInput(inputFrom(live, { slug: 'draft-two', sku: 'D-1' })), NOW);
  assert.ok(await db.prepare(`SELECT 1 FROM products WHERE slug = 'draft-two'`).first());

  await expectApiError(deleteProduct(db, 'draft-two', 'wrong', NOW), 'confirm_mismatch');
  await deleteProduct(db, 'draft-two', 'draft-two', NOW);
  assert.equal(await db.prepare(`SELECT 1 FROM products WHERE slug = 'draft-two'`).first(), null);
});

// ---------- 分类 / 合集 / 属性 ----------

test('分类与合集：有产品引用不能删，已发布 id 不能改', async () => {
  const db = await seeded();
  const sub = products[0].subcategory;
  await expectApiError(deleteCategory(db, sub, NOW), 'category_in_use');
  await expectApiError(deleteCategory(db, products[0].category, NOW), 'category_has_children');
  await expectApiError(updateCategory(db, sub, { id: 'renamed', name: 'X', sort: 0 }, NOW), 'id_locked');

  await createCategory(db, { id: 'mens-shorts', parent_id: 'mens', name: 'Shorts' }, NOW);
  await updateCategory(db, 'mens-shorts', { id: 'mens-short-pants', name: 'Short Pants', sort: 5 }, NOW);
  await deleteCategory(db, 'mens-short-pants', NOW);

  const usedCollection = products.find((p) => p.collection)!.collection!;
  await expectApiError(deleteCollection(db, usedCollection, NOW), 'collection_in_use');
  await expectApiError(updateCollection(db, usedCollection, { id: 'x', name: 'X', description: 'D', sort: 0 }, NOW), 'id_locked');
});

test('属性词表：被产品使用的取值不能删，新增取值可以', async () => {
  const db = await seeded();
  const fit = taxonomy.attributes.fit;
  const usedValue = products[0].attrs.fit;
  await expectApiError(
    updateAttribute(db, 'fit', { label: fit.label, is_filter: true, sort: 2, values: fit.values.filter((v) => v !== usedValue) }, NOW),
    'attr_value_in_use',
  );
  await updateAttribute(db, 'fit', { label: fit.label, is_filter: true, sort: 2, values: [...fit.values, 'Slim'] }, NOW);
  const snap = await loadAdminSnapshot(db);
  assert.deepEqual(snap.attributes.find((a) => a.key === 'fit')?.values, [...fit.values, 'Slim']);
});

test('快照：导入后无改动；修改后标出“有未发布改动”', async () => {
  const db = await seeded();
  let snap = await loadAdminSnapshot(db);
  let list = await loadAdminProducts(db, 0);
  assert.equal(snap.publish.hasChanges, false);
  assert.equal(snap.productCount, products.length);
  assert.equal(list.filter((p) => p.changed).length, 0);
  assert.equal(list.filter((p) => p.generated).length, 108);
  assert.ok(list.every((p) => p.locked));

  await updateProduct(db, products[3].slug, parseProductInput(inputFrom(products[3], { title: 'Edited', status: 'published' })), NOW);
  snap = await loadAdminSnapshot(db);
  list = await loadAdminProducts(db, 0);
  assert.equal(snap.publish.hasChanges, true);
  assert.deepEqual(list.filter((p) => p.changed).map((p) => p.slug), [products[3].slug]);
});

test('产品分页：逐页读取拼起来不重不漏，顺序与 position 一致，超出末尾返回空', async () => {
  const db = await seeded();
  const total = ADMIN_PRODUCTS_PAGE + 5;
  for (let i = products.length; i < total; i++) {
    await createProduct(db, parseProductInput(inputFrom(products[0], { slug: `page-test-${i}`, sku: `PT-${i}`, status: 'draft' })), NOW);
  }
  const first = await loadAdminProducts(db, 0);
  const second = await loadAdminProducts(db, first.length);
  assert.equal(first.length, ADMIN_PRODUCTS_PAGE);
  assert.equal(second.length, 5);
  assert.equal(new Set([...first, ...second].map((p) => p.slug)).size, total);
  assert.equal(second.at(-1)?.slug, `page-test-${total - 1}`);
  assert.deepEqual(await loadAdminProducts(db, total), []);
});

// ---------- 图片上传 ----------

test('图片上传：校验文件头与声明类型，内容分段写入 D1，读取时原样拼回', async () => {
  const db = await seeded();
  // 超过一段的大小，验证分段与按序拼接
  const jpeg = new Uint8Array(IMAGE_PART_CHARS);
  jpeg.set([0xff, 0xd8, 0xff, 0xe0]);
  for (let i = 4; i < jpeg.length; i++) jpeg[i] = i % 251;
  const upload = (bytes: Uint8Array, type: string) =>
    uploadImage(db, new Request('http://localhost/api/admin/images?name=Retro Tee!', { method: 'POST', headers: { 'content-type': type }, body: bytes }), new Date(NOW));

  await expectApiError(upload(jpeg, 'image/png'), 'image_type_unsupported');
  await expectApiError(upload(new Uint8Array([1, 2, 3, 4]), 'image/jpeg'), 'image_type_unsupported');
  const { key } = await upload(jpeg, 'image/jpeg');
  assert.match(key, /^retro-tee-[a-z0-9]+$/);
  const row = await db.prepare('SELECT in_repo FROM images WHERE key = ?1').bind(key).first<{ in_repo: number }>();
  assert.equal(row?.in_repo, 0);
  const parts = await db.prepare('SELECT count(*) AS n FROM image_data WHERE image_key = ?1').bind(key).first<number>('n');
  assert.equal(parts, 2);

  const noRepo = async (path: string): Promise<Uint8Array> => assert.fail(`不应读取仓库：${path}`);
  const res = await readImage(db, key, noRepo);
  assert.equal(res.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(new Uint8Array(await res.arrayBuffer()), jpeg);
  await expectApiError(readImage(db, 'no-such-image', noRepo), 'image_missing');
});

test('图片预览：D1 没有内容时从仓库读取，仓库也没有则报缺失，其他错误照常抛出', async () => {
  const db = await seeded();
  const key = products[0].images[0];
  const bytes = new Uint8Array([0xff, 0xd8, 0xff, 9]);
  const paths: string[] = [];
  const res = await readImage(db, key, async (path) => {
    paths.push(path);
    return bytes;
  });
  assert.deepEqual(new Uint8Array(await res.arrayBuffer()), bytes);
  assert.ok(imageFiles.includes(paths[0].replace('src/assets/images/catalog/', '')), paths[0]);

  const failWith = (status: number) => async () => {
    throw new GitHubError('x', status);
  };
  await expectApiError(readImage(db, key, failWith(404)), 'image_missing');
  await assert.rejects(readImage(db, key, failWith(401)), (e: unknown) => e instanceof GitHubError && e.status === 401);
});

test('产品视频：只接受 YouTube 链接，留空则不保存 video 字段', () => {
  const base = products[0];
  const ok = parseProductInput(inputFrom(base, { video: 'https://youtu.be/dQw4w9WgXcQ' }));
  assert.equal(ok.product.video, 'https://youtu.be/dQw4w9WgXcQ');
  assert.ok(!('video' in parseProductInput(inputFrom(base, { video: '' })).product));
  assert.throws(
    () => parseProductInput(inputFrom(base, { video: 'https://vimeo.com/123456' })),
    (e: unknown) => e instanceof ApiError && e.code === 'video_invalid',
  );
});
