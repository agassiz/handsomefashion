// 产品编辑：新建与修改共用。已发布过的产品 slug 锁定；彻底删除需输入 slug 确认。
import { useMemo, useState } from 'preact/hooks';
import { api, imageUrl, type ProductJson, type ProductStatus, type Snapshot } from './api';
import { navigate } from './App';
import { useI18n } from './i18n';
import { resizeToJpeg } from './resize';
import { ErrorBox, Field, btnDanger, btnGhost, btnPrimary, inputCls, useAction } from './ui';

interface FormState extends Omit<ProductJson, 'collection' | 'video'> {
  collection: string;
  video: string;
  status: ProductStatus;
}

function emptyForm(data: Snapshot): FormState {
  return {
    slug: '',
    sku: '',
    title: '',
    category: '',
    subcategory: '',
    attrs: {},
    moq: '',
    leadTime: '',
    summary: '',
    body: [''],
    specs: [],
    images: [],
    video: '',
    collection: '',
    tags: [],
    featured: false,
    order: Math.max(0, ...data.products.map((p) => p.order)) + 10,
    generated: false,
    status: 'draft',
  };
}

function move<T>(list: T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function ProductEditor(props: { data: Snapshot; slug: string | null; onSaved: () => Promise<void> }) {
  const { t } = useI18n();
  const { data } = props;
  const existing = props.slug === null ? null : data.products.find((p) => p.slug === props.slug);

  const [form, setForm] = useState<FormState>(() => {
    if (!existing) return emptyForm(data);
    const { status, locked: _l, updatedAt: _u, changed: _c, collection, video, ...rest } = existing;
    return { ...rest, collection: collection ?? '', video: video ?? '', status };
  });
  const [tagsText, setTagsText] = useState(form.tags.join(', '));
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [showPool, setShowPool] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const save = useAction();
  const upload = useAction();
  const remove = useAction();

  const parents = data.categories.filter((c) => c.parent_id === null);
  const subs = data.categories.filter((c) => c.parent_id === form.category);
  const locked = existing?.locked ?? false;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setSavedAt(null);
    setForm((f) => ({ ...f, [key]: value }));
  };

  const poolKeys = useMemo(() => data.images.map((i) => i.key).filter((k) => !form.images.includes(k)), [data.images, form.images]);

  if (props.slug !== null && !existing) {
    return (
      <div class="space-y-3">
        <ErrorBox error={new Error(t('err_product_not_found'))} />
        <a class={btnGhost} href="#/products">
          ← {t('back')}
        </a>
      </div>
    );
  }

  async function onSubmit(e: Event) {
    e.preventDefault();
    const tags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const payload = {
      ...form,
      tags,
      body: form.body.map((b) => b.trim()).filter(Boolean),
      collection: form.collection || null,
      video: form.video.trim() || null,
    };
    const ok = await save.run(async () => {
      if (existing) await api.updateProduct(existing.slug, payload);
      else await api.createProduct(payload);
      return true;
    });
    if (!ok) return;
    await props.onSaved();
    setSavedAt(Date.now());
    if (!existing || existing.slug !== payload.slug) navigate(`products/${encodeURIComponent(payload.slug)}`);
  }

  async function onUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    const keys = await upload.run(async () => {
      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        const blob = await resizeToJpeg(file);
        const { key } = await api.uploadImage(blob, 'image/jpeg', form.slug || form.title || file.name.replace(/\.[^.]+$/, ''));
        uploaded.push(key);
      }
      return uploaded;
    });
    if (!keys) return;
    set('images', [...form.images, ...keys]);
    // 刷新图片池，让新图在“图片库”里也可选
    await props.onSaved();
  }

  async function onDelete() {
    if (!existing) return;
    const ok = await remove.run(async () => {
      await api.deleteProduct(existing.slug, confirmText);
      return true;
    });
    if (!ok) return;
    await props.onSaved();
    navigate('products');
  }

  return (
    <form class="space-y-6" onSubmit={onSubmit}>
      <div class="flex flex-wrap items-center gap-2">
        <a class={btnGhost} href="#/products">
          ← {t('back')}
        </a>
        <h1 class="text-lg font-bold">{existing ? `${t('editProduct')} · ${existing.title}` : t('newProduct')}</h1>
        <div class="ml-auto flex items-center gap-2">
          {savedAt && <span class="text-sm text-emerald-700">{t('saved')}</span>}
          <button type="submit" class={btnPrimary} disabled={save.busy || upload.busy}>
            {save.busy ? t('saving') : t('save')}
          </button>
        </div>
      </div>
      <ErrorBox error={save.error} />

      <section class="grid gap-4 rounded border border-neutral-200 bg-white p-4 sm:grid-cols-2">
        <Field label={t('fieldTitle')} class="sm:col-span-2">
          <input class={inputCls} required maxLength={160} value={form.title} onInput={(e) => set('title', e.currentTarget.value)} />
        </Field>
        <Field label={t('fieldSlug')} hint={locked ? t('slugLocked') : undefined}>
          <input
            class={inputCls}
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            disabled={locked}
            value={form.slug}
            onInput={(e) => set('slug', e.currentTarget.value.toLowerCase())}
          />
        </Field>
        <Field label={t('fieldSku')}>
          <input class={inputCls} required maxLength={40} value={form.sku} onInput={(e) => set('sku', e.currentTarget.value)} />
        </Field>
        <Field label={t('fieldStatus')}>
          <select class={inputCls} value={form.status} onChange={(e) => set('status', e.currentTarget.value as ProductStatus)}>
            <option value="draft">{t('status_draft')}</option>
            <option value="published">{t('status_published')}</option>
            <option value="unpublished">{t('status_unpublished')}</option>
          </select>
        </Field>
        <Field label={t('fieldCollection')}>
          <select class={inputCls} value={form.collection} onChange={(e) => set('collection', e.currentTarget.value)}>
            <option value="">{t('none')}</option>
            {data.collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('fieldCategory')}>
          <select
            class={inputCls}
            required
            value={form.category}
            onChange={(e) => {
              setSavedAt(null);
              const category = e.currentTarget.value;
              setForm((f) => ({ ...f, category, subcategory: '' }));
            }}
          >
            <option value="">{t('selectPlaceholder')}</option>
            {parents.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('fieldSubcategory')}>
          <select class={inputCls} required value={form.subcategory} onChange={(e) => set('subcategory', e.currentTarget.value)}>
            <option value="">{t('selectPlaceholder')}</option>
            {subs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('fieldMoq')}>
          <input class={inputCls} required maxLength={40} value={form.moq} onInput={(e) => set('moq', e.currentTarget.value)} />
        </Field>
        <Field label={t('fieldLeadTime')}>
          <input class={inputCls} required maxLength={40} value={form.leadTime} onInput={(e) => set('leadTime', e.currentTarget.value)} />
        </Field>
        <Field label={t('fieldSummary')} class="sm:col-span-2">
          <textarea class={inputCls} rows={3} required maxLength={600} value={form.summary} onInput={(e) => set('summary', e.currentTarget.value)} />
        </Field>
        <Field label={t('fieldTags')}>
          <input
            class={inputCls}
            value={tagsText}
            onInput={(e) => {
              setSavedAt(null);
              setTagsText(e.currentTarget.value);
            }}
          />
        </Field>
        <Field label={t('fieldOrder')}>
          <input
            class={inputCls}
            type="number"
            step={1}
            required
            value={form.order}
            onInput={(e) => set('order', Number.parseInt(e.currentTarget.value || '0', 10))}
          />
        </Field>
        <label class="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.currentTarget.checked)} />
          {t('fieldFeatured')}
        </label>
        <label class="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.generated} onChange={(e) => set('generated', e.currentTarget.checked)} />
          {t('fieldGenerated')}
        </label>
      </section>

      <section class="space-y-3 rounded border border-neutral-200 bg-white p-4">
        <h2 class="font-semibold">{t('fieldImages')}</h2>
        <p class="text-xs text-neutral-500">{t('mediaHint')}</p>
        <Field label={t('fieldVideo')} hint={t('videoHint')}>
          <input
            class={inputCls}
            type="url"
            maxLength={200}
            placeholder="https://www.youtube.com/watch?v=..."
            value={form.video}
            onInput={(e) => set('video', e.currentTarget.value)}
          />
        </Field>
        <p class="text-xs text-neutral-500">{t('imagesHint')}</p>
        <ul class="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {form.images.map((key, i) => (
            <li key={key} class="rounded border border-neutral-200 p-2">
              <img src={imageUrl(key)} alt="" class="aspect-square w-full rounded object-cover" />
              <p class="mt-1 truncate text-xs text-neutral-500" title={key}>
                {key}
              </p>
              <div class="mt-1 flex gap-1">
                <button type="button" class={`${btnGhost} px-2 py-1 text-xs`} disabled={i === 0} onClick={() => set('images', move(form.images, i, -1))}>
                  ←
                </button>
                <button
                  type="button"
                  class={`${btnGhost} px-2 py-1 text-xs`}
                  disabled={i === form.images.length - 1}
                  onClick={() => set('images', move(form.images, i, 1))}
                >
                  →
                </button>
                <button type="button" class={`${btnDanger} ml-auto px-2 py-1 text-xs`} onClick={() => set('images', form.images.filter((k) => k !== key))}>
                  {t('remove')}
                </button>
              </div>
            </li>
          ))}
        </ul>
        <div class="flex flex-wrap gap-2">
          <label class={`${btnGhost} cursor-pointer ${upload.busy ? 'pointer-events-none opacity-50' : ''}`}>
            {upload.busy ? t('uploading') : t('uploadImages')}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              class="sr-only"
              disabled={upload.busy}
              onChange={(e) => {
                void onUpload(e.currentTarget.files);
                e.currentTarget.value = '';
              }}
            />
          </label>
          <button type="button" class={btnGhost} onClick={() => setShowPool((v) => !v)}>
            {t('pickFromPool')}
          </button>
        </div>
        <ErrorBox error={upload.error} />
        {showPool && (
          <div class="max-h-80 overflow-y-auto rounded border border-neutral-200 p-2">
            <p class="mb-2 text-xs font-semibold text-neutral-600">{t('imagePool')}</p>
            <ul class="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {poolKeys.map((key) => (
                <li key={key}>
                  <button type="button" class="block w-full" title={key} onClick={() => set('images', [...form.images, key])}>
                    <img src={imageUrl(key)} alt={key} loading="lazy" class="aspect-square w-full rounded object-cover hover:ring-2 hover:ring-[var(--color-accent)]" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section class="space-y-3 rounded border border-neutral-200 bg-white p-4">
        <h2 class="font-semibold">{t('fieldAttrs')}</h2>
        <div class="grid gap-4 sm:grid-cols-2">
          {data.attributes.map((a) => (
            <Field key={a.key} label={a.label}>
              <select
                class={inputCls}
                value={form.attrs[a.key] ?? ''}
                onChange={(e) => {
                  const value = e.currentTarget.value;
                  const attrs = { ...form.attrs };
                  if (value) attrs[a.key] = value;
                  else delete attrs[a.key];
                  set('attrs', attrs);
                }}
              >
                <option value="">{t('none')}</option>
                {a.values.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
          ))}
        </div>
      </section>

      <section class="space-y-3 rounded border border-neutral-200 bg-white p-4">
        <h2 class="font-semibold">{t('fieldSpecs')}</h2>
        {form.specs.map((s, i) => (
          <div key={i} class="flex flex-wrap gap-2 sm:flex-nowrap">
            <input
              class={`${inputCls} sm:w-48`}
              placeholder={t('specLabel')}
              required
              value={s.label}
              onInput={(e) => set('specs', form.specs.map((x, j) => (j === i ? { ...x, label: e.currentTarget.value } : x)))}
            />
            <input
              class={inputCls}
              placeholder={t('specValue')}
              required
              value={s.value}
              onInput={(e) => set('specs', form.specs.map((x, j) => (j === i ? { ...x, value: e.currentTarget.value } : x)))}
            />
            <button type="button" class={`${btnGhost} px-2`} title={t('moveUp')} onClick={() => set('specs', move(form.specs, i, -1))}>
              ↑
            </button>
            <button type="button" class={btnDanger} onClick={() => set('specs', form.specs.filter((_, j) => j !== i))}>
              {t('remove')}
            </button>
          </div>
        ))}
        <button type="button" class={btnGhost} onClick={() => set('specs', [...form.specs, { label: '', value: '' }])}>
          + {t('addSpec')}
        </button>
      </section>

      <section class="space-y-3 rounded border border-neutral-200 bg-white p-4">
        <h2 class="font-semibold">{t('fieldBody')}</h2>
        {form.body.map((para, i) => (
          <div key={i} class="flex gap-2">
            <textarea
              class={inputCls}
              rows={3}
              value={para}
              onInput={(e) => set('body', form.body.map((x, j) => (j === i ? e.currentTarget.value : x)))}
            />
            <button type="button" class={`${btnDanger} self-start`} onClick={() => set('body', form.body.filter((_, j) => j !== i))}>
              {t('remove')}
            </button>
          </div>
        ))}
        <button type="button" class={btnGhost} onClick={() => set('body', [...form.body, ''])}>
          + {t('addParagraph')}
        </button>
      </section>

      {existing && (
        <section class="space-y-2 rounded border border-red-200 bg-white p-4">
          <p class="text-sm text-neutral-700">{t('typeToConfirm', { target: existing.slug })}</p>
          <div class="flex flex-wrap gap-2">
            <input class={`${inputCls} sm:max-w-xs`} value={confirmText} onInput={(e) => setConfirmText(e.currentTarget.value)} />
            <button type="button" class={btnDanger} disabled={remove.busy || confirmText !== existing.slug} onClick={onDelete}>
              {t('confirmDelete')}
            </button>
          </div>
          <ErrorBox error={remove.error} />
        </section>
      )}
    </form>
  );
}
