// 合集：已发布的 id 锁定；仍有产品属于该合集时不能删。
import { useState } from 'preact/hooks';
import { api, type Collection, type Snapshot } from './api';
import { useI18n } from './i18n';
import { ErrorBox, Field, btnDanger, btnGhost, btnPrimary, inputCls, useAction } from './ui';

function CollectionForm(props: { initial: Collection | null; onDone: () => Promise<void>; onCancel: () => void }) {
  const { t } = useI18n();
  const [d, setD] = useState({
    id: props.initial?.id ?? '',
    name: props.initial?.name ?? '',
    description: props.initial?.description ?? '',
    sort: props.initial?.sort ?? 0,
  });
  const action = useAction();
  const locked = props.initial?.first_published_at != null;

  async function submit(e: Event) {
    e.preventDefault();
    const ok = await action.run(async () => {
      await api.save('collections', props.initial?.id ?? null, d);
      return true;
    });
    if (ok) await props.onDone();
  }

  return (
    <form class="grid gap-3 rounded border border-neutral-200 bg-neutral-50 p-3 sm:grid-cols-3" onSubmit={submit}>
      <Field label={t('fieldId')} hint={locked ? t('idLocked') : undefined}>
        <input class={inputCls} required pattern="[a-z0-9]+(-[a-z0-9]+)*" disabled={locked} value={d.id} onInput={(e) => setD({ ...d, id: e.currentTarget.value })} />
      </Field>
      <Field label={t('fieldName')}>
        <input class={inputCls} required value={d.name} onInput={(e) => setD({ ...d, name: e.currentTarget.value })} />
      </Field>
      {props.initial && (
        <Field label={t('fieldSort')}>
          <input class={inputCls} type="number" step={1} value={d.sort} onInput={(e) => setD({ ...d, sort: Number.parseInt(e.currentTarget.value || '0', 10) })} />
        </Field>
      )}
      <Field label={t('fieldDescription')} class="sm:col-span-3">
        <textarea class={inputCls} rows={2} required value={d.description} onInput={(e) => setD({ ...d, description: e.currentTarget.value })} />
      </Field>
      <div class="flex gap-2 sm:col-span-3">
        <button type="submit" class={btnPrimary} disabled={action.busy}>
          {action.busy ? t('saving') : t('save')}
        </button>
        <button type="button" class={btnGhost} onClick={props.onCancel}>
          {t('cancel')}
        </button>
      </div>
      <div class="sm:col-span-3">
        <ErrorBox error={action.error} />
      </div>
    </form>
  );
}

export function CollectionsPage(props: { data: Snapshot; onSaved: () => Promise<void> }) {
  const { t } = useI18n();
  const [editing, setEditing] = useState<string | null>(null);
  const del = useAction();

  async function done() {
    setEditing(null);
    await props.onSaved();
  }

  async function remove(id: string) {
    if (!window.confirm(t('confirmDeleteItem', { target: id }))) return;
    const ok = await del.run(async () => {
      await api.remove('collections', id);
      return true;
    });
    if (ok) await props.onSaved();
  }

  return (
    <section class="space-y-4">
      <div class="flex items-center gap-2">
        <h1 class="text-lg font-bold">{t('navCollections')}</h1>
        <button type="button" class={`${btnPrimary} ml-auto`} onClick={() => setEditing('')}>
          + {t('addCollection')}
        </button>
      </div>
      <ErrorBox error={del.error} />
      {editing === '' && <CollectionForm initial={null} onDone={done} onCancel={() => setEditing(null)} />}
      <div class="divide-y divide-neutral-100 rounded border border-neutral-200 bg-white px-4">
        {props.data.collections.map((c) =>
          editing === c.id ? (
            <div key={c.id} class="py-3">
              <CollectionForm initial={c} onDone={done} onCancel={() => setEditing(null)} />
            </div>
          ) : (
            <div key={c.id} class="flex flex-wrap items-center gap-2 py-3">
              <span class="font-medium">{c.name}</span>
              <code class="text-xs text-neutral-500">{c.id}</code>
              <span class="text-xs text-neutral-500">
                {t('productCount', { count: props.data.products.filter((p) => p.collection === c.id).length })}
              </span>
              <span class="ml-auto flex gap-2">
                <button type="button" class={`${btnGhost} px-2 py-1 text-xs`} onClick={() => setEditing(c.id)}>
                  {t('edit')}
                </button>
                <button type="button" class={`${btnDanger} px-2 py-1 text-xs`} disabled={del.busy} onClick={() => remove(c.id)}>
                  {t('delete')}
                </button>
              </span>
            </div>
          ),
        )}
      </div>
    </section>
  );
}
