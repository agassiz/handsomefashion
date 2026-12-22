import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { catalogFromJson, catalogToSql, imageRowsFromFiles } from '../functions/lib/catalog-import.ts';
import { exportCatalog } from '../functions/lib/catalog-export.ts';
import { loadCatalogState, loadImages } from '../functions/lib/catalog-store.ts';
import type { ProductJson, TaxonomyJson } from '../functions/lib/catalog-model.ts';
import { asD1, createDb } from './helpers/d1-sqlite.ts';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');

// 固定样例：线上目录会随后台发布变化，写明款数的断言只针对样例
const productsRaw = read('tests/fixtures/catalog/products.json');
const taxonomyRaw = read('tests/fixtures/catalog/taxonomy.json');
const imageFiles = JSON.parse(read('tests/fixtures/catalog/image-files.json')) as string[];

const live = {
  productsRaw: read('src/data/catalog/products.json'),
  taxonomyRaw: read('src/data/catalog/taxonomy.json'),
  imageFiles: readdirSync(new URL('src/assets/images/catalog/', root)).filter((f) => !f.startsWith('.')),
};
const NOW = '2026-12-12T00:00:00.000Z';

for (const [name, source] of [
  ['固定样例', { productsRaw, taxonomyRaw, imageFiles }],
  ['当前线上目录', live],
] as const) {
  test(`${name}：JSON 导入数据库再导出，与原文件逐字节一致`, async () => {
    const { productsRaw, taxonomyRaw, imageFiles } = source;
    const state = catalogFromJson(
      JSON.parse(productsRaw) as ProductJson[],
      JSON.parse(taxonomyRaw) as TaxonomyJson,
      NOW,
    );
    const images = imageRowsFromFiles(imageFiles, NOW);

    const db = createDb();
    await db.exec(catalogToSql(state, images, NOW));

    const loaded = await loadCatalogState(asD1(db));
    const files = exportCatalog(loaded);

    assert.equal(loaded.products.length, (JSON.parse(productsRaw) as ProductJson[]).length);
    assert.equal(files.productsJson, productsRaw);
    assert.equal(files.taxonomyJson, taxonomyRaw);

    // 每张被产品引用的图都已登记在图片池里
    const imageKeys = new Set((await loadImages(asD1(db))).map((i) => i.key));
    for (const p of files.products) {
      for (const key of p.images) assert.ok(imageKeys.has(key), `缺少图片 ${key}`);
    }
  });
}

test('只导出上架产品，子类计数随之变化，顺序按 position', async () => {
  const state = catalogFromJson(
    JSON.parse(productsRaw) as ProductJson[],
    JSON.parse(taxonomyRaw) as TaxonomyJson,
    NOW,
  );
  const [first, second] = state.products;
  first.status = 'draft';
  second.status = 'unpublished';

  const files = exportCatalog(state);
  assert.equal(files.products.length, 114);
  assert.ok(!files.products.some((p) => p.slug === first.slug || p.slug === second.slug));

  const taxonomy = JSON.parse(files.taxonomyJson) as TaxonomyJson;
  const sub = taxonomy.categories.flatMap((c) => c.children).find((s) => s.id === first.subcategory);
  const original = (JSON.parse(taxonomyRaw) as TaxonomyJson).categories
    .flatMap((c) => c.children)
    .find((s) => s.id === first.subcategory);
  const removedFromSub = [first, second].filter((p) => p.subcategory === first.subcategory).length;
  assert.equal(sub?.count, (original?.count ?? 0) - removedFromSub);
});

test('种子 SQL 正确转义单引号', async () => {
  const state = catalogFromJson(
    JSON.parse(productsRaw) as ProductJson[],
    JSON.parse(taxonomyRaw) as TaxonomyJson,
    NOW,
  );
  state.products[0].title = `Kid's "Quoted" Tee; DROP TABLE products; --`;
  const db = createDb();
  await db.exec(catalogToSql(state, [], NOW));
  const loaded = await loadCatalogState(asD1(db));
  assert.equal(loaded.products[0].title, `Kid's "Quoted" Tee; DROP TABLE products; --`);
  assert.equal(loaded.products.length, 116);
});

test('产品视频链接经数据库往返后原样导出，未设置视频的产品不输出 video 字段', async () => {
  const products = JSON.parse(productsRaw) as ProductJson[];
  const VIDEO = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
  products[0].video = VIDEO;
  const state = catalogFromJson(products, JSON.parse(taxonomyRaw) as TaxonomyJson, NOW);

  const db = createDb();
  await db.exec(catalogToSql(state, imageRowsFromFiles(imageFiles, NOW), NOW));
  const files = exportCatalog(await loadCatalogState(asD1(db)));

  assert.equal(files.products[0].video, VIDEO);
  assert.ok(!('video' in files.products[1]));
});
