export const PRODUCT_CATEGORY_IDS = ['mens', 'womens', 'kids', 'jersey'] as const;
export type ProductCategoryId = (typeof PRODUCT_CATEGORY_IDS)[number];

export interface ProductCategoryMeta {
  id: ProductCategoryId;
  name: string;
  shortName: string;
  description: string;
  href: string;
}

export const PRODUCT_CATEGORIES: ProductCategoryMeta[] = [
  {
    id: 'mens',
    name: "Men's Streetwear",
    shortName: "Men's",
    description:
      'Heavyweight hoodies, boxy drop-shoulder tees, utility cargos, and distressed denim tailored for contemporary menswear labels.',
    href: '/products/category/mens/',
  },
  {
    id: 'womens',
    name: "Women's Streetwear",
    shortName: "Women's",
    description:
      'Cropped zip hoodies, washed baby tees, tailored track sets, and structured knitwear engineered with precision grading.',
    href: '/products/category/womens/',
  },
  {
    id: 'kids',
    name: "Kids' Streetwear",
    shortName: "Kids'",
    description:
      'Soft combed-cotton youth hoodies, sets, and graphic tees produced under strict child-safe dye and trim standards.',
    href: '/products/category/kids/',
  },
  {
    id: 'jersey',
    name: 'Jersey & Sports',
    shortName: 'Jersey',
    description:
      'Sublimated mesh football jerseys, heavyweight basketball silhouettes, and retro athletic tops with custom tackle twill.',
    href: '/products/category/jersey/',
  },
];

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
