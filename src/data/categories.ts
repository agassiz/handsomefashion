import taxonomy from './catalog/taxonomy.json';
import { CATEGORY_SEO } from './category-seo';

export interface ProductCategoryMeta {
  id: string;
  name: string;
  description: string;
  count: number;
  href: string;
}

/**
 * 前台的产品分类：只有一层，取后台目录里有产品的子类。
 * 大类（男装）和没有产品的分类不展示，也不生成页面；旧网址在 astro.config.mjs 里跳转。
 */
export const PRODUCT_CATEGORIES: ProductCategoryMeta[] = taxonomy.categories
  .flatMap((parent) => parent.children.map((c) => ({ ...c, description: CATEGORY_SEO[c.id]?.description ?? parent.description })))
  .filter((c) => c.count > 0)
  .map((c) => ({ ...c, href: `/products/category/${c.id}/` }));

export const NEWS_CATEGORY_IDS = [
  'sourcing-guide',
  'business-insights',
  'product-news',
  'company-news',
  'customer-visit',
  'trade-show',
] as const;
export type NewsCategoryId = (typeof NEWS_CATEGORY_IDS)[number];

export interface NewsCategoryMeta {
  id: NewsCategoryId;
  name: string;
  description: string;
}

export const NEWS_CATEGORIES: NewsCategoryMeta[] = [
  {
    id: 'sourcing-guide',
    name: 'Sourcing Guides',
    description: 'Practical answers on minimums, fabrics, samples and pricing.',
  },
  {
    id: 'business-insights',
    name: 'Business Insights',
    description: 'Planning, inventory and supplier management for apparel teams.',
  },
  {
    id: 'product-news',
    name: 'Product News',
    description: 'New seasonal silhouettes, fabric developments, and wash/print technique releases.',
  },
  {
    id: 'company-news',
    name: 'Company News',
    description: 'Who we are, how our workshop runs, and company updates.',
  },
  {
    id: 'customer-visit',
    name: 'Customer Visit',
    description: 'Meeting clients in person, at shows and in Dongguan.',
  },
  {
    id: 'trade-show',
    name: 'Trade Show',
    description: 'Meeting buyers at apparel sourcing shows.',
  },
];

export function getProductCategoryById(id: string): ProductCategoryMeta | undefined {
  return PRODUCT_CATEGORIES.find((cat) => cat.id === id);
}

export function getNewsCategoryById(id: string): NewsCategoryMeta | undefined {
  return NEWS_CATEGORIES.find((cat) => cat.id === id);
}
