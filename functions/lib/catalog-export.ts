// 把数据库里的目录数据导出成网站构建读取的两个 JSON 文件。
// 只导出“上架”产品；子类 count 按导出的产品实时计算。
import {
  productRowToJson,
  serializeJson,
  type CatalogState,
  type ProductJson,
  type TaxonomyJson,
} from './catalog-model.ts';

const bySort = <T extends { sort: number }>(a: T, b: T) => a.sort - b.sort;

export function publishedProducts(state: CatalogState): ProductJson[] {
  return state.products
    .filter((row) => row.status === 'published')
    .sort((a, b) => a.position - b.position)
    .map(productRowToJson);
}

export function buildTaxonomy(state: CatalogState, products: ProductJson[]): TaxonomyJson {
  const countBySub = new Map<string, number>();
  for (const p of products) countBySub.set(p.subcategory, (countBySub.get(p.subcategory) ?? 0) + 1);

  const parents = state.categories.filter((c) => c.parent_id === null).sort(bySort);
  const categories = parents.map((parent) => {
    if (parent.short_name === null || parent.description === null) {
      throw new Error(`大类 ${parent.id} 缺少简称或描述`);
    }
    return {
      id: parent.id,
      name: parent.name,
      shortName: parent.short_name,
      description: parent.description,
      children: state.categories
        .filter((c) => c.parent_id === parent.id)
        .sort(bySort)
        .map((child) => ({ id: child.id, name: child.name, count: countBySub.get(child.id) ?? 0 })),
    };
  });

  const attributesSorted = [...state.attributes].sort(bySort);
  const attributes: TaxonomyJson['attributes'] = {};
  for (const attr of attributesSorted) {
    attributes[attr.key] = {
      label: attr.label,
      values: state.attributeValues
        .filter((v) => v.attr_key === attr.key)
        .sort(bySort)
        .map((v) => v.value),
    };
  }

  return {
    categories,
    attributes,
    filters: attributesSorted.filter((a) => a.is_filter === 1).map((a) => a.key),
    collections: [...state.collections].sort(bySort).map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      ...(c.share === null ? {} : { share: c.share }),
    })),
  };
}

export interface CatalogFiles {
  productsJson: string;
  taxonomyJson: string;
  products: ProductJson[];
}

export function exportCatalog(state: CatalogState): CatalogFiles {
  const products = publishedProducts(state);
  return {
    products,
    productsJson: serializeJson(products),
    taxonomyJson: serializeJson(buildTaxonomy(state, products)),
  };
}
