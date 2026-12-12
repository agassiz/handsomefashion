// 一次性：把仓库现有商品图的内容生成为 image_data 插入语句（登记行已由 migrations/0002_seed.sql 写入）。
// 输出约为图片总大小的 1.4 倍，不要放进仓库；生成后执行：
//   node --experimental-strip-types scripts/seed-image-data.ts <输出.sql>
//   npx wrangler d1 execute DB --remote --file <输出.sql>
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { imageRowsFromFiles } from '../functions/lib/catalog-import.ts';
import { splitBase64 } from '../functions/lib/admin-images.ts';

const out = process.argv[2];
if (!out) {
  console.error('用法：node --experimental-strip-types scripts/seed-image-data.ts <输出.sql>');
  process.exit(1);
}

const dir = new URL('../src/assets/images/catalog/', import.meta.url);
const lines: string[] = [];
let count = 0;
for (const name of readdirSync(dir).sort()) {
  const [row] = imageRowsFromFiles([name], new Date().toISOString());
  if (!row) continue; // 非图片文件
  const parts = splitBase64(readFileSync(new URL(name, dir)).toString('base64'));
  parts.forEach((part, i) => lines.push(`INSERT INTO image_data (image_key, part, base64) VALUES ('${row.key}', ${i}, '${part}');`));
  count++;
}
writeFileSync(out, lines.join('\n') + '\n');
console.log(`已写入 ${out}：${count} 张图片，${lines.length} 段`);
