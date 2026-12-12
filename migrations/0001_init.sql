-- 产品后台数据库（Cloudflare D1 / SQLite）
-- D1 是产品数据的唯一来源；发布时导出为 src/data/catalog/products.json 与 taxonomy.json。

-- 分类树：parent_id 为空是大类，否则是子类。short_name / description 只有大类使用。
CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  parent_id TEXT REFERENCES categories(id),
  name TEXT NOT NULL,
  short_name TEXT,
  description TEXT,
  sort INTEGER NOT NULL,
  -- 首次发布时间；非空后 id 锁定（id 是网址的一部分）
  first_published_at TEXT
);

-- 属性词表（面料、工艺、版型、颜色……）。is_filter = 1 的属性出现在列表页筛选里。
CREATE TABLE attributes (
  key TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  is_filter INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL
);

CREATE TABLE attribute_values (
  attr_key TEXT NOT NULL REFERENCES attributes(key) ON DELETE CASCADE,
  value TEXT NOT NULL,
  sort INTEGER NOT NULL,
  PRIMARY KEY (attr_key, value)
);

CREATE TABLE collections (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  -- 旧生成脚本使用的占比，网站不读取；为空时导出不带该字段
  share REAL,
  sort INTEGER NOT NULL,
  first_published_at TEXT
);

-- 图片池：原图存 R2；in_repo = 1 表示已提交进仓库 src/assets/images/catalog/
CREATE TABLE images (
  key TEXT PRIMARY KEY,
  r2_key TEXT NOT NULL,
  content_type TEXT NOT NULL,
  in_repo INTEGER NOT NULL DEFAULT 0,
  uploaded_at TEXT NOT NULL
);

-- attrs / body / specs / images / tags 存 JSON 文本，原样保留键顺序
CREATE TABLE products (
  slug TEXT PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL REFERENCES categories(id),
  subcategory TEXT NOT NULL REFERENCES categories(id),
  attrs TEXT NOT NULL,
  moq TEXT NOT NULL,
  lead_time TEXT NOT NULL,
  summary TEXT NOT NULL,
  body TEXT NOT NULL,
  specs TEXT NOT NULL,
  images TEXT NOT NULL,
  collection TEXT REFERENCES collections(id),
  tags TEXT NOT NULL,
  featured INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  generated INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('draft', 'published', 'unpublished')),
  -- 导出时的排列顺序（与 products.json 中的顺序一致），新产品追加在末尾
  position INTEGER NOT NULL,
  first_published_at TEXT,
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_products_status ON products(status);
CREATE INDEX idx_products_subcategory ON products(subcategory);

-- 发布记录
CREATE TABLE publishes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  status TEXT NOT NULL CHECK (status IN ('committing', 'building', 'success', 'failure')),
  commit_sha TEXT,
  summary TEXT,
  error TEXT,
  created_at TEXT NOT NULL,
  finished_at TEXT
);

-- 键值表：catalog_changed_at 记录最近一次写入，用来判断是否有未发布改动
CREATE TABLE meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
