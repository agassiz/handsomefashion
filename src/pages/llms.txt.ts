// llms.txt：给 AI 助手读的网站概要（https://llmstxt.org）。内容全部取自现有数据，构建时自动更新。
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { PRODUCT_CATEGORIES } from '@/data/categories';
import { CATEGORY_SEO } from '@/data/category-seo';
import { SITE_CONFIG } from '@/data/site';
import { allProducts } from '@/lib/catalog';
import { linkedStyles } from '@/lib/style-pages';

export const GET: APIRoute = async ({ site }) => {
  const link = (label: string, path: string, note: string) => `- [${label}](${new URL(path, site)}): ${note}`;
  const leadTimes = [...new Set(allProducts.map((p) => p.leadTime))].join(' or ');

  const moqs = [...new Set(allProducts.map((p) => p.moq))].join(' or ');

  const categories = PRODUCT_CATEGORIES.map((c) =>
    link(CATEGORY_SEO[c.id]?.heading ?? c.name, c.href, `${c.count} styles. ${c.description}`),
  );
  const styles = linkedStyles.map((s) => link(s.heading, s.href, `${s.products.length} styles. ${s.description}`));

  const pages = (await getCollection('pages', ({ data }) => !data.noIndex))
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((p) => link(p.data.title, `/${p.id}/`, p.data.seoDescription));

  const posts = (await getCollection('news', ({ data }) => !data.draft))
    .sort((a, b) => b.data.publishDate.valueOf() - a.data.publishDate.valueOf())
    .map((p) => link(p.data.title, `/blog/${p.id}/`, p.data.summary));

  const text = `# ${SITE_CONFIG.brandName}

> ${SITE_CONFIG.seo.defaultDescription}

- Company: ${SITE_CONFIG.copyrightOwner}
- Location: ${SITE_CONFIG.address}
- Manufacturing since: ${SITE_CONFIG.foundingYear}
- Business: OEM/ODM and private label clothing for brands, wholesalers and retailers. Products are made to order, not sold from stock.
- Catalog: ${allProducts.length} men's styles that can be changed in fabric, color, artwork, labels and packaging
- Minimum order: ${moqs} per style and color
- Sample time: ${SITE_CONFIG.sampleTime} after artwork and measurements are confirmed
- Bulk production time: ${leadTimes}
- Social audit: ${SITE_CONFIG.audit}
- Final inspection: AQL 2.5 before packing
- Prices: quoted per order, depending on fabric, decoration and quantity
- Contact: ${SITE_CONFIG.email}, WhatsApp ${SITE_CONFIG.phone}

## Product categories

${categories.join('\n')}

## Popular styles

${styles.join('\n')}

## Company and services

${link('Contact and quote request', '/contact/', 'Send a design, reference photo or tech pack to get a quote.')}
${pages.join('\n')}

## Guides and news

${posts.join('\n')}

## Optional

${link('All products', '/products/', 'Full catalog with search and filters.')}
${link('Sitemap', '/sitemap-index.xml', 'Every indexable page, including all product pages.')}
`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
