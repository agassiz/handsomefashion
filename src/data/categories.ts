import taxonomy from './catalog/taxonomy.json';

export const PRODUCT_CATEGORY_IDS = taxonomy.categories.map((c) => c.id);
export type ProductCategoryId = string;

export interface ProductCategoryMeta {
  id: ProductCategoryId;
  name: string;
  shortName: string;
  description: string;
  href: string;
}

/** 商品大类：唯一来源是 src/data/catalog/taxonomy.json（由 catalog.config.json 生成）。 */
export const PRODUCT_CATEGORIES: ProductCategoryMeta[] = taxonomy.categories.map((c) => ({
  id: c.id,
  name: c.name,
  shortName: c.shortName,
  description: c.description,
  href: `/products/category/${c.id}/`,
}));

export const NEWS_CATEGORY_IDS = [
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
    id: 'product-news',
    name: 'Product News',
    description: 'New seasonal silhouettes, fabric developments, and wash/print technique releases.',
  },
  {
    id: 'company-news',
    name: 'Company News',
    description: 'Workshop upgrades, capacity milestones, and sustainability initiatives.',
  },
  {
    id: 'customer-visit',
    name: 'Customer Visit',
    description: 'Highlights from brand founders and sourcing teams visiting our sampling lines.',
  },
  {
    id: 'trade-show',
    name: 'Trade Show',
    description: 'Upcoming apparel sourcing exhibitions and international showroom schedules.',
  },
];

export function getProductCategoryById(id: string): ProductCategoryMeta | undefined {
  return PRODUCT_CATEGORIES.find((cat) => cat.id === id);
}

export function getNewsCategoryById(id: string): NewsCategoryMeta | undefined {
  return NEWS_CATEGORIES.find((cat) => cat.id === id);
}
