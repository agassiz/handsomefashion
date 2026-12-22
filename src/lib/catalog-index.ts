/** /products/catalog-index.json 的数据结构：构建时生成，列表页脚本读取 */
export interface CatalogIndexItem {
  slug: string;
  sku: string;
  title: string;
  category: string;
  sub: string;
  attrs: Record<string, string>;
  moq: string;
  src: string;
  srcset: string;
}
