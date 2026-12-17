// 产品目录的数据契约：仓库 JSON 结构（网站读取）与 D1 行结构（后台读写）之间的唯一转换点。
// JSON 结构必须与 src/lib/catalog.ts 的 Product / Taxonomy 保持一致。

export type ProductStatus = 'draft' | 'published' | 'unpublished';

export interface ProductJson {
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
  generated: boolean;
}

export interface TaxonomyJson {
  categories: {
    id: string;
    name: string;
    shortName: string;
    description: string;
    children: { id: string; name: string; count: number }[];
  }[];
  attributes: Record<string, { label: string; values: string[] }>;
  filters: string[];
  collections: { id: string; name: string; description: string; share?: number }[];
}

export interface CategoryRow {
  id: string;
  parent_id: string | null;
  name: string;
  short_name: string | null;
  description: string | null;
  sort: number;
  first_published_at: string | null;
}

export interface AttributeRow {
  key: string;
  label: string;
  is_filter: number;
  sort: number;
}

export interface AttributeValueRow {
  attr_key: string;
  value: string;
  sort: number;
}

export interface CollectionRow {
  id: string;
  name: string;
  description: string;
  share: number | null;
  sort: number;
  first_published_at: string | null;
}

export interface ImageRow {
  key: string;
  content_type: string;
  in_repo: number;
  uploaded_at: string;
}

export interface ProductRow {
  slug: string;
  sku: string;
  title: string;
  category: string;
  subcategory: string;
  attrs: string;
  moq: string;
  lead_time: string;
  summary: string;
  body: string;
  specs: string;
  images: string;
  video: string | null;
  collection: string | null;
  tags: string;
  featured: number;
  sort_order: number;
  generated: number;
  status: ProductStatus;
  position: number;
  first_published_at: string | null;
  updated_at: string;
}

/** 生成网站所需的全部目录数据（不含图片二进制） */
export interface CatalogState {
  categories: CategoryRow[];
  attributes: AttributeRow[];
  attributeValues: AttributeValueRow[];
  collections: CollectionRow[];
  products: ProductRow[];
}

// slug / 分类 id / 合集 id / 图片 key 都会出现在网址或文件名里
export const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** 字段顺序与 products.json 完全一致；video / collection 仅在有值时输出 */
export function productRowToJson(row: ProductRow): ProductJson {
  return {
    slug: row.slug,
    sku: row.sku,
    title: row.title,
    category: row.category,
    subcategory: row.subcategory,
    attrs: JSON.parse(row.attrs) as Record<string, string>,
    moq: row.moq,
    leadTime: row.lead_time,
    summary: row.summary,
    body: JSON.parse(row.body) as string[],
    specs: JSON.parse(row.specs) as { label: string; value: string }[],
    images: JSON.parse(row.images) as string[],
    ...(row.video ? { video: row.video } : {}),
    ...(row.collection ? { collection: row.collection } : {}),
    tags: JSON.parse(row.tags) as string[],
    featured: row.featured === 1,
    order: row.sort_order,
    generated: row.generated === 1,
  };
}

export function productJsonToRow(
  product: ProductJson,
  extra: Pick<ProductRow, 'status' | 'position' | 'first_published_at' | 'updated_at'>,
): ProductRow {
  return {
    slug: product.slug,
    sku: product.sku,
    title: product.title,
    category: product.category,
    subcategory: product.subcategory,
    attrs: JSON.stringify(product.attrs),
    moq: product.moq,
    lead_time: product.leadTime,
    summary: product.summary,
    body: JSON.stringify(product.body),
    specs: JSON.stringify(product.specs),
    images: JSON.stringify(product.images),
    video: product.video ?? null,
    collection: product.collection ?? null,
    tags: JSON.stringify(product.tags),
    featured: product.featured ? 1 : 0,
    sort_order: product.order,
    generated: product.generated ? 1 : 0,
    ...extra,
  };
}

/** 与仓库现有文件相同的序列化格式：两空格缩进 + 末尾换行 */
export function serializeJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}
