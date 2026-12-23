import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import preact from '@astrojs/preact';
import tailwindcss from '@tailwindcss/vite';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

// 与页面上的 noindex 保持一致：没有产品的分类和合集、心愿单、后台都不进 sitemap
const products = JSON.parse(read('./src/data/catalog/products.json'));
const taxonomy = JSON.parse(read('./src/data/catalog/taxonomy.json'));
const usedIds = new Set(products.flatMap((p) => [p.category, p.subcategory, p.collection]));
const excluded = new Set([
  '/wishlist/',
  ...taxonomy.categories
    .flatMap((c) => [c.id, ...c.children.map((s) => s.id)])
    .filter((id) => !usedIds.has(id))
    .map((id) => `/products/category/${id}/`),
  ...taxonomy.collections.filter((c) => !usedIds.has(c.id)).map((c) => `/collections/${c.id}/`),
]);

// 只有博客有可靠的日期；产品数据里没有更新时间，不写虚假的 lastmod
const NEWS_DIR = './src/content/news/';
const postDates = new Map(
  readdirSync(new URL(NEWS_DIR, import.meta.url))
    .filter((name) => name.endsWith('.md'))
    .map((name) => {
      const date = read(NEWS_DIR + name).match(/^publishDate:\s*(\S+)/m);
      if (!date) throw new Error(`博客缺少 publishDate：${name}`);
      return [`/blog/${name.slice(0, -3)}/`, new Date(date[1]).toISOString()];
    }),
);

export default defineConfig({
  site: process.env.SITE_URL || 'https://www.handsomefashion.cn',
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
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
