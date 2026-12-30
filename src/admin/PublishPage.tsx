// 发布：提交到 GitHub 后每 10 秒查询一次构建状态，直到成功或失败；打开页面时补查之前没查完的记录；显示发布记录和导出备份。
import { useEffect, useState } from 'preact/hooks';
import { api, type PublishRecord, type Snapshot } from './api';
import { translateError, useI18n, type MessageKey } from './i18n';
import { ErrorBox, btnGhost, btnPrimary, useAction } from './ui';

const POLL_MS = 10_000;

function formatTime(iso: string, lang: string) {
  return new Date(iso).toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-US');
}

export function PublishPage(props: { data: Snapshot; onChanged: () => Promise<void> }) {
  const { t, lang } = useI18n();
  const { publish } = props.data;
  const latest = publish.history[0];
  const [activeId, setActiveId] = useState<number | null>(
    latest && (latest.status === 'building' || latest.status === 'committing') ? latest.id : null,
  );
  const [state, setState] = useState<{ state: PublishRecord['status']; url: string | null } | null>(null);
  const [pollError, setPollError] = useState<unknown>(null);
  const [historyError, setHistoryError] = useState<unknown>(null);
  const action = useAction();

  useEffect(() => {
    if (activeId === null) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      try {
        const result = await api.publishStatus(activeId);
        if (stopped) return;
        setPollError(null);
        setState(result);
        if (result.state === 'success' || result.state === 'failure') {
          setActiveId(null);
          await props.onChanged();
          return;
        }
      } catch (e) {
        if (stopped) return;
        setPollError(e);
      }
      timer = setTimeout(tick, POLL_MS);
    };
    void tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [activeId]);

  // 发布后关掉页面或接着发布，较早的记录会停在“构建中”；最新一条由上面的轮询处理
  useEffect(() => {
    const unfinished = publish.history.slice(1).filter((h) => h.status === 'building');
    if (unfinished.length === 0) return;
    void (async () => {
      try {
        for (const h of unfinished) await api.publishStatus(h.id);
        await props.onChanged();
      } catch (e) {
        setHistoryError(e);
      }
    })();
  }, []);

  async function onPublish() {
    const result = await action.run(() => api.publish());
    if (!result) return;
    setState({ state: 'building', url: null });
    setActiveId(result.publishId);
    await props.onChanged();
  }

  const busy = action.busy || activeId !== null;

  return (
    <section class="space-y-6">
      <div class="space-y-3 rounded border border-neutral-200 bg-white p-4">
        <h1 class="text-lg font-bold">{t('publishTitle')}</h1>
        <p class="text-sm text-neutral-600">{t('publishHint')}</p>
        <p class="text-sm">
          <span class={publish.hasChanges ? 'font-semibold text-amber-700' : 'text-emerald-700'}>
            {publish.hasChanges ? t('unpublishedChanges') : t('allPublished')}
          </span>
          {publish.lastPublishedAt && (
            <span class="ml-3 text-neutral-500">{t('lastPublished', { time: formatTime(publish.lastPublishedAt, lang) })}</span>
          )}
        </p>
        <button type="button" class={btnPrimary} disabled={busy} onClick={onPublish}>
          {action.busy ? t('publishing') : t('publishNow')}
        </button>
        <ErrorBox error={action.error} />
        {state && (
          <p
            role="status"
            class={`text-sm ${state.state === 'success' ? 'text-emerald-700' : state.state === 'failure' ? 'text-red-700' : 'text-neutral-700'}`}
          >
            {state.state === 'building' || state.state === 'committing' ? t('publishStarted') : t(`build_${state.state}` as MessageKey)}
            {state.url && (
              <a class="ml-2 underline" href={state.url} target="_blank" rel="noopener noreferrer">
                {t('viewLog')}
              </a>
            )}
          </p>
        )}
        <ErrorBox error={pollError} />
      </div>

      <div class="space-y-3 rounded border border-neutral-200 bg-white p-4">
        <div class="flex items-center gap-2">
          <h2 class="font-semibold">{t('publishHistory')}</h2>
          <a class={`${btnGhost} ml-auto`} href="/api/admin/export" download>
            {t('exportAll')}
          </a>
        </div>
        <ErrorBox error={historyError} />
        {publish.history.length === 0 ? (
          <p class="text-sm text-neutral-500">{t('none')}</p>
        ) : (
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="text-xs text-neutral-500">
                <tr>
                  <th class="py-2 pr-4">{t('historyTime')}</th>
                  <th class="py-2 pr-4">{t('historyStatus')}</th>
                  <th class="py-2">{t('historySummary')}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-neutral-100">
                {publish.history.map((h) => {
                  const summary = h.summary ? (JSON.parse(h.summary) as { products: number; addedImages: number; removedImages: number }) : null;
                  return (
                    <tr key={h.id}>
                      <td class="whitespace-nowrap py-2 pr-4">{formatTime(h.created_at, lang)}</td>
                      <td class="whitespace-nowrap py-2 pr-4">{t(`build_${h.status}` as MessageKey)}</td>
                      <td class="py-2 text-neutral-600">
                        {summary &&
                          t('historySummaryText', { products: summary.products, added: summary.addedImages, removed: summary.removedImages })}
                        {h.error && <span class="text-red-700">{h.error === 'build_status_timeout' ? translateError(t, h.error) : h.error}</span>}
                        {h.commit_sha && <code class="ml-2 text-xs text-neutral-400">{h.commit_sha.slice(0, 7)}</code>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
