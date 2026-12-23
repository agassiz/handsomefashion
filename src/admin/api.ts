// 后台前端调用 /api/admin 的封装：统一带防 CSRF 请求头，错误转成 AdminApiError（错误码由界面翻译）。

export interface ProductJson {
  slug: string;
  sku: string;
  title: string;
  category: string;
  subcategory: string;
  attrs: Record<string, string>;
  moq: string;
  leadTime: string;
  summary: string;
  body: string[];
  specs: { label: string; value: string }[];
  images: string[];
  video?: string;
  collection?: string;
  tags: string[];
  featured: boolean;
  order: number;
  generated: boolean;
}

export type ProductStatus = 'draft' | 'published' | 'unpublished';

export interface AdminProduct extends ProductJson {
  status: ProductStatus;
  locked: boolean;
  updatedAt: string;
  changed: boolean;
}

export interface Category {
  id: string;
  parent_id: string | null;
  name: string;
  short_name: string | null;
  description: string | null;
  sort: number;
  first_published_at: string | null;
}

export interface Attribute {
  key: string;
  label: string;
  is_filter: number;
  sort: number;
  values: string[];
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  share: number | null;
  sort: number;
  first_published_at: string | null;
}

export interface PublishRecord {
  id: number;
  status: 'committing' | 'building' | 'success' | 'failure';
  commit_sha: string | null;
  summary: string | null;
  error: string | null;
  created_at: string;
  finished_at: string | null;
}

export interface Snapshot {
  categories: Category[];
  attributes: Attribute[];
  collections: Collection[];
  products: AdminProduct[];
  images: { key: string; inRepo: boolean }[];
  publish: { lastPublishedAt: string | null; hasChanges: boolean; history: PublishRecord[] };
}

export interface Issue {
  code: string;
  target: string;
  detail?: string;
}

export class AdminApiError extends Error {
  readonly code: string;
  readonly detail: string | undefined;
  readonly issues: Issue[];
  constructor(code: string, detail?: string, issues: Issue[] = []) {
    super(code);
    this.code = code;
    this.detail = detail;
    this.issues = issues;
  }
}

async function request<T>(method: string, path: string, body?: unknown, raw?: { data: Blob; type: string }, base = '/api/admin/'): Promise<T> {
  const headers: Record<string, string> = { 'X-Admin-Request': '1' };
  let payload: BodyInit | undefined;
  if (raw) {
    headers['Content-Type'] = raw.type;
    payload = raw.data;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, { method, headers, body: payload, credentials: 'same-origin' });
  } catch {
    throw new AdminApiError('network');
  }
  const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string; detail?: string; issues?: Issue[] } | null;
  if (!res.ok || !data || data.ok === false) {
    throw new AdminApiError(data?.error ?? (res.status === 403 ? 'not_authenticated' : 'internal_error'), data?.detail, data?.issues);
  }
  return data as T;
}

export const api = {
  session: () => request<{ login: string }>('GET', 'session'),
  logout: () => request('POST', 'logout'),
  login: (username: string, password: string) => request('POST', 'login', { username, password }, undefined, '/api/auth/'),
  /** 产品分页读取再合并：一次返回全部会超出后端单次计算限额 */
  catalog: async (): Promise<Snapshot> => {
    const { productCount, ...base } = await request<Omit<Snapshot, 'products'> & { productCount: number }>('GET', 'catalog');
    const products: AdminProduct[] = [];
    while (products.length < productCount) {
      const page = await request<{ products: AdminProduct[] }>('GET', `products?offset=${products.length}`);
      if (page.products.length === 0) break; // 读取期间有产品被删除
      products.push(...page.products);
    }
    return { ...base, products };
  },
  createProduct: (p: unknown) => request('POST', 'products', p),
  updateProduct: (slug: string, p: unknown) => request('PUT', `products/${encodeURIComponent(slug)}`, p),
  deleteProduct: (slug: string, confirm: string) => request('DELETE', `products/${encodeURIComponent(slug)}`, { confirm }),
  save: (kind: 'categories' | 'collections' | 'attributes', id: string | null, body: unknown) =>
    id === null ? request('POST', kind, body) : request('PUT', `${kind}/${encodeURIComponent(id)}`, body),
  remove: (kind: 'categories' | 'collections' | 'attributes', id: string) => request('DELETE', `${kind}/${encodeURIComponent(id)}`),
  uploadImage: (blob: Blob, type: string, name: string) =>
    request<{ key: string }>('POST', `images?name=${encodeURIComponent(name)}`, undefined, { data: blob, type }),
  publish: () => request<{ publishId: number; commitSha: string }>('POST', 'publish', {}),
  publishStatus: (id: number) => request<{ state: PublishRecord['status']; url: string | null }>('GET', `publish/${id}`),
};

export const imageUrl = (key: string) => `/api/admin/images/${encodeURIComponent(key)}`;
