// 后台通用小组件与写操作状态管理。
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { AdminApiError } from './api';
import { translateError, useI18n, type MessageKey } from './i18n';

const inputBase =
  'rounded border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-[var(--color-accent)] focus:outline-none disabled:bg-neutral-100 disabled:text-neutral-500';
export const inputCls = `w-full ${inputBase}`;
/** 筛选栏等行内控件：宽度随内容 */
export const inputInline = inputBase;
export const btnCls =
  'inline-flex items-center justify-center gap-1 rounded px-3 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50';
export const btnPrimary = `${btnCls} bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)]`;
export const btnGhost = `${btnCls} border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50`;
export const btnDanger = `${btnCls} border border-red-300 bg-white text-red-700 hover:bg-red-50`;

export function Field(props: { label: string; hint?: string; children: ComponentChildren; class?: string }) {
  return (
    <label class={`block ${props.class ?? ''}`}>
      <span class="mb-1 block text-xs font-semibold text-neutral-600">{props.label}</span>
      {props.children}
      {props.hint && <span class="mt-1 block text-xs text-neutral-500">{props.hint}</span>}
    </label>
  );
}

export function ErrorBox(props: { error: unknown }) {
  const { t } = useI18n();
  if (!props.error) return null;
  const e = props.error;
  const message =
    e instanceof AdminApiError ? translateError(t, e.code, e.detail) : translateError(t, 'unknown', e instanceof Error ? e.message : String(e));
  return (
    <div role="alert" class="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
      {message}
      {e instanceof AdminApiError && e.issues.length > 0 && (
        <ul class="mt-2 list-disc pl-5">
          {e.issues.map((i) => (
            <li key={`${i.code}-${i.target}-${i.detail}`}>
              {i.target && <code class="mr-1">{i.target}</code>}
              {translateError(t, i.code, i.detail, i.target)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function StatusBadge(props: { status: 'draft' | 'published' | 'unpublished' }) {
  const { t } = useI18n();
  const color = {
    draft: 'bg-neutral-200 text-neutral-700',
    published: 'bg-emerald-100 text-emerald-800',
    unpublished: 'bg-amber-100 text-amber-800',
  }[props.status];
  return <span class={`rounded px-2 py-0.5 text-xs font-semibold ${color}`}>{t(`status_${props.status}` as MessageKey)}</span>;
}

/** 写操作：提交中禁用按钮，出错时保存错误供展示 */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  async function run<T>(fn: () => Promise<T>): Promise<T | undefined> {
    if (busy) return undefined;
    setBusy(true);
    setError(null);
    try {
      return await fn();
    } catch (e) {
      setError(e);
      return undefined;
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, run };
}
