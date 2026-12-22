// 产品列表页翻页、筛选、搜索用的精简索引，由浏览器按需读取。
import type { APIRoute } from 'astro';
import { cardProps, productsInOrder } from '@/lib/catalog';
import { cardImage } from '@/lib/product-images';
import type { CatalogIndexItem } from '@/lib/catalog-index';

export const GET: APIRoute = async () => {
  const items: CatalogIndexItem[] = await Promise.all(
    productsInOrder.map(async (p) => {
      const thumb = await cardImage(cardProps(p).image);
      return {
        slug: p.slug,
        sku: p.sku,
        title: p.title,
        category: p.category,
        sub: p.subcategory,
        attrs: p.attrs,
        moq: p.moq,
        src: thumb.src,
        srcset: thumb.srcSet.attribute,
      };
    }),
  );
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
