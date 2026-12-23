// 后台的增删改：输入校验、引用检查、网址锁定（首次发布后 slug / 分类 id / 合集 id 不可改）、删除保护。
// 每次写入都更新 meta.catalog_changed_at，用来提示“有未发布的改动”。
import { ApiError } from './admin-http.ts';
import { youtubeId } from '../../src/lib/youtube.ts';
import {
  ID_PATTERN,
  productJsonToRow,
  productRowToJson,
  type AttributeRow,
  type AttributeValueRow,
  type CategoryRow,
  type CollectionRow,
  type ImageRow,
  type ProductJson,
  type ProductRow,
  type ProductStatus,
} from './catalog-model.ts';

const STATUSES: ProductStatus[] = ['draft', 'published', 'unpublished'];

// ---------- 输入读取 ----------

function str(body: Record<string, unknown>, key: string, max: number, required = true): string {
  const value = body[key];
  if (value === undefined || value === null || value === '') {
    if (required) throw new ApiError(400, 'field_required', key);
    return '';
  }
  if (typeof value !== 'string') throw new ApiError(400, 'field_invalid', key);
  const trimmed = value.trim();
  if (required && !trimmed) throw new ApiError(400, 'field_required', key);
  if (trimmed.length > max) throw new ApiError(400, 'field_too_long', key);
  return trimmed;
}

function id(body: Record<string, unknown>, key: string): string {
  const value = str(body, key, 80);
  if (!ID_PATTERN.test(value)) throw new ApiError(400, 'invalid_id', key);
  return value;
}

function strList(body: Record<string, unknown>, key: string, maxItems: number, maxLen: number): string[] {
  const value = body[key];
  if (!Array.isArray(value) || value.length > maxItems) throw new ApiError(400, 'field_invalid', key);
  return value.map((item) => {
    if (typeof item !== 'string' || !item.trim() || item.trim().length > maxLen) {
      throw new ApiError(400, 'field_invalid', key);
    }
    return item.trim();
  });
}

function int(body: Record<string, unknown>, key: string): number {
  const value = body[key];
  if (typeof value !== 'number' || !Number.isInteger(value) || Math.abs(value) > 1_000_000) {
    throw new ApiError(400, 'field_invalid', key);
  }
  return value;
}

function bool(body: Record<string, unknown>, key: string): boolean {
  const value = body[key];
  if (typeof value !== 'boolean') throw new ApiError(400, 'field_invalid', key);
  return value;
}

export interface ProductInput {
  product: ProductJson;
  status: ProductStatus;
}

export function parseProductInput(body: Record<string, unknown>): ProductInput {
  const attrsRaw = body.attrs;
  if (!attrsRaw || typeof attrsRaw !== 'object' || Array.isArray(attrsRaw)) throw new ApiError(400, 'field_invalid', 'attrs');
  const attrs: Record<string, string> = {};
  for (const [k, v] of Object.entries(attrsRaw as Record<string, unknown>)) {
    if (typeof v !== 'string' || !v) throw new ApiError(400, 'field_invalid', `attrs.${k}`);
    attrs[k] = v;
  }

  const specsRaw = body.specs;
  if (!Array.isArray(specsRaw) || specsRaw.length > 30) throw new ApiError(400, 'field_invalid', 'specs');
  const specs = specsRaw.map((s) => {
    if (!s || typeof s !== 'object') throw new ApiError(400, 'field_invalid', 'specs');
    const row = s as Record<string, unknown>;
    return { label: str(row, 'label', 80), value: str(row, 'value', 300) };
  });

  const tags = strList(body, 'tags', 10, 30);
  for (const tag of tags) if (!ID_PATTERN.test(tag)) throw new ApiError(400, 'invalid_id', 'tags');

  const images = strList(body, 'images', 12, 120);
  if (new Set(images).size !== images.length) throw new ApiError(400, 'field_invalid', 'images');

  const status = body.status;
  if (typeof status !== 'string' || !STATUSES.includes(status as ProductStatus)) throw new ApiError(400, 'field_invalid', 'status');

  let video: string | undefined;
  if (body.video !== null && body.video !== '' && body.video !== undefined) {
    video = str(body, 'video', 200);
    if (!youtubeId(video)) throw new ApiError(400, 'video_invalid', video);
  }

  const collection = body.collection === null || body.collection === '' || body.collection === undefined ? undefined : id(body, 'collection');

  return {
    status: status as ProductStatus,
    product: {
      slug: id(body, 'slug'),
      sku: str(body, 'sku', 40),
      title: str(body, 'title', 160),
      category: id(body, 'category'),
      subcategory: id(body, 'subcategory'),
      attrs,
      moq: str(body, 'moq', 40),
      leadTime: str(body, 'leadTime', 40),
      summary: str(body, 'summary', 600),
      body: strList(body, 'body', 12, 3000),
      specs,
      images,
      ...(video ? { video } : {}),
      ...(collection ? { collection } : {}),
      tags,
      featured: bool(body, 'featured'),
      order: int(body, 'order'),
      generated: bool(body, 'generated'),
    },
  };
}

// ---------- 产品 ----------

function touch(db: D1Database, now: string) {
  return db
    .prepare(`INSERT INTO meta (key, value) VALUES ('catalog_changed_at', ?1)
              ON CONFLICT(key) DO UPDATE SET value = excluded.value`)
    .bind(now);
}

/** 只查这一款产品引用到的行：整库读取在产品上千时会超出 Workers 免费版的单次 CPU 限额（错误 1102） */
async function checkProductReferences(db: D1Database, p: ProductJson): Promise<void> {
  const inJson = (values: string[]) => JSON.stringify(values);
  const attrKeys = Object.keys(p.attrs);
  const [categories, collections, attributes, attributeValues, images] = await Promise.all([
    db.prepare('SELECT id, parent_id FROM categories WHERE id IN (?1, ?2)').bind(p.category, p.subcategory).all<Pick<CategoryRow, 'id' | 'parent_id'>>(),
    db.prepare('SELECT id FROM collections WHERE id = ?1').bind(p.collection ?? null).all<{ id: string }>(),
    db.prepare('SELECT key FROM attributes WHERE key IN (SELECT value FROM json_each(?1))').bind(inJson(attrKeys)).all<{ key: string }>(),
    db
      .prepare('SELECT attr_key, value FROM attribute_values WHERE attr_key IN (SELECT value FROM json_each(?1)) AND value IN (SELECT value FROM json_each(?2))')
      .bind(inJson(attrKeys), inJson(Object.values(p.attrs)))
      .all<{ attr_key: string; value: string }>(),
    db.prepare('SELECT key FROM images WHERE key IN (SELECT value FROM json_each(?1))').bind(inJson(p.images)).all<{ key: string }>(),
  ]);

  const category = categories.results.find((c) => c.id === p.category);
  if (!category || category.parent_id !== null) throw new ApiError(400, 'category_missing', p.category);
  const sub = categories.results.find((c) => c.id === p.subcategory);
  if (!sub || sub.parent_id !== p.category) throw new ApiError(400, 'subcategory_mismatch', p.subcategory);
  if (p.collection && collections.results.length === 0) throw new ApiError(400, 'collection_missing', p.collection);
  for (const [key, value] of Object.entries(p.attrs)) {
    if (!attributes.results.some((a) => a.key === key)) throw new ApiError(400, 'attr_unknown', key);
    if (!attributeValues.results.some((v) => v.attr_key === key && v.value === value)) {
      throw new ApiError(400, 'attr_value_unknown', `${key}: ${value}`);
    }
  }
  const imageKeys = new Set(images.results.map((i) => i.key));
  for (const key of p.images) if (!imageKeys.has(key)) throw new ApiError(400, 'image_missing', key);
}

function uniqueConflict(error: unknown): ApiError | null {
  const message = error instanceof Error ? error.message : '';
  if (message.includes('products.sku')) return new ApiError(409, 'sku_taken');
  if (message.includes('products.slug')) return new ApiError(409, 'slug_taken');
  return null;
}

export async function createProduct(db: D1Database, input: ProductInput, now: string): Promise<ProductJson> {
  await checkProductReferences(db, input.product);
  const exists = await db.prepare('SELECT 1 FROM products WHERE slug = ?1').bind(input.product.slug).first();
  if (exists) throw new ApiError(409, 'slug_taken');
  const max = await db.prepare('SELECT COALESCE(MAX(position), -1) AS p FROM products').first<{ p: number }>();
  const row = productJsonToRow(input.product, {
    status: input.status,
    position: (max?.p ?? -1) + 1,
    first_published_at: null,
    updated_at: now,
  });
  const cols = Object.keys(row);
  try {
    await db.batch([
      db
        .prepare(`INSERT INTO products (${cols.join(', ')}) VALUES (${cols.map((_, i) => `?${i + 1}`).join(', ')})`)
        .bind(...Object.values(row)),
      touch(db, now),
    ]);
  } catch (error) {
    throw uniqueConflict(error) ?? error;
  }
  return input.product;
}

export async function updateProduct(db: D1Database, originalSlug: string, input: ProductInput, now: string): Promise<ProductJson> {
  const existing = await db.prepare('SELECT * FROM products WHERE slug = ?1').bind(originalSlug).first<ProductRow>();
  if (!existing) throw new ApiError(404, 'product_not_found', originalSlug);
  if (existing.first_published_at && input.product.slug !== originalSlug) throw new ApiError(409, 'slug_locked', originalSlug);
  await checkProductReferences(db, input.product);

  const row = productJsonToRow(input.product, {
    status: input.status,
    position: existing.position,
    first_published_at: existing.first_published_at,
    updated_at: now,
  });
  const entries = Object.entries(row);
  try {
    await db.batch([
      db
        .prepare(`UPDATE products SET ${entries.map(([k], i) => `${k} = ?${i + 1}`).join(', ')} WHERE slug = ?${entries.length + 1}`)
        .bind(...entries.map(([, v]) => v), originalSlug),
      touch(db, now),
    ]);
  } catch (error) {
    throw uniqueConflict(error) ?? error;
  }
  return input.product;
}

export async function deleteProduct(db: D1Database, slug: string, confirm: unknown, now: string): Promise<void> {
  // 彻底删除需要输入 slug 二次确认
  if (confirm !== slug) throw new ApiError(400, 'confirm_mismatch', slug);
  const res = await db.batch([db.prepare('DELETE FROM products WHERE slug = ?1').bind(slug), touch(db, now)]);
  if (res[0].meta.changes === 0) throw new ApiError(404, 'product_not_found', slug);
}

// ---------- 分类 ----------

async function countProductsUsing(db: D1Database, column: 'category' | 'subcategory' | 'collection', value: string) {
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM products WHERE ${column} = ?1`).bind(value).first<{ n: number }>();
  return row?.n ?? 0;
}

export async function createCategory(db: D1Database, body: Record<string, unknown>, now: string): Promise<void> {
  const categoryId = id(body, 'id');
  const parentId = body.parent_id === null || body.parent_id === undefined || body.parent_id === '' ? null : id(body, 'parent_id');
  if (parentId) {
    const parent = await db.prepare('SELECT parent_id FROM categories WHERE id = ?1').bind(parentId).first<{ parent_id: string | null }>();
    if (!parent || parent.parent_id !== null) throw new ApiError(400, 'category_missing', parentId);
  }
  const exists = await db.prepare('SELECT 1 FROM categories WHERE id = ?1').bind(categoryId).first();
  if (exists) throw new ApiError(409, 'id_taken', categoryId);
  const max = await db
    .prepare('SELECT COALESCE(MAX(sort), -1) AS s FROM categories WHERE parent_id IS ?1')
    .bind(parentId)
    .first<{ s: number }>();
  await db.batch([
    db
      .prepare(`INSERT INTO categories (id, parent_id, name, short_name, description, sort, first_published_at)
                VALUES (?1, ?2, ?3, ?4, ?5, ?6, NULL)`)
      .bind(
        categoryId,
        parentId,
        str(body, 'name', 80),
        parentId ? null : str(body, 'short_name', 40),
        parentId ? null : str(body, 'description', 400),
        (max?.s ?? -1) + 1,
      ),
    touch(db, now),
  ]);
}

export async function updateCategory(db: D1Database, categoryId: string, body: Record<string, unknown>, now: string): Promise<void> {
  const existing = await db.prepare('SELECT * FROM categories WHERE id = ?1').bind(categoryId).first<CategoryRow>();
  if (!existing) throw new ApiError(404, 'category_not_found', categoryId);
  const nextId = id(body, 'id');
  if (nextId !== categoryId) {
    if (existing.first_published_at) throw new ApiError(409, 'id_locked', categoryId);
    // 未发布的分类改 id：只在没有产品和子类引用时允许，避免级联改动
    const children = await db.prepare('SELECT COUNT(*) AS n FROM categories WHERE parent_id = ?1').bind(categoryId).first<{ n: number }>();
    const used = (await countProductsUsing(db, 'category', categoryId)) + (await countProductsUsing(db, 'subcategory', categoryId));
    if (used > 0 || (children?.n ?? 0) > 0) throw new ApiError(409, 'category_in_use', categoryId);
    const taken = await db.prepare('SELECT 1 FROM categories WHERE id = ?1').bind(nextId).first();
    if (taken) throw new ApiError(409, 'id_taken', nextId);
  }
  const isParent = existing.parent_id === null;
  await db.batch([
    db
      .prepare('UPDATE categories SET id = ?1, name = ?2, short_name = ?3, description = ?4, sort = ?5 WHERE id = ?6')
      .bind(
        nextId,
        str(body, 'name', 80),
        isParent ? str(body, 'short_name', 40) : null,
        isParent ? str(body, 'description', 400) : null,
        int(body, 'sort'),
        categoryId,
      ),
    touch(db, now),
  ]);
}

export async function deleteCategory(db: D1Database, categoryId: string, now: string): Promise<void> {
  const children = await db.prepare('SELECT COUNT(*) AS n FROM categories WHERE parent_id = ?1').bind(categoryId).first<{ n: number }>();
  if ((children?.n ?? 0) > 0) throw new ApiError(409, 'category_has_children', categoryId);
  const used = (await countProductsUsing(db, 'category', categoryId)) + (await countProductsUsing(db, 'subcategory', categoryId));
  if (used > 0) throw new ApiError(409, 'category_in_use', `${categoryId} (${used})`);
  const res = await db.batch([db.prepare('DELETE FROM categories WHERE id = ?1').bind(categoryId), touch(db, now)]);
  if (res[0].meta.changes === 0) throw new ApiError(404, 'category_not_found', categoryId);
}

// ---------- 合集 ----------

export async function createCollection(db: D1Database, body: Record<string, unknown>, now: string): Promise<void> {
  const collectionId = id(body, 'id');
  const exists = await db.prepare('SELECT 1 FROM collections WHERE id = ?1').bind(collectionId).first();
  if (exists) throw new ApiError(409, 'id_taken', collectionId);
  const max = await db.prepare('SELECT COALESCE(MAX(sort), -1) AS s FROM collections').first<{ s: number }>();
  await db.batch([
    db
      .prepare('INSERT INTO collections (id, name, description, share, sort, first_published_at) VALUES (?1, ?2, ?3, NULL, ?4, NULL)')
      .bind(collectionId, str(body, 'name', 80), str(body, 'description', 400), (max?.s ?? -1) + 1),
    touch(db, now),
  ]);
}

export async function updateCollection(db: D1Database, collectionId: string, body: Record<string, unknown>, now: string): Promise<void> {
  const existing = await db.prepare('SELECT * FROM collections WHERE id = ?1').bind(collectionId).first<CollectionRow>();
  if (!existing) throw new ApiError(404, 'collection_not_found', collectionId);
  const nextId = id(body, 'id');
  if (nextId !== collectionId) {
    if (existing.first_published_at) throw new ApiError(409, 'id_locked', collectionId);
    if ((await countProductsUsing(db, 'collection', collectionId)) > 0) throw new ApiError(409, 'collection_in_use', collectionId);
    const taken = await db.prepare('SELECT 1 FROM collections WHERE id = ?1').bind(nextId).first();
    if (taken) throw new ApiError(409, 'id_taken', nextId);
  }
  await db.batch([
    db
      .prepare('UPDATE collections SET id = ?1, name = ?2, description = ?3, sort = ?4 WHERE id = ?5')
      .bind(nextId, str(body, 'name', 80), str(body, 'description', 400), int(body, 'sort'), collectionId),
    touch(db, now),
  ]);
}

export async function deleteCollection(db: D1Database, collectionId: string, now: string): Promise<void> {
  const used = await countProductsUsing(db, 'collection', collectionId);
  if (used > 0) throw new ApiError(409, 'collection_in_use', `${collectionId} (${used})`);
  const res = await db.batch([db.prepare('DELETE FROM collections WHERE id = ?1').bind(collectionId), touch(db, now)]);
  if (res[0].meta.changes === 0) throw new ApiError(404, 'collection_not_found', collectionId);
}

// ---------- 属性词表 ----------

async function productsUsingAttr(db: D1Database, key: string, value?: string): Promise<string[]> {
  const { results } = await db.prepare('SELECT slug, attrs FROM products').all<{ slug: string; attrs: string }>();
  return results
    .filter((r) => {
      const attrs = JSON.parse(r.attrs) as Record<string, string>;
      return value === undefined ? key in attrs : attrs[key] === value;
    })
    .map((r) => r.slug);
}

function attrKey(body: Record<string, unknown>): string {
  const key = str(body, 'key', 40);
  if (!/^[a-z][a-zA-Z0-9]*$/.test(key)) throw new ApiError(400, 'invalid_id', 'key');
  return key;
}

export async function createAttribute(db: D1Database, body: Record<string, unknown>, now: string): Promise<void> {
  const key = attrKey(body);
  const exists = await db.prepare('SELECT 1 FROM attributes WHERE key = ?1').bind(key).first();
  if (exists) throw new ApiError(409, 'id_taken', key);
  const values = strList(body, 'values', 100, 80);
  if (new Set(values).size !== values.length) throw new ApiError(400, 'field_invalid', 'values');
  const max = await db.prepare('SELECT COALESCE(MAX(sort), -1) AS s FROM attributes').first<{ s: number }>();
  await db.batch([
    db
      .prepare('INSERT INTO attributes (key, label, is_filter, sort) VALUES (?1, ?2, ?3, ?4)')
      .bind(key, str(body, 'label', 60), bool(body, 'is_filter') ? 1 : 0, (max?.s ?? -1) + 1),
    ...values.map((v, i) => db.prepare('INSERT INTO attribute_values (attr_key, value, sort) VALUES (?1, ?2, ?3)').bind(key, v, i)),
    touch(db, now),
  ]);
}

/** 更新标签、是否筛选、排序，并整体替换取值列表；被产品使用的取值不能删 */
export async function updateAttribute(db: D1Database, key: string, body: Record<string, unknown>, now: string): Promise<void> {
  const exists = await db.prepare('SELECT 1 FROM attributes WHERE key = ?1').bind(key).first();
  if (!exists) throw new ApiError(404, 'attribute_not_found', key);
  const values = strList(body, 'values', 100, 80);
  if (new Set(values).size !== values.length) throw new ApiError(400, 'field_invalid', 'values');
  const { results: current } = await db
    .prepare('SELECT value FROM attribute_values WHERE attr_key = ?1')
    .bind(key)
    .all<{ value: string }>();
  for (const { value } of current) {
    if (values.includes(value)) continue;
    const users = await productsUsingAttr(db, key, value);
    if (users.length > 0) throw new ApiError(409, 'attr_value_in_use', `${value} (${users.length})`);
  }
  await db.batch([
    db
      .prepare('UPDATE attributes SET label = ?1, is_filter = ?2, sort = ?3 WHERE key = ?4')
      .bind(str(body, 'label', 60), bool(body, 'is_filter') ? 1 : 0, int(body, 'sort'), key),
    db.prepare('DELETE FROM attribute_values WHERE attr_key = ?1').bind(key),
    ...values.map((v, i) => db.prepare('INSERT INTO attribute_values (attr_key, value, sort) VALUES (?1, ?2, ?3)').bind(key, v, i)),
    touch(db, now),
  ]);
}

export async function deleteAttribute(db: D1Database, key: string, now: string): Promise<void> {
  const users = await productsUsingAttr(db, key);
  if (users.length > 0) throw new ApiError(409, 'attribute_in_use', `${key} (${users.length})`);
  const res = await db.batch([db.prepare('DELETE FROM attributes WHERE key = ?1').bind(key), touch(db, now)]);
  if (res[0].meta.changes === 0) throw new ApiError(404, 'attribute_not_found', key);
}

// ---------- 后台快照 ----------

// 产品上千时一次返回全部会超出 Workers 免费版的单次 CPU 限额，因此产品单独分页读取
export const ADMIN_PRODUCTS_PAGE = 200;

async function loadLastPublishedAt(db: D1Database): Promise<string | null> {
  const row = await db.prepare(`SELECT value FROM meta WHERE key = 'last_published_at'`).first<{ value: string }>();
  return row?.value ?? null;
}

/** 除产品以外的后台数据：分类、属性词表、合集、图片池、发布状态，以及产品总数（前端据此分页） */
export async function loadAdminSnapshot(db: D1Database) {
  const [categories, attributes, attributeValues, collections, images, meta, count, publishes] = await Promise.all([
    db.prepare('SELECT * FROM categories ORDER BY sort').all<CategoryRow>(),
    db.prepare('SELECT * FROM attributes ORDER BY sort').all<AttributeRow>(),
    db.prepare('SELECT * FROM attribute_values ORDER BY attr_key, sort').all<AttributeValueRow>(),
    db.prepare('SELECT * FROM collections ORDER BY sort').all<CollectionRow>(),
    db.prepare('SELECT key, in_repo FROM images ORDER BY key').all<Pick<ImageRow, 'key' | 'in_repo'>>(),
    db.prepare('SELECT key, value FROM meta').all<{ key: string; value: string }>(),
    db.prepare('SELECT COUNT(*) AS n FROM products').first<{ n: number }>(),
    db.prepare('SELECT id, status, commit_sha, summary, error, created_at, finished_at FROM publishes ORDER BY id DESC LIMIT 20').all(),
  ]);
  const metaMap = new Map(meta.results.map((m) => [m.key, m.value]));
  const lastPublishedAt = metaMap.get('last_published_at') ?? null;
  const changedAt = metaMap.get('catalog_changed_at') ?? null;

  return {
    categories: categories.results,
    attributes: attributes.results.map((a) => ({
      ...a,
      values: attributeValues.results.filter((v) => v.attr_key === a.key).map((v) => v.value),
    })),
    collections: collections.results,
    productCount: count!.n,
    images: images.results.map((i) => ({ key: i.key, inRepo: i.in_repo === 1 })),
    publish: {
      lastPublishedAt,
      hasChanges: changedAt !== null && (lastPublishedAt === null || changedAt > lastPublishedAt),
      history: publishes.results,
    },
  };
}

/** 从 offset 起的一页产品（每页 ADMIN_PRODUCTS_PAGE 款），顺序与导出一致 */
export async function loadAdminProducts(db: D1Database, offset: number) {
  const [lastPublishedAt, rows] = await Promise.all([
    loadLastPublishedAt(db),
    db.prepare('SELECT * FROM products ORDER BY position, slug LIMIT ?1 OFFSET ?2').bind(ADMIN_PRODUCTS_PAGE, offset).all<ProductRow>(),
  ]);
  return rows.results.map((row) => ({
    ...productRowToJson(row),
    status: row.status,
    locked: row.first_published_at !== null,
    updatedAt: row.updated_at,
    // 更新时间晚于上次发布（导入时记为一次发布）即为“有未发布改动”
    changed: lastPublishedAt === null || row.updated_at > lastPublishedAt,
  }));
}
