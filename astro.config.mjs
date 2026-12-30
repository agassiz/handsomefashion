import { appendFileSync, readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import preact from '@astrojs/preact';
import tailwindcss from '@tailwindcss/vite';
import { matchesStyle } from './src/lib/style-match.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

const products = JSON.parse(read('./src/data/catalog/products.json'));
const taxonomy = JSON.parse(read('./src/data/catalog/taxonomy.json'));
const usedIds = new Set(products.flatMap((p) => [p.subcategory, p.collection]));

// 与页面上的 noindex 保持一致：心愿单、标了 noIndex 的内页、产品不足的专题页都不进 sitemap
const PAGES_DIR = './src/content/pages/';
const noIndexPages = readdirSync(new URL(PAGES_DIR, import.meta.url), { recursive: true })
  .filter((name) => name.endsWith('.md') && /^noIndex:\s*true\s*$/m.test(read(PAGES_DIR + name)))
  .map((name) => `/${name.slice(0, -3)}/`);
const styleRules = JSON.parse(read('./src/data/style-rules.json'));
const thinStyles = styleRules.styles
  .filter((s) => products.filter((p) => matchesStyle(s, p)).length < styleRules.minProducts)
  .map((s) => `/products/style/${s.id}/`);
const excluded = new Set(['/wishlist/', ...noIndexPages, ...thinStyles]);

// 只有博客有可靠的日期；产品数据里没有更新时间，不写虚假的 lastmod
const NEWS_DIR = './src/content/news/';
const postDates = new Map(
  readdirSync(new URL(NEWS_DIR, import.meta.url))
    .filter((name) => name.endsWith('.md'))
    .map((name) => {
      const post = read(NEWS_DIR + name);
      const date = post.match(/^updatedDate:\s*(\S+)/m) ?? post.match(/^publishDate:\s*(\S+)/m);
      if (!date) throw new Error(`博客缺少 publishDate：${name}`);
      return [`/blog/${name.slice(0, -3)}/`, new Date(date[1]).toISOString()];
    }),
);

// 曾经上线、现已下架或删除的网址：跳到对应分类页（分类暂无产品时跳到产品列表）。
// 产品重新上架后不再输出跳转，否则会盖住正常的产品页。
const retired = JSON.parse(read('./src/data/retired-urls.json'));
const liveSlugs = new Set(products.map((p) => p.slug));
const retiredRedirects = [
  ...Object.entries(retired.products)
    .filter(([slug]) => !liveSlugs.has(slug))
    .map(([slug, sub]) => [`/products/${slug}`, usedIds.has(sub) ? `/products/category/${sub}/` : '/products/']),
  ...retired.posts.filter((id) => !postDates.has(`/blog/${id}/`)).map((id) => [`/blog/${id}`, '/blog/']),
];
// 前台只有一层分类：大类、空分类和空合集没有页面，旧网址（含翻页）跳到产品列表。
// 后台已删除的分类不在 taxonomy 里，由 retired.categories 补上；同名分类重新有产品后不再跳转。
const emptyListings = [
  ...retired.categories
    .filter((id) => !usedIds.has(id) && !taxonomy.categories.some((c) => c.id === id || c.children.some((s) => s.id === id)))
    .map((id) => `/products/category/${id}`),
  ...taxonomy.categories.flatMap((c) => [c.id, ...c.children.map((s) => s.id).filter((id) => !usedIds.has(id))]).map((id) => `/products/category/${id}`),
  ...taxonomy.collections.filter((c) => !usedIds.has(c.id)).map((c) => `/collections/${c.id}`),
];
const redirectsFile = {
  name: 'retired-redirects',
  hooks: {
    // public/_redirects 已复制到输出目录，在其后追加；带斜杠和不带斜杠的写法都要有
    'astro:build:done': ({ dir }) =>
      appendFileSync(
        new URL('_redirects', dir),
        [
          ...retiredRedirects.flatMap(([from, to]) => [`${from} ${to} 301`, `${from}/ ${to} 301`]),
          ...emptyListings.flatMap((from) => [`${from} /products/ 301`, `${from}/* /products/ 301`]),
        ].join('\n') + '\n',
      ),
  },
};

export default defineConfig({
  site: process.env.SITE_URL || 'https://www.handsomefashionfactory.com',
  output: 'static',
  // Preact 只用于 /admin 后台；后台不进 sitemap
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/admin/') && !excluded.has(new URL(page).pathname),
      serialize: (item) => {
        const lastmod = postDates.get(new URL(item.url).pathname);
        return lastmod ? { ...item, lastmod } : item;
      },
    }),
    preact(),
    redirectsFile,
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
