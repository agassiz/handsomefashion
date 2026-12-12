// 管理员登录表单：用户名 + 密码，成功后由服务端写入会话 Cookie。
import { useState } from 'preact/hooks';
import { api } from './api';
import { useI18n } from './i18n';
import { ErrorBox, Field, btnPrimary, inputCls, useAction } from './ui';

export function LoginForm(props: { onSignedIn: () => void }) {
  const { t } = useI18n();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const action = useAction();

  async function submit(e: Event) {
    e.preventDefault();
    const ok = await action.run(() => api.login(username, password));
    if (ok) props.onSignedIn();
  }

  return (
    <form onSubmit={submit} class="mx-auto max-w-sm space-y-4 rounded border border-neutral-200 bg-white p-6">
      <ErrorBox error={action.error} />
      <Field label={t('username')}>
        <input class={inputCls} autoComplete="username" required value={username} onInput={(e) => setUsername(e.currentTarget.value)} />
      </Field>
      <Field label={t('password')}>
        <input
          class={inputCls}
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onInput={(e) => setPassword(e.currentTarget.value)}
        />
      </Field>
      <button type="submit" class={`${btnPrimary} w-full`} disabled={action.busy}>
        {t('signIn')}
      </button>
    </form>
  );
}
