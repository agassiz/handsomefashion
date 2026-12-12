-- 后台登录失败计数：同一 IP 在 15 分钟内连续失败 5 次锁定 15 分钟，登录成功即清除。
CREATE TABLE login_failures (
  ip TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  first_failed_at TEXT NOT NULL,
  locked_until TEXT
);
