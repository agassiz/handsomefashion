// 产品列表：搜索、按状态和大类筛选，标出底稿与未发布改动。
import { useMemo, useState } from 'preact/hooks';
import { imageUrl, type ProductStatus, type Snapshot } from './api';
import { useI18n } from './i18n';
import { StatusBadge, btnPrimary, inputCls, inputInline } from './ui';

export function ProductList(props: { data: Snapshot }) {
  const { t } = useI18n();
  const { products, categories } = props.data;
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'' | ProductStatus>('');
  const [category, setCategory] = useState('');

  const parents = categories.filter((c) => c.parent_id === null);
  const subName = new Map(categories.map((c) => [c.id, c.name]));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) =>
        (!status || p.status === status) &&
        (!category || p.category === category) &&
        (!q || p.title.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.slug.includes(q)),
    );
  }, [products, query, status, category]);

  return (
    <section class="space-y-4">
      <div class="flex flex-wrap items-center gap-2">
        <input
          type="search"
          class={`${inputCls} sm:w-72`}
          placeholder={t('search')}
          value={query}
          onInput={(e) => setQuery(e.currentTarget.value)}
        />
        <select class={inputInline} value={status} onChange={(e) => setStatus(e.currentTarget.value as '' | ProductStatus)}>
          <option value="">{t('allStatus')}</option>
          <option value="published">{t('status_published')}</option>
          <option value="draft">{t('status_draft')}</option>
          <option value="unpublished">{t('status_unpublished')}</option>
        </select>
        <select class={inputInline} value={category} onChange={(e) => setCategory(e.currentTarget.value)}>
          <option value="">{t('allCategories')}</option>
          {parents.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <span class="text-sm text-neutral-500">{t('productCount', { count: filtered.length })}</span>
        <a href="#/products/new" class={`${btnPrimary} ml-auto`}>
          + {t('newProduct')}
        </a>
      </div>

      {filtered.length === 0 ? (
        <p class="rounded border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">{t('noProducts')}</p>
      ) : (
        <ul class="divide-y divide-neutral-200 overflow-hidden rounded border border-neutral-200 bg-white">
          {filtered.map((p) => (
            <li key={p.slug}>
              <a href={`#/products/${encodeURIComponent(p.slug)}`} class="flex items-center gap-3 px-3 py-2 hover:bg-neutral-50">
                {p.images[0] ? (
                  <img src={imageUrl(p.images[0])} alt="" loading="lazy" class="h-14 w-14 flex-none rounded object-cover" />
                ) : (
                  <span class="h-14 w-14 flex-none rounded bg-neutral-200" />
                )}
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-sm font-semibold">{p.title}</span>
                  <span class="block truncate text-xs text-neutral-500">
                    {p.sku} · {subName.get(p.subcategory)} · {p.slug}
                  </span>
                </span>
                <span class="flex flex-none flex-wrap justify-end gap-1">
                  {p.generated && <span class="rounded bg-sky-100 px-2 py-0.5 text-xs text-sky-800">{t('badgeGenerated')}</span>}
                  {p.changed && <span class="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">{t('badgeChanged')}</span>}
                  <StatusBadge status={p.status} />
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
