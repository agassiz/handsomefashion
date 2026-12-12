// 分类树：大类（有简称和描述）+ 子类。已发布的 id 锁定；有产品或子类时不能删。
import { useState } from 'preact/hooks';
import { api, type Category, type Snapshot } from './api';
import { useI18n } from './i18n';
import { ErrorBox, Field, btnDanger, btnGhost, btnPrimary, inputCls, useAction } from './ui';

type Draft = { id: string; name: string; short_name: string; description: string; sort: number };

function CategoryForm(props: {
  initial: Category | null;
  parentId: string | null;
  onDone: () => Promise<void>;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const isParent = props.parentId === null && (props.initial === null || props.initial.parent_id === null);
  const [d, setD] = useState<Draft>({
    id: props.initial?.id ?? '',
    name: props.initial?.name ?? '',
    short_name: props.initial?.short_name ?? '',
    description: props.initial?.description ?? '',
    sort: props.initial?.sort ?? 0,
  });
  const action = useAction();
  const locked = props.initial?.first_published_at != null;

  async function submit(e: Event) {
    e.preventDefault();
    const body = props.initial ? d : { ...d, parent_id: props.parentId };
    const ok = await action.run(async () => {
      await api.save('categories', props.initial?.id ?? null, body);
      return true;
    });
    if (ok) await props.onDone();
  }

  return (
    <form class="grid gap-3 rounded border border-neutral-200 bg-neutral-50 p-3 sm:grid-cols-4" onSubmit={submit}>
      <Field label={t('fieldId')} hint={locked ? t('idLocked') : undefined}>
        <input class={inputCls} required pattern="[a-z0-9]+(-[a-z0-9]+)*" disabled={locked} value={d.id} onInput={(e) => setD({ ...d, id: e.currentTarget.value })} />
      </Field>
      <Field label={t('fieldName')}>
        <input class={inputCls} required value={d.name} onInput={(e) => setD({ ...d, name: e.currentTarget.value })} />
      </Field>
      {isParent && (
        <Field label={t('fieldShortName')}>
          <input class={inputCls} required value={d.short_name} onInput={(e) => setD({ ...d, short_name: e.currentTarget.value })} />
        </Field>
      )}
      {props.initial && (
        <Field label={t('fieldSort')}>
          <input class={inputCls} type="number" step={1} value={d.sort} onInput={(e) => setD({ ...d, sort: Number.parseInt(e.currentTarget.value || '0', 10) })} />
        </Field>
      )}
      {isParent && (
        <Field label={t('fieldDescription')} class="sm:col-span-4">
          <textarea class={inputCls} rows={2} required value={d.description} onInput={(e) => setD({ ...d, description: e.currentTarget.value })} />
        </Field>
      )}
      <div class="flex gap-2 sm:col-span-4">
        <button type="submit" class={btnPrimary} disabled={action.busy}>
          {action.busy ? t('saving') : t('save')}
        </button>
        <button type="button" class={btnGhost} onClick={props.onCancel}>
          {t('cancel')}
        </button>
      </div>
      <div class="sm:col-span-4">
        <ErrorBox error={action.error} />
      </div>
    </form>
  );
}

export function CategoriesPage(props: { data: Snapshot; onSaved: () => Promise<void> }) {
  const { t } = useI18n();
  const { categories, products } = props.data;
  // editing: 'new:' + 父 id（空串为新大类），或已有分类 id
  const [editing, setEditing] = useState<string | null>(null);
  const del = useAction();
  const parents = categories.filter((c) => c.parent_id === null);
  const count = (id: string) => products.filter((p) => p.category === id || p.subcategory === id).length;

  async function done() {
    setEditing(null);
    await props.onSaved();
  }

  async function remove(id: string) {
    if (!window.confirm(t('confirmDeleteItem', { target: id }))) return;
    const ok = await del.run(async () => {
      await api.remove('categories', id);
      return true;
    });
    if (ok) await props.onSaved();
  }

  const row = (c: Category) =>
    editing === c.id ? (
      <CategoryForm key={c.id} initial={c} parentId={c.parent_id} onDone={done} onCancel={() => setEditing(null)} />
    ) : (
      <div key={c.id} class="flex flex-wrap items-center gap-2 py-2">
        <span class="font-medium">{c.name}</span>
        <code class="text-xs text-neutral-500">{c.id}</code>
        <span class="text-xs text-neutral-500">{t('productCount', { count: count(c.id) })}</span>
        <span class="ml-auto flex gap-2">
          <button type="button" class={`${btnGhost} px-2 py-1 text-xs`} onClick={() => setEditing(c.id)}>
            {t('edit')}
          </button>
          <button type="button" class={`${btnDanger} px-2 py-1 text-xs`} disabled={del.busy} onClick={() => remove(c.id)}>
            {t('delete')}
          </button>
        </span>
      </div>
    );

  return (
    <section class="space-y-4">
      <div class="flex items-center gap-2">
        <h1 class="text-lg font-bold">{t('navCategories')}</h1>
        <button type="button" class={`${btnPrimary} ml-auto`} onClick={() => setEditing('new:')}>
          + {t('addParent')}
        </button>
      </div>
      <ErrorBox error={del.error} />
      {editing === 'new:' && <CategoryForm initial={null} parentId={null} onDone={done} onCancel={() => setEditing(null)} />}
      {parents.map((p) => (
        <div key={p.id} class="rounded border border-neutral-200 bg-white p-4">
          {row(p)}
          <div class="ml-4 divide-y divide-neutral-100 border-l border-neutral-200 pl-4">
            {categories.filter((c) => c.parent_id === p.id).map(row)}
            {editing === `new:${p.id}` ? (
              <CategoryForm initial={null} parentId={p.id} onDone={done} onCancel={() => setEditing(null)} />
            ) : (
              <button type="button" class={`${btnGhost} my-2 px-2 py-1 text-xs`} onClick={() => setEditing(`new:${p.id}`)}>
                + {t('addChild')}
              </button>
            )}
          </div>
        </div>
      ))}
    </section>
  );
}
