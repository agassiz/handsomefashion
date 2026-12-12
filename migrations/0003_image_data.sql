-- 图片内容改存 D1（不再使用 R2）：按段存 base64 文本。
-- 分段是因为 D1 单条 SQL 语句上限 100KB、单行上限 2MB；读取时按 part 顺序拼接即为完整 base64。
CREATE TABLE image_data (
  image_key TEXT NOT NULL REFERENCES images(key) ON DELETE CASCADE,
  part INTEGER NOT NULL,
  base64 TEXT NOT NULL,
  PRIMARY KEY (image_key, part)
);

ALTER TABLE images DROP COLUMN r2_key;
