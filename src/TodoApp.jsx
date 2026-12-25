import { ApolloProvider } from '@apollo/client';
import { useAuth0 } from '@auth0/auth0-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import AppearanceControls, { ACCENT_PALETTES } from './components/AppearanceControls';
import TaskDashboard from './components/TaskDashboard';
import createApolloClient from './lib/createApolloClient';

const TodoApp = ({ hasuraUrl }) => {
  const {
    error,
    getAccessTokenSilently,
    isAuthenticated,
    isLoading,
    loginWithRedirect,
    logout,
    user,
  } = useAuth0();
  const [theme, setTheme] = useState(() => (
    window.localStorage.getItem('taskflow-theme') === 'dark' ? 'dark' : 'light'
  ));
  const [accent, setAccent] = useState(() => {
    const savedAccent = window.localStorage.getItem('taskflow-accent');
    return ACCENT_PALETTES.some(({ id }) => id === savedAccent) ? savedAccent : 'indigo';
  });
  const [loginStarting, setLoginStarting] = useState(false);
  const [loginStartError, setLoginStartError] = useState('');
  const loginStarted = useRef(false);

  const client = useMemo(
    () => createApolloClient({ uri: hasuraUrl, getAccessTokenSilently }),
    [getAccessTokenSilently, hasuraUrl]
  );

  const startLogin = async (authorizationParams = {}) => {
    if (loginStarted.current) return;

    loginStarted.current = true;
    setLoginStarting(true);
    setLoginStartError('');
    try {
      await loginWithRedirect({ authorizationParams });
    } catch (loginError) {
      loginStarted.current = false;
      setLoginStarting(false);
      setLoginStartError(
        loginError instanceof Error ? loginError.message : 'Please try again.'
      );
    }
  };

  useEffect(() => {
    window.localStorage.setItem('taskflow-theme', theme);
    window.localStorage.setItem('taskflow-accent', accent);
  }, [theme, accent]);

  return (
    <div className="app-shell min-h-screen" data-accent={accent} data-theme={theme} style={{ colorScheme: theme }}>
      <a
        className="theme-surface theme-accent-text sr-only fixed left-4 top-4 z-[60] rounded-xl border px-4 py-3 text-sm font-bold focus:not-sr-only"
        href="#main-content"
      >
        Skip to main content
      </a>
      <header className="theme-header sticky top-0 z-40 min-h-[72px] border-b backdrop-blur-xl">
        <div className="mx-auto flex min-h-[76px] max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="theme-accent-button theme-accent-shadow grid h-10 w-10 place-items-center rounded-2xl text-lg font-extrabold" aria-hidden="true">✓</span>
            <div className="leading-tight">
              <span className="theme-text-primary block text-base font-extrabold tracking-tight sm:text-lg">Taskflow</span>
              <span className="theme-text-muted hidden text-[10px] font-medium tracking-wide sm:block">A little more focus, every day</span>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <AppearanceControls
              accent={accent}
              onAccentChange={setAccent}
              onThemeChange={setTheme}
              theme={theme}
            />
            {isAuthenticated && (
              <div className="flex items-center gap-2 sm:gap-4">
                <span className="theme-text-muted hidden max-w-[240px] truncate text-[13px] sm:inline">
                  {user?.name || user?.email || 'My account'}
                </span>
                <button
                  className="theme-control inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border bg-transparent px-3.5 text-[13px] font-semibold transition hover:-translate-y-0.5"
                  onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}
                  type="button"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {isLoading ? (
        <main id="main-content" tabIndex={-1} className="theme-text-secondary flex min-h-[calc(100vh-76px)] flex-col items-center justify-center gap-3 px-6 py-8 text-sm" aria-live="polite">
          <span className="theme-spinner h-5 w-5 animate-spin rounded-full border-2 motion-reduce:animate-none" aria-hidden="true" />
          <p>Checking your session…</p>
        </main>
      ) : error ? (
        <main id="main-content" tabIndex={-1} className="flex min-h-[calc(100vh-76px)] items-center justify-center px-6 py-8">
          <section className="theme-surface w-full max-w-lg rounded-[2rem] border p-8 shadow-2xl shadow-slate-900/10 sm:p-11" role="alert">
            <p className="theme-error-title mb-3 text-[10px] font-extrabold tracking-[0.14em]">SIGN-IN ISSUE</p>
            <h1 className="theme-text-primary text-3xl font-bold tracking-tight">We couldn’t verify your session</h1>
            <p className="theme-text-secondary mb-6 mt-4 break-words text-sm leading-6">{error.message}</p>
            {loginStartError && <p className="theme-error-text mb-4 text-sm" role="alert">{loginStartError}</p>}
            <button className="theme-accent-button theme-accent-shadow inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60" disabled={loginStarting} onClick={() => startLogin()} type="button">
              {loginStarting ? 'Opening sign-in…' : 'Try signing in again'}
            </button>
          </section>
        </main>
      ) : !isAuthenticated ? (
        <main id="main-content" tabIndex={-1} className="flex min-h-[calc(100vh-76px)] items-center justify-center px-6 py-8">
          <section className="theme-surface w-full max-w-xl rounded-[2rem] border p-8 shadow-2xl shadow-slate-900/10 sm:p-12">
            <span className="theme-accent-soft theme-accent-text mb-6 grid h-12 w-12 place-items-center rounded-2xl text-xl font-bold" aria-hidden="true">✦</span>
            <p className="theme-text-muted mb-3 text-[10px] font-extrabold tracking-[0.18em]">A CLEARER DAY STARTS HERE</p>
            <h1 className="theme-text-primary text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl">Make room for what matters.</h1>
            <p className="theme-text-secondary mb-7 mt-5 max-w-md text-sm leading-6 sm:text-base">
              Sign in or create an account to see your personal tasks. Your list is protected by your account.
            </p>
            {loginStartError && <p className="theme-error-text mb-4 text-sm" role="alert">{loginStartError}</p>}
            <div className="flex flex-wrap gap-3">
              <button className="theme-accent-button theme-accent-shadow inline-flex min-h-12 items-center justify-center gap-3 rounded-xl px-5 text-sm font-bold transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60" disabled={loginStarting} onClick={() => startLogin()} type="button">
                {loginStarting ? 'Opening sign-in…' : 'Sign in'}
              </button>
              <button className="theme-control inline-flex min-h-12 items-center justify-center rounded-xl border bg-transparent px-5 text-sm font-bold transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60" disabled={loginStarting} onClick={() => startLogin({ screen_hint: 'signup' })} type="button">
                Create account
              </button>
            </div>
          </section>
        </main>
      ) : (
        <ApolloProvider client={client}>
          <TaskDashboard />
        </ApolloProvider>
      )}
    </div>
  );
};

export default TodoApp;