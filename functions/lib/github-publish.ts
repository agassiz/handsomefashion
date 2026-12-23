// 发布到 GitHub：用 Git Data API 基于最新 main 生成“一个”提交（JSON + 新图 + 删除旧图），
// 推送后由 Cloudflare Pages 照常自动构建。构建状态从该提交的 check runs / commit status 读取。
import type { ImageRow, ProductJson } from './catalog-model.ts';

export const CATALOG_DIR = 'src/assets/images/catalog';
export const PRODUCTS_PATH = 'src/data/catalog/products.json';
export const TAXONOMY_PATH = 'src/data/catalog/taxonomy.json';
const PAGES_DIR = 'src/content/pages/';
const PAGE_IMAGE_REF = /images\/catalog\/([a-z0-9-]+)\.(?:jpe?g|png|webp)/gi;

export interface GitHubConfig {
  token: string;
  /** owner/name */
  repo: string;
  branch: string;
}

export class GitHubError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export interface TreeEntry {
  path: string;
  type: 'blob' | 'tree' | 'commit';
  sha: string;
}

export function createGitHubClient(config: GitHubConfig, fetchImpl: typeof fetch = fetch) {
  const headers = {
    Authorization: `Bearer ${config.token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'handsomefashion-admin',
  };

  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetchImpl(`https://api.github.com/repos/${config.repo}${path}`, {
      method,
      headers: { ...headers, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) {
      // 只记录状态码与接口路径，不输出令牌或响应里的敏感内容
      throw new GitHubError(`GitHub ${method} ${path} 失败（${res.status}）`, res.status);
    }
    return (await res.json()) as T;
  }

  return {
    async headCommit() {
      const ref = await call<{ object: { sha: string } }>('GET', `/git/ref/heads/${config.branch}`);
      const commit = await call<{ sha: string; tree: { sha: string } }>('GET', `/git/commits/${ref.object.sha}`);
      return { commitSha: commit.sha, treeSha: commit.tree.sha };
    },
    async listTree(treeSha: string) {
      const tree = await call<{ tree: TreeEntry[]; truncated: boolean }>('GET', `/git/trees/${treeSha}?recursive=1`);
      if (tree.truncated) throw new GitHubError('仓库文件树过大，GitHub 返回了不完整的列表', 500);
      return tree.tree;
    },
    async readBlobText(sha: string) {
      const blob = await call<{ content: string; encoding: string }>('GET', `/git/blobs/${sha}`);
      if (blob.encoding !== 'base64') throw new GitHubError(`未知的 blob 编码：${blob.encoding}`, 500);
      return new TextDecoder().decode(base64ToBytes(blob.content.replace(/\n/g, '')));
    },
    /** 读取分支上的文件原始内容（后台预览已发布图片用） */
    async readFile(path: string): Promise<Uint8Array> {
      const res = await fetchImpl(`https://api.github.com/repos/${config.repo}/contents/${path}?ref=${config.branch}`, {
        headers: { ...headers, Accept: 'application/vnd.github.raw+json' },
      });
      if (!res.ok) throw new GitHubError(`GitHub GET /contents/${path} 失败（${res.status}）`, res.status);
      return new Uint8Array(await res.arrayBuffer());
    },
    async createBlob(content: string, encoding: 'utf-8' | 'base64') {
      return (await call<{ sha: string }>('POST', '/git/blobs', { content, encoding })).sha;
    },
    async createTree(baseTree: string, entries: { path: string; sha: string | null }[]) {
      const tree = entries.map((e) => ({ path: e.path, mode: '100644', type: 'blob', sha: e.sha }));
      return (await call<{ sha: string }>('POST', '/git/trees', { base_tree: baseTree, tree })).sha;
    },
    async createCommit(message: string, treeSha: string, parentSha: string) {
      return (await call<{ sha: string }>('POST', '/git/commits', { message, tree: treeSha, parents: [parentSha] })).sha;
    },
    /** 非强制更新：main 在此期间被别人推进时 GitHub 返回 422，由调用方重试 */
    async updateRef(commitSha: string) {
      await call('PATCH', `/git/refs/heads/${config.branch}`, { sha: commitSha, force: false });
    },
    /**
     * Cloudflare Pages 可能以 check run 或 commit status 回报构建结果。两个接口分别需要令牌的
     * Checks 只读与 Commit statuses 只读权限；互不拖累：一个失败时用另一个的结果，都失败才报错。
     */
    async commitChecks(sha: string) {
      const [runs, status] = await Promise.allSettled([
        call<{ check_runs: { name: string; status: string; conclusion: string | null; html_url: string | null; details_url: string | null }[] }>(
          'GET',
          `/commits/${sha}/check-runs`,
        ),
        call<{ statuses: { context: string; state: string; target_url: string | null }[] }>('GET', `/commits/${sha}/status`),
      ]);
      if (runs.status === 'rejected' && status.status === 'rejected') throw runs.reason;
      return {
        runs: runs.status === 'fulfilled' ? runs.value.check_runs : [],
        statuses: status.status === 'fulfilled' ? status.value.statuses : [],
      };
    },
  };
}

export type GitHubClient = ReturnType<typeof createGitHubClient>;

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function extensionFor(contentType: string): string {
  if (contentType === 'image/png') return 'png';
  if (contentType === 'image/webp') return 'webp';
  if (contentType === 'image/jpeg') return 'jpg';
  throw new Error(`不支持的图片类型：${contentType}`);
}

/** 图片在仓库中的路径 */
export const imagePath = (image: Pick<ImageRow, 'key' | 'content_type'>) =>
  `${CATALOG_DIR}/${image.key}.${extensionFor(image.content_type)}`;

/** 内页 Markdown 引用的商品图 key（这些图即使没有产品使用也不能删） */
export function pageImageRefs(markdown: string[]): Set<string> {
  const keys = new Set<string>();
  for (const text of markdown) {
    for (const match of text.matchAll(PAGE_IMAGE_REF)) keys.add(match[1]);
  }
  return keys;
}

export interface ImagePlan {
  /** 上架产品引用、但仓库里还没有的图（从 D1 image_data 读取后提交） */
  add: ImageRow[];
  /** 仓库里既没被上架产品引用、也不在 protectedKeys（内页引用、只存在仓库的图）里的图 */
  remove: string[];
}

export function planImages(
  products: ProductJson[],
  images: ImageRow[],
  repoTree: TreeEntry[],
  protectedKeys: Set<string>,
): ImagePlan {
  const used = new Set(products.flatMap((p) => p.images));
  const prefix = `${CATALOG_DIR}/`;
  // 图片有几千张，每个文件只解析一次 key（key 不含点号，见 ID_PATTERN）
  const repoFiles = new Map<string, string>();
  for (const e of repoTree) {
    if (e.type === 'blob' && e.path.startsWith(prefix)) repoFiles.set(e.path, e.path.slice(prefix.length, e.path.lastIndexOf('.')));
  }
  const repoKeys = new Set(repoFiles.values());
  const byKey = new Map(images.map((i) => [i.key, i]));

  const add: ImageRow[] = [];
  for (const key of [...used].filter((k) => !repoKeys.has(k)).sort()) {
    const image = byKey.get(key);
    if (!image) throw new Error(`图片 ${key} 未登记，校验应已拦截`);
    add.push(image);
  }
  const remove: string[] = [];
  for (const [path, key] of repoFiles) if (!used.has(key) && !protectedKeys.has(key)) remove.push(path);
  remove.sort();
  return { add, remove };
}

export interface CommitInput {
  productsJson: string;
  taxonomyJson: string;
  /** 新图：仓库路径 → base64 内容 */
  newImages: { path: string; base64: string }[];
  removePaths: string[];
  message: string;
}

/** 生成一个提交并推进 main；main 被并发推进时基于新的 head 重试一次 */
export async function commitCatalog(client: GitHubClient, input: CommitInput, base: { commitSha: string; treeSha: string }) {
  const entries: { path: string; sha: string | null }[] = [
    { path: PRODUCTS_PATH, sha: await client.createBlob(input.productsJson, 'utf-8') },
    { path: TAXONOMY_PATH, sha: await client.createBlob(input.taxonomyJson, 'utf-8') },
  ];
  for (const image of input.newImages) {
    entries.push({ path: image.path, sha: await client.createBlob(image.base64, 'base64') });
  }
  for (const path of input.removePaths) entries.push({ path, sha: null });

  let head = base;
  for (let attempt = 0; attempt < 2; attempt++) {
    const tree = await client.createTree(head.treeSha, entries);
    const commit = await client.createCommit(input.message, tree, head.commitSha);
    try {
      await client.updateRef(commit);
      return commit;
    } catch (error) {
      if (!(error instanceof GitHubError) || error.status !== 422 || attempt === 1) throw error;
      head = await client.headCommit();
    }
  }
  throw new GitHubError('发布提交失败', 500);
}

export type BuildState = 'building' | 'success' | 'failure';

/** 汇总一个提交上的检查结果；还没有任何检查时视为构建中 */
export function summarizeChecks(checks: Awaited<ReturnType<GitHubClient['commitChecks']>>): { state: BuildState; url: string | null } {
  const runs = checks.runs.map((r) => ({
    done: r.status === 'completed',
    ok: r.conclusion === 'success' || r.conclusion === 'neutral' || r.conclusion === 'skipped',
    url: r.details_url ?? r.html_url,
  }));
  const statuses = checks.statuses.map((s) => ({
    done: s.state !== 'pending',
    ok: s.state === 'success',
    url: s.target_url,
  }));
  const all = [...runs, ...statuses];
  const failed = all.find((c) => c.done && !c.ok);
  if (failed) return { state: 'failure', url: failed.url };
  if (all.length > 0 && all.every((c) => c.done)) return { state: 'success', url: all[0].url };
  return { state: 'building', url: all.find((c) => c.url)?.url ?? null };
}
