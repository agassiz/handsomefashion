-- 产品详情页图库第一位的视频：只存 YouTube 链接，可为空（没有视频的产品保持原样）
-- 回滚：ALTER TABLE products DROP COLUMN video;
ALTER TABLE products ADD COLUMN video TEXT;
