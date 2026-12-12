// 属性词表：键名创建后不可改；取值每行一个，被产品使用的取值不能删。
import { useState } from 'preact/hooks';
import { api, type Attribute, type Snapshot } from './api';
import { useI18n } from './i18n';
import { ErrorBox, Field, btnDanger, btnGhost, btnPrimary, inputCls, useAction } from './ui';

function AttributeForm(props: { initial: Attribute | null; onDone: () => Promise<void>; onCancel: () => void }) {
  const { t } = useI18n();
  const [d, setD] = useState({
    key: props.initial?.key ?? '',
    label: props.initial?.label ?? '',
    is_filter: props.initial ? props.initial.is_filter === 1 : true,
    sort: props.initial?.sort ?? 0,
    valuesText: props.initial?.values.join('\n') ?? '',
  });
  const action = useAction();

  async function submit(e: Event) {
    e.preventDefault();
    const values = d.valuesText
      .split('\n')
      .map((v) => v.trim())
      .filter(Boolean);
    const body = { key: d.key, label: d.label, is_filter: d.is_filter, sort: d.sort, values };
    const ok = await action.run(async () => {
      await api.save('attributes', props.initial?.key ?? null, body);
      return true;
    });
    if (ok) await props.onDone();
  }

  return (
    <form class="grid gap-3 rounded border border-neutral-200 bg-neutral-50 p-3 sm:grid-cols-3" onSubmit={submit}>
      <Field label={t('fieldKey')}>
        <input class={inputCls} required pattern="[a-z][a-zA-Z0-9]*" disabled={props.initial !== null} value={d.key} onInput={(e) => setD({ ...d, key: e.currentTarget.value })} />
      </Field>
      <Field label={t('fieldLabel')}>
        <input class={inputCls} required value={d.label} onInput={(e) => setD({ ...d, label: e.currentTarget.value })} />
      </Field>
      {props.initial && (
        <Field label={t('fieldSort')}>
          <input class={inputCls} type="number" step={1} value={d.sort} onInput={(e) => setD({ ...d, sort: Number.parseInt(e.currentTarget.value || '0', 10) })} />
        </Field>
      )}
      <label class="flex items-center gap-2 text-sm sm:col-span-3">
        <input type="checkbox" checked={d.is_filter} onChange={(e) => setD({ ...d, is_filter: e.currentTarget.checked })} />
        {t('fieldIsFilter')}
      </label>
      <Field label={t('fieldValues')} class="sm:col-span-3">
        <textarea class={inputCls} rows={8} value={d.valuesText} onInput={(e) => setD({ ...d, valuesText: e.currentTarget.value })} />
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

export function AttributesPage(props: { data: Snapshot; onSaved: () => Promise<void> }) {
  const { t } = useI18n();
  const [editing, setEditing] = useState<string | null>(null);
  const del = useAction();

  async function done() {
    setEditing(null);
    await props.onSaved();
  }

  async function remove(key: string) {
    if (!window.confirm(t('confirmDeleteItem', { target: key }))) return;
    const ok = await del.run(async () => {
      await api.remove('attributes', key);
      return true;
    });
    if (ok) await props.onSaved();
  }

  return (
    <section class="space-y-4">
      <div class="flex items-center gap-2">
        <h1 class="text-lg font-bold">{t('navAttributes')}</h1>
        <button type="button" class={`${btnPrimary} ml-auto`} onClick={() => setEditing('')}>
          + {t('addAttribute')}
        </button>
      </div>
      <ErrorBox error={del.error} />
      {editing === '' && <AttributeForm initial={null} onDone={done} onCancel={() => setEditing(null)} />}
      {props.data.attributes.map((a) =>
        editing === a.key ? (
          <AttributeForm key={a.key} initial={a} onDone={done} onCancel={() => setEditing(null)} />
        ) : (
          <div key={a.key} class="rounded border border-neutral-200 bg-white p-4">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-medium">{a.label}</span>
              <code class="text-xs text-neutral-500">{a.key}</code>
              {a.is_filter === 1 && <span class="rounded bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600">{t('fieldIsFilter')}</span>}
              <span class="ml-auto flex gap-2">
                <button type="button" class={`${btnGhost} px-2 py-1 text-xs`} onClick={() => setEditing(a.key)}>
                  {t('edit')}
                </button>
                <button type="button" class={`${btnDanger} px-2 py-1 text-xs`} disabled={del.busy} onClick={() => remove(a.key)}>
                  {t('delete')}
                </button>
              </span>
            </div>
            <p class="mt-2 flex flex-wrap gap-1">
              {a.values.map((v) => (
                <span key={v} class="rounded border border-neutral-200 px-2 py-0.5 text-xs">
                  {v}
                </span>
              ))}
            </p>
          </div>
        ),
      )}
    </section>
  );
}
