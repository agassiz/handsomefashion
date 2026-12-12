// 一次性导入：把仓库现有的 products.json / taxonomy.json 转成数据库行与种子 SQL。
// 现有产品都已在线上，所以导入为“上架”并记录首次发布时间（网址随即锁定）。
import {
  productJsonToRow,
  type CatalogState,
  type ImageRow,
  type ProductJson,
  type TaxonomyJson,
} from './catalog-model.ts';

export function catalogFromJson(
  products: ProductJson[],
  taxonomy: TaxonomyJson,
  now: string,
): CatalogState {
  const categories: CatalogState['categories'] = [];
  taxonomy.categories.forEach((parent, i) => {
    categories.push({
      id: parent.id,
      parent_id: null,
      name: parent.name,
      short_name: parent.shortName,
      description: parent.description,
      sort: i,
      first_published_at: now,
    });
    parent.children.forEach((child, j) => {
      categories.push({
        id: child.id,
        parent_id: parent.id,
        name: child.name,
        short_name: null,
        description: null,
        sort: j,
        first_published_at: now,
      });
    });
  });

  const attrKeys = Object.keys(taxonomy.attributes);
  const filters = new Set(taxonomy.filters);
  for (const key of taxonomy.filters) {
    if (!attrKeys.includes(key)) throw new Error(`筛选项 ${key} 不在属性词表中`);
  }
  // 网站的 filters 顺序与属性顺序一致，数据库用 attributes.sort 统一表示
  if (taxonomy.filters.join() !== attrKeys.filter((k) => filters.has(k)).join()) {
    throw new Error('filters 顺序与属性顺序不一致，无法用 is_filter 表示');
  }

  return {
    categories,
    attributes: attrKeys.map((key, i) => ({
      key,
      label: taxonomy.attributes[key].label,
      is_filter: filters.has(key) ? 1 : 0,
      sort: i,
    })),
    attributeValues: attrKeys.flatMap((key) =>
      taxonomy.attributes[key].values.map((value, i) => ({ attr_key: key, value, sort: i })),
    ),
    collections: taxonomy.collections.map((c, i) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      share: c.share ?? null,
      sort: i,
      first_published_at: now,
    })),
    products: products.map((p, i) =>
      productJsonToRow(p, { status: 'published', position: i, first_published_at: now, updated_at: now }),
    ),
  };
}

/** 仓库里已有的商品图：key 为去掉扩展名的文件名，内容由 scripts/seed-image-data.ts 写入 image_data */
export function imageRowsFromFiles(fileNames: string[], now: string): ImageRow[] {
  return fileNames
    .filter((name) => /\.(jpe?g|png|webp)$/i.test(name))
    .sort()
    .map((name) => {
      const ext = name.split('.').pop()!.toLowerCase();
      return {
        key: name.replace(/\.[a-z]+$/i, ''),
        content_type: ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg',
        in_repo: 1,
        uploaded_at: now,
      };
    });
}

function sqlValue(value: string | number | null): string {
  if (value === null) return 'NULL';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`非法数值：${value}`);
    return String(value);
  }
  return `'${value.replaceAll("'", "''")}'`;
}

function insertSql(table: string, rows: object[]): string[] {
  return rows.map((row) => {
    const entries = Object.entries(row) as [string, string | number | null][];
    const cols = entries.map(([k]) => k).join(', ');
    const vals = entries.map(([, v]) => sqlValue(v)).join(', ');
    return `INSERT INTO ${table} (${cols}) VALUES (${vals});`;
  });
}

/**
 * 按外键依赖顺序生成插入语句（先分类与词表，后产品）。
 * publishedAt：导入的数据就是线上版本，记为最近一次发布时间，之后的修改才算“未发布改动”。
 */
export function catalogToSql(state: CatalogState, images: ImageRow[], publishedAt: string): string {
  const parents = state.categories.filter((c) => c.parent_id === null);
  const children = state.categories.filter((c) => c.parent_id !== null);
  return [
    ...insertSql('categories', parents),
    ...insertSql('categories', children),
    ...insertSql('attributes', state.attributes),
    ...insertSql('attribute_values', state.attributeValues),
    ...insertSql('collections', state.collections),
    ...insertSql('images', images),
    ...insertSql('products', state.products),
    ...insertSql('meta', [{ key: 'last_published_at', value: publishedAt }]),
  ].join('\n');
}
