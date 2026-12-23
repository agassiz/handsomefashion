// 后台图片：上传后以 base64 分段存进 D1（image_data 表）并登记到图片池；预览与发布时按段拼回。
// D1 只临时保存未发布的图：发布成功后内容只保留在 GitHub 仓库，预览改从仓库读取。
// 浏览器端已把图片缩到长边 ≤2000px，这里仍在服务端校验类型、文件头与大小。
import { ApiError } from './admin-http.ts';
import { base64ToBytes, bytesToBase64, GitHubError, imagePath } from './github-publish.ts';
import type { ImageRow } from './catalog-model.ts';

export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

/** 每段 base64 字符数：保证一条 INSERT 语句低于 D1 的 100KB 上限（4 的倍数，便于单段排查） */
export const IMAGE_PART_CHARS = 90_000;

export function splitBase64(base64: string): string[] {
  const parts: string[] = [];
  for (let i = 0; i < base64.length; i += IMAGE_PART_CHARS) parts.push(base64.slice(i, i + IMAGE_PART_CHARS));
  return parts;
}

/** 读出完整 base64；没有任何分段时返回 null */
export async function loadImageBase64(db: D1Database, key: string): Promise<string | null> {
  const { results } = await db
    .prepare('SELECT base64 FROM image_data WHERE image_key = ?1 ORDER BY part')
    .bind(key)
    .all<{ base64: string }>();
  return results.length === 0 ? null : results.map((r) => r.base64).join('');
}

/** D1 里存有内容的图片 key */
export async function loadStoredImageKeys(db: D1Database): Promise<Set<string>> {
  const { results } = await db.prepare('SELECT DISTINCT image_key FROM image_data').all<{ image_key: string }>();
  return new Set(results.map((r) => r.image_key));
}

const SIGNATURES: { type: string; test: (b: Uint8Array) => boolean }[] = [
  { type: 'image/jpeg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { type: 'image/png', test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  {
    type: 'image/webp',
    test: (b) => String.fromCharCode(...b.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...b.subarray(8, 12)) === 'WEBP',
  },
];

/** 图片 key 会成为仓库文件名：用产品 slug 做前缀，加时间与随机后缀保证唯一 */
export function makeImageKey(hint: string | null, now: Date): string {
  const base = (hint ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = `${now.getTime().toString(36)}${crypto.getRandomValues(new Uint32Array(1))[0].toString(36).slice(0, 4)}`;
  return `${base || 'image'}-${suffix}`;
}

export async function uploadImage(
  db: D1Database,
  request: Request,
  now: Date,
): Promise<{ key: string }> {
  const declared = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  const length = Number(request.headers.get('content-length') ?? '0');
  if (length > IMAGE_MAX_BYTES) throw new ApiError(413, 'image_too_large');

  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.byteLength === 0) throw new ApiError(400, 'image_empty');
  if (bytes.byteLength > IMAGE_MAX_BYTES) throw new ApiError(413, 'image_too_large');
  const actual = SIGNATURES.find((s) => s.test(bytes))?.type;
  if (!actual || actual !== declared) throw new ApiError(415, 'image_type_unsupported');

  const key = makeImageKey(new URL(request.url).searchParams.get('name'), now);
  const insertPart = db.prepare('INSERT INTO image_data (image_key, part, base64) VALUES (?1, ?2, ?3)');
  // 登记与内容在同一批次（同一事务）里写入，不会留下没有内容的图片
  await db.batch([
    db
      .prepare('INSERT INTO images (key, content_type, in_repo, uploaded_at) VALUES (?1, ?2, 0, ?3)')
      .bind(key, actual, now.toISOString()),
    ...splitBase64(bytesToBase64(bytes)).map((part, i) => insertPart.bind(key, i, part)),
  ]);
  return { key };
}

/** readFile 只在 D1 没有内容时调用，按仓库路径读取文件 */
export async function readImage(
  db: D1Database,
  key: string,
  readFile: (path: string) => Promise<Uint8Array>,
): Promise<Response> {
  const row = await db.prepare('SELECT * FROM images WHERE key = ?1').bind(key).first<ImageRow>();
  if (!row) throw new ApiError(404, 'image_missing', key);
  const base64 = await loadImageBase64(db, key);
  const bytes = base64 === null ? await readRepoImage(row, readFile) : base64ToBytes(base64);
  return new Response(bytes, {
    headers: {
      'Content-Type': row.content_type,
      // 图片内容不变（key 唯一），后台内可放心缓存
      'Cache-Control': 'private, max-age=2592000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function readRepoImage(row: ImageRow, readFile: (path: string) => Promise<Uint8Array>): Promise<Uint8Array> {
  try {
    return await readFile(imagePath(row));
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) throw new ApiError(404, 'image_missing', row.key);
    throw error;
  }
}
