// 发布前校验：规则与 src/lib/catalog.ts 构建时自检一致，校验不过不发布，避免把坏数据推上去导致构建失败。
// 问题以错误码返回，由后台界面按当前语言显示。
import { ID_PATTERN, type CatalogState, type ProductJson } from './catalog-model.ts';

export type IssueCode =
  | 'category_missing'
  | 'subcategory_mismatch'
  | 'collection_missing'
  | 'no_images'
  | 'image_missing'
  | 'attr_unknown'
  | 'attr_value_unknown'
  | 'invalid_id'
  | 'parent_incomplete'
  | 'nothing_to_publish';

export interface Issue {
  code: IssueCode;
  /** 出问题的对象：产品 slug、分类 id 等 */
  target: string;
  detail?: string;
}

export function validateForPublish(
  state: CatalogState,
  products: ProductJson[],
  imageKeys: Set<string>,
): Issue[] {
  const issues: Issue[] = [];
  const parents = new Map(state.categories.filter((c) => c.parent_id === null).map((c) => [c.id, c]));
  const children = new Map(state.categories.filter((c) => c.parent_id !== null).map((c) => [c.id, c]));
  const collections = new Set(state.collections.map((c) => c.id));
  const vocab = new Map<string, Set<string>>(state.attributes.map((a) => [a.key, new Set<string>()]));
  for (const v of state.attributeValues) vocab.get(v.attr_key)?.add(v.value);

  for (const c of state.categories) {
    if (!ID_PATTERN.test(c.id)) issues.push({ code: 'invalid_id', target: c.id });
  }
  for (const parent of parents.values()) {
    if (!parent.short_name || !parent.description) issues.push({ code: 'parent_incomplete', target: parent.id });
  }
  for (const c of state.collections) {
    if (!ID_PATTERN.test(c.id)) issues.push({ code: 'invalid_id', target: c.id });
  }

  if (products.length === 0) issues.push({ code: 'nothing_to_publish', target: '' });

  for (const p of products) {
    if (!ID_PATTERN.test(p.slug)) issues.push({ code: 'invalid_id', target: p.slug });
    if (!parents.has(p.category)) issues.push({ code: 'category_missing', target: p.slug, detail: p.category });
    if (children.get(p.subcategory)?.parent_id !== p.category) {
      issues.push({ code: 'subcategory_mismatch', target: p.slug, detail: p.subcategory });
    }
    if (p.collection && !collections.has(p.collection)) {
      issues.push({ code: 'collection_missing', target: p.slug, detail: p.collection });
    }
    if (p.images.length === 0) issues.push({ code: 'no_images', target: p.slug });
    for (const key of p.images) {
      if (!imageKeys.has(key)) issues.push({ code: 'image_missing', target: p.slug, detail: key });
    }
    for (const [key, value] of Object.entries(p.attrs)) {
      const values = vocab.get(key);
      if (!values) issues.push({ code: 'attr_unknown', target: p.slug, detail: key });
      else if (!values.has(value)) issues.push({ code: 'attr_value_unknown', target: p.slug, detail: `${key}: ${value}` });
    }
  }
  return issues;
}
