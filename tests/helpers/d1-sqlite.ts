// 测试用：用 Node 自带的 node:sqlite 模拟 D1 的 prepare/bind/all/first/run/batch 接口，
// 让后台代码在测试里跑真实的 SQLite（建表 SQL 与线上 D1 相同）。
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';

type Param = string | number | null;

class Statement {
  // node --experimental-strip-types 不支持构造函数参数属性，字段显式声明
  readonly db: DatabaseSync;
  readonly sql: string;
  readonly params: Param[];

  constructor(db: DatabaseSync, sql: string, params: Param[] = []) {
    this.db = db;
    this.sql = sql;
    this.params = params;
  }

  bind(...params: Param[]) {
    return new Statement(this.db, this.sql, params);
  }

  async all<T>() {
    return { results: this.db.prepare(this.sql).all(...this.params) as T[], success: true };
  }

  async first<T>(column?: string) {
    const row = this.db.prepare(this.sql).get(...this.params) as Record<string, unknown> | undefined;
    if (!row) return null;
    return (column ? row[column] : row) as T;
  }

  async run() {
    const info = this.db.prepare(this.sql).run(...this.params);
    return { success: true, meta: { changes: Number(info.changes), last_row_id: Number(info.lastInsertRowid) } };
  }

  // batch 内部用：同步执行
  runSync() {
    const stmt = this.db.prepare(this.sql);
    return /^\s*select/i.test(this.sql)
      ? { results: stmt.all(...this.params), success: true }
      : { results: [], success: true, meta: { changes: Number(stmt.run(...this.params).changes) } };
  }
}

export class FakeD1 {
  readonly sqlite: DatabaseSync;

  constructor() {
    this.sqlite = new DatabaseSync(':memory:');
    // D1 默认开启外键约束
    this.sqlite.exec('PRAGMA foreign_keys = ON;');
  }

  prepare(sql: string) {
    return new Statement(this.sqlite, sql);
  }

  /** 与 D1 一致：batch 中的语句在同一事务里执行，任一失败整体回滚 */
  async batch(statements: Statement[]) {
    this.sqlite.exec('BEGIN');
    try {
      const results = statements.map((s) => s.runSync());
      this.sqlite.exec('COMMIT');
      return results;
    } catch (error) {
      this.sqlite.exec('ROLLBACK');
      throw error;
    }
  }

  async exec(sql: string) {
    this.sqlite.exec(sql);
  }
}

/** 建一个已执行全部结构迁移的内存数据库（种子数据 0002 由各测试用 catalogToSql 自行写入） */
export function createDb(): FakeD1 {
  const db = new FakeD1();
  const dir = new URL('../../migrations/', import.meta.url);
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.sql') && n !== '0002_seed.sql').sort()) {
    db.sqlite.exec(readFileSync(new URL(name, dir), 'utf8'));
  }
  return db;
}

/** 后台代码的参数类型是 D1Database；测试替身只实现了用到的方法 */
export function asD1(db: FakeD1): D1Database {
  return db as unknown as D1Database;
}
