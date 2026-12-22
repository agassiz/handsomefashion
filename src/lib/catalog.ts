// 商品目录的唯一数据入口：数据来自 src/data/catalog/*.json。
// 这两个 JSON 由产品管理后台（/admin）“发布”时从 D1 导出并提交，勿手改；改产品请在后台操作。
// 页面、筛选、推荐都只通过这里取数；换品类或换成真实数据时，这个文件不用改。
import type { ImageMetadata } from 'astro';
import rawProducts from '../data/catalog/products.json';
import rawTaxonomy from '../data/catalog/taxonomy.json';

export interface Product {
  slug: string;
  sku: string;
  title: string;
  category: string;
  subcategory: string;
  attrs: Record<string, string>;
  moq: string;
  leadTime: string;
  summary: string;
  body: string[];
  specs: { label: string; value: string }[];
  images: string[];
  /** 图库第一位的 YouTube 视频链接，可选 */
  video?: string;
  collection?: string;
  tags: string[];
  featured: boolean;
  order: number;
  /** true = 底稿（信息待确认）；false = 已确认的真实产品。后台列表中标为“底稿待确认”。 */
  generated: boolean;
}

export interface Subcategory {
  id: string;
  name: string;
  count: number;
}
export interface Category {
  id: string;
  name: string;
  shortName: string;
  description: string;
  children: Subcategory[];
}
export interface Collection {
  id: string;
  name: string;
  description: string;
}
export interface Taxonomy {
  categories: Category[];
  attributes: Record<string, { label: string; values: string[] }>;
  filters: string[];
  collections: Collection[];
}

export const PAGE_SIZE = 12;

export const taxonomy: Taxonomy = rawTaxonomy as Taxonomy;
export const allProducts: Product[] = rawProducts as Product[];

// ---- 图片：key → astro:assets 图片。找不到就让构建失败，不退回占位图 ----
const modules = import.meta.glob<{ default: ImageMetadata }>('/src/assets/images/catalog/*.{jpg,jpeg,png,webp}', { eager: true });
const imageByKey = new Map<string, ImageMetadata>();
for (const [path, mod] of Object.entries(modules)) {
  imageByKey.set(path.split('/').pop()!.replace(/\.[a-z]+$/i, ''), mod.default);
}
export function productImage(key: string): ImageMetadata {
  const img = imageByKey.get(key);
  if (!img) throw new Error(`商品图片缺失：src/assets/images/catalog/${key}.(jpg|png|webp)，先用 gen-images.py 生成或补图`);
  return img;
}

// ---- 数据自检：引用不存在的分类/合集直接报错 ----
const categoryIds = new Set(taxonomy.categories.map((c) => c.id));
const subIds = new Set(taxonomy.categories.flatMap((c) => c.children.map((s) => s.id)));
const collectionIds = new Set(taxonomy.collections.map((c) => c.id));
for (const p of allProducts) {
  if (!categoryIds.has(p.category) || !subIds.has(p.subcategory)) throw new Error(`商品 ${p.slug} 引用了不存在的分类：${p.category}/${p.subcategory}`);
  if (p.collection && !collectionIds.has(p.collection)) throw new Error(`商品 ${p.slug} 引用了不存在的合集：${p.collection}`);
}

const sorted = [...allProducts].sort((a, b) => a.order - b.order || a.subcategory.localeCompare(b.subcategory));

/** 产品列表页的展示顺序：与后台导出顺序一致 */
export const productsInOrder = allProducts;

export const getProduct = (slug: string) => sorted.find((p) => p.slug === slug);
export const productsInCategory = (id: string) => sorted.filter((p) => p.category === id || p.subcategory === id);
export const productsInCollection = (id: string) => sorted.filter((p) => p.collection === id);
export const featuredProducts = (n = 8) => sorted.filter((p) => p.featured).slice(0, n);
export const productsWithTag = (tag: string, n = 8) => sorted.filter((p) => p.tags.includes(tag)).slice(0, n);

/** 分类页路由用：父类和子类都有自己的列表页。 */
export function categoryEntries() {
  return taxonomy.categories.flatMap((c) => [
    { id: c.id, name: c.name, description: c.description, parent: undefined as Category | undefined },
    ...c.children.map((s) => ({ id: s.id, name: s.name, description: c.description, parent: c })),
  ]);
}
export const categoryHref = (id: string) => `/products/category/${id}/`;

/** 同类推荐：固定算法（同子类里属性重合最多的），每次构建结果一致。 */
export function relatedProducts(p: Product, n = 4): Product[] {
  const score = (q: Product) => Object.keys(p.attrs).filter((k) => p.attrs[k] === q.attrs[k]).length + (q.collection === p.collection ? 1 : 0);
  return sorted
    .filter((q) => q.slug !== p.slug && q.subcategory === p.subcategory)
    .sort((a, b) => score(b) - score(a) || a.order - b.order)
    .slice(0, n);
}

/** 给现有 ProductCard 用的属性（卡片只显示面料和工艺）。 */
export function cardProps(p: Product) {
  return {
    slug: p.slug,
    sku: p.sku,
    title: p.title,
    category: p.category,
    moq: p.moq,
    fabric: p.attrs.fabric,
    craft: p.attrs.craft,
    image: productImage(p.images[0]),
  };
}
