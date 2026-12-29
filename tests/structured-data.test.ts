// 结构化数据：面包屑层级、产品字段，以及内容里的标签不会破坏页面。
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { articleLd, breadcrumbLd, collectionLd, productLd, serializeLd } from '../src/lib/structured-data.ts';

const SITE = new URL('https://www.example.com');

test('面包屑：跳过没有链接的中间层级，序号连续，最后一级可以没有网址', () => {
  const ld = breadcrumbLd([{ label: 'Service' }, { label: 'FAQ' }], SITE);
  assert.deepEqual(ld.itemListElement, [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.example.com/' },
    { '@type': 'ListItem', position: 2, name: 'FAQ' },
  ]);
});

test('产品：图片与网址为绝对地址，没有材质时不输出，也不编造价格和评价', () => {
  const ld = productLd(
    { slug: 'tee', sku: 'HF-1', title: 'Tee', summary: 'A tee.', categoryName: 'T-shirts', color: 'Black', properties: [{ label: 'MOQ', value: '50 pcs' }], images: ['/a.jpg'] },
    SITE,
  );
  assert.equal(ld.url, 'https://www.example.com/products/tee/');
  assert.deepEqual(ld.image, ['https://www.example.com/a.jpg']);
  for (const key of ['material', 'offers', 'review', 'aggregateRating']) assert.ok(!(key in ld), key);
});

test('文章：有更新日期才输出 dateModified', () => {
  const base = { title: 'T', summary: 's', path: '/blog/t/', image: '/t.jpg', published: new Date('2026-12-02') };
  assert.ok(!('dateModified' in articleLd(base, SITE)));
  assert.equal(articleLd({ ...base, updated: new Date('2026-12-23') }, SITE).dateModified, '2026-12-23T00:00:00.000Z');
});

test('列表页：产品序号从 1 开始，网址为绝对地址', () => {
  const ld = collectionLd({ name: 'Hoodies', description: 'd', path: '/products/category/mens-hoodies/', products: [{ slug: 'a', title: 'A' }, { slug: 'b', title: 'B' }] }, SITE);
  assert.equal(ld.url, 'https://www.example.com/products/category/mens-hoodies/');
  const list = ld.mainEntity as { numberOfItems: number; itemListElement: unknown[] };
  assert.equal(list.numberOfItems, 2);
  assert.deepEqual(list.itemListElement[1], { '@type': 'ListItem', position: 2, name: 'B', url: 'https://www.example.com/products/b/' });
});

test('序列化：内容里的 </script> 被转义，解析后内容不变', () => {
  const text = serializeLd({ name: '</script><b>' });
  assert.ok(!text.includes('<'));
  assert.deepEqual(JSON.parse(text), { name: '</script><b>' });
});
