// D1 读写：后台 API 与发布流程只通过这里访问数据库。
import type {
  AttributeRow,
  AttributeValueRow,
  CatalogState,
  CategoryRow,
  CollectionRow,
  ImageRow,
  ProductRow,
} from './catalog-model.ts';

export async function loadCatalogState(db: D1Database): Promise<CatalogState> {
  const [categories, attributes, attributeValues, collections, products] = await Promise.all([
    db.prepare('SELECT * FROM categories ORDER BY sort').all<CategoryRow>(),
    db.prepare('SELECT * FROM attributes ORDER BY sort').all<AttributeRow>(),
    db.prepare('SELECT * FROM attribute_values ORDER BY attr_key, sort').all<AttributeValueRow>(),
    db.prepare('SELECT * FROM collections ORDER BY sort').all<CollectionRow>(),
    db.prepare('SELECT * FROM products ORDER BY position').all<ProductRow>(),
  ]);
  return {
    categories: categories.results,
    attributes: attributes.results,
    attributeValues: attributeValues.results,
    collections: collections.results,
    products: products.results,
  };
}

export async function loadImages(db: D1Database): Promise<ImageRow[]> {
  const { results } = await db.prepare('SELECT * FROM images ORDER BY key').all<ImageRow>();
  return results;
}
