// 专题页：按 style-rules.json 从目录里筛选产品。产品不足 minProducts 款时页面保留但不收录，也不在站内链接。
import { getEntry } from 'astro:content';
import rules from '../data/style-rules.json';
import { STYLE_PAGES, type StylePageCopy } from '../data/style-pages';
import { productsInCategory, type Product } from './catalog';

export interface StylePage extends StylePageCopy {
  id: string;
  subcategory: string;
  href: string;
  products: Product[];
  indexable: boolean;
}

export const stylePages: StylePage[] = rules.styles.map((rule) => {
  const copy = STYLE_PAGES[rule.id];
  if (!copy) throw new Error(`专题 ${rule.id} 缺少文案：请补充 src/data/style-pages.ts`);
  const products = productsInCategory(rule.subcategory).filter((p) => p.attrs[rule.attr] === rule.value);
  return {
    ...copy,
    id: rule.id,
    subcategory: rule.subcategory,
    href: `/products/style/${rule.id}/`,
    products,
    indexable: products.length >= rules.minProducts,
  };
});

export const linkedStyles = stylePages.filter((s) => s.indexable);
export const stylesInCategory = (id: string) => linkedStyles.filter((s) => s.subcategory === id);
export const stylesOfProduct = (slug: string) => linkedStyles.filter((s) => s.products.some((p) => p.slug === slug));

/** 读取指南；文件名写错时让构建失败，不输出失效链接 */
export async function getGuide(id: string) {
  const guide = await getEntry('news', id);
  if (!guide) throw new Error(`引用了不存在的指南：${id}`);
  return guide;
}
