// 后台外壳：登录信息、导航（hash 路由）、语言切换，以及整份目录数据的加载与刷新。
import { useEffect, useMemo, useState } from 'preact/hooks';
import { AdminApiError, api, type Snapshot } from './api';
import { I18nContext, initialLang, makeTranslate, saveLang, type Lang, type MessageKey } from './i18n';
import { ErrorBox, btnGhost } from './ui';
import { ProductList } from './ProductList';
import { ProductEditor } from './ProductEditor';
import { CategoriesPage } from './CategoriesPage';
import { AttributesPage } from './AttributesPage';
import { CollectionsPage } from './CollectionsPage';
import { PublishPage } from './PublishPage';
import { LoginForm } from './LoginForm';

function useHashRoute() {
  const read = () => window.location.hash.replace(/^#\/?/, '') || 'products';
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => setRoute(read());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export function navigate(path: string) {
  window.location.hash = `#/${path}`;
}

const NAV: { path: string; label: MessageKey }[] = [
  { path: 'products', label: 'navProducts' },
  { path: 'categories', label: 'navCategories' },
  { path: 'attributes', label: 'navAttributes' },
  { path: 'collections', label: 'navCollections' },
  { path: 'publish', label: 'navPublish' },
];

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const t = useMemo(() => makeTranslate(lang), [lang]);
  const route = useHashRoute();
  const [login, setLogin] = useState<string | null>(null);
  const [data, setData] = useState<Snapshot | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);

  async function reload() {
    setLoading(true);
    setLoadError(null);
    try {
      const [session, snapshot] = await Promise.all([api.session(), api.catalog()]);
      setLogin(session.login);
      setData(snapshot);
    } catch (e) {
      setLoadError(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = t('appTitle');
  }, [lang, t]);

  async function signOut() {
    try {
      await api.logout();
    } finally {
      window.location.href = '/admin/';
    }
  }

  const needsLogin = loadError instanceof AdminApiError && loadError.code === 'not_authenticated';

  function toggleLang() {
    const next = lang === 'zh' ? 'en' : 'zh';
    saveLang(next);
    setLang(next);
  }

  const [section, param] = route.split('/');
  const decoded = param ? decodeURIComponent(param) : undefined;

  let page = null;
  if (data) {
    if (section === 'products' && decoded) page = <ProductEditor key={decoded} data={data} slug={decoded === 'new' ? null : decoded} onSaved={reload} />;
    else if (section === 'categories') page = <CategoriesPage data={data} onSaved={reload} />;
    else if (section === 'attributes') page = <AttributesPage data={data} onSaved={reload} />;
    else if (section === 'collections') page = <CollectionsPage data={data} onSaved={reload} />;
    else if (section === 'publish') page = <PublishPage data={data} onChanged={reload} />;
    else page = <ProductList data={data} />;
  }

  return (
    <I18nContext.Provider value={{ lang, t }}>
      <div class="min-h-screen bg-neutral-100 text-neutral-900">
        <header class="sticky top-0 z-20 border-b border-neutral-200 bg-white">
          <div class="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
            <a href="#/products" class="text-base font-bold">
              Handsome Fashion · {t('appTitle')}
            </a>
            <nav class="order-3 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
              {NAV.map((n) => (
                <a
                  key={n.path}
                  href={`#/${n.path}`}
                  class={`whitespace-nowrap rounded px-3 py-1.5 text-sm ${
                    section === n.path ? 'bg-neutral-900 text-white' : 'text-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  {t(n.label)}
                  {n.path === 'publish' && data?.publish.hasChanges && (
                    <span class="ml-1 inline-block h-2 w-2 rounded-full bg-amber-500" title={t('unpublishedChanges')} />
                  )}
                </a>
              ))}
            </nav>
            <div class="ml-auto flex items-center gap-3 text-xs text-neutral-500">
              {login && (
                <>
                  <span class="hidden md:inline">
                    {t('signedInAs')}：{login}
                  </span>
                  <button type="button" class={btnGhost} onClick={signOut}>
                    {t('signOut')}
                  </button>
                </>
              )}
              <button type="button" class={btnGhost} onClick={toggleLang}>
                {t('langSwitch')}
              </button>
            </div>
          </div>
        </header>
        <main class="mx-auto max-w-6xl px-4 py-6">
          {loading && !data && <p class="text-sm text-neutral-500">{t('loading')}</p>}
          {needsLogin && <LoginForm onSignedIn={reload} />}
          {loadError && !needsLogin && (
            <div class="space-y-3">
              <p class="font-semibold">{t('loadFailed')}</p>
              <ErrorBox error={loadError} />
              <button type="button" class={btnGhost} onClick={reload}>
                {t('retry')}
              </button>
            </div>
          )}
          {page}
        </main>
      </div>
    </I18nContext.Provider>
  );
}
