// 一次性：把仓库现有的商品 JSON 和商品图登记成 D1 种子数据 migrations/0002_seed.sql。
// 用法：node --experimental-strip-types scripts/import-catalog.ts
// 之后 D1 是唯一数据源，不要再次运行（会覆盖种子文件）。
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { catalogFromJson, catalogToSql, imageRowsFromFiles } from '../functions/lib/catalog-import.ts';
import { exportCatalog } from '../functions/lib/catalog-export.ts';
import type { ProductJson, TaxonomyJson } from '../functions/lib/catalog-model.ts';

const root = new URL('../', import.meta.url);
const productsRaw = readFileSync(new URL('src/data/catalog/products.json', root), 'utf8');
const taxonomyRaw = readFileSync(new URL('src/data/catalog/taxonomy.json', root), 'utf8');
const now = new Date().toISOString();

const state = catalogFromJson(JSON.parse(productsRaw) as ProductJson[], JSON.parse(taxonomyRaw) as TaxonomyJson, now);

// 导入前自检：导出结果必须与现有文件一致，否则说明转换有误，不写种子
const files = exportCatalog(state);
if (files.productsJson !== productsRaw || files.taxonomyJson !== taxonomyRaw) {
  console.error('导出结果与现有 JSON 不一致，已停止。');
  process.exit(1);
}

const images = imageRowsFromFiles(readdirSync(new URL('src/assets/images/catalog/', root)), now);
const out = new URL('migrations/0002_seed.sql', root);
writeFileSync(
  out,
  `-- 由 scripts/import-catalog.ts 于 ${now} 生成：现有 ${state.products.length} 款商品与 ${images.length} 张商品图\n${catalogToSql(state, images, now)}\n`,
);
console.log(`已写入 ${out.pathname}：${state.products.length} 款商品，${images.length} 张图片`);
