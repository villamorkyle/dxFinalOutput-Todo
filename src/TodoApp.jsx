import { ApolloProvider } from '@apollo/client';
import { useAuth0 } from '@auth0/auth0-react';
import { useEffect, useMemo, useState } from 'react';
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

  const client = useMemo(
    () => createApolloClient({ uri: hasuraUrl, getAccessTokenSilently }),
    [getAccessTokenSilently, hasuraUrl]
  );

  useEffect(() => {
    window.localStorage.setItem('taskflow-theme', theme);
    window.localStorage.setItem('taskflow-accent', accent);
  }, [theme, accent]);

  return (
    <div className="app-shell min-h-screen" data-accent={accent} data-theme={theme} style={{ colorScheme: theme }}>
      <header className="theme-header min-h-[76px] border-b">
        <div className="mx-auto flex min-h-[76px] max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="theme-text-primary flex items-center gap-3 text-lg font-extrabold tracking-tight" aria-label="Taskflow home">
            <span className="theme-accent-button theme-accent-shadow grid h-[34px] w-[34px] place-items-center rounded-xl text-lg font-extrabold" aria-hidden="true">✓</span>
            <span>Taskflow</span>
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
                  className="theme-control inline-flex min-h-[38px] items-center justify-center rounded-lg border bg-transparent px-3 text-[13px] font-semibold transition"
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
        <main className="theme-text-secondary flex min-h-[calc(100vh-76px)] flex-col items-center justify-center gap-3 px-6 py-8 text-sm" aria-live="polite">
          <span className="theme-spinner h-5 w-5 animate-spin rounded-full border-2 motion-reduce:animate-none" aria-hidden="true" />
          <p>Checking your session…</p>
        </main>
      ) : error ? (
        <main className="flex min-h-[calc(100vh-76px)] items-center justify-center px-6 py-8">
          <section className="theme-surface w-full max-w-lg rounded-3xl border p-8 shadow-2xl shadow-slate-900/5 sm:p-11" role="alert">
            <p className="theme-error-title mb-3 text-[10px] font-extrabold tracking-[0.14em]">SIGN-IN ISSUE</p>
            <h1 className="theme-text-primary text-3xl font-bold tracking-tight">We couldn’t verify your session</h1>
            <p className="theme-text-secondary mb-6 mt-4 break-words text-sm leading-6">{error.message}</p>
            <button className="theme-accent-button theme-accent-shadow inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition hover:-translate-y-0.5" onClick={() => loginWithRedirect()} type="button">
              Try signing in again
            </button>
          </section>
        </main>
      ) : !isAuthenticated ? (
        <main className="flex min-h-[calc(100vh-76px)] items-center justify-center px-6 py-8">
          <section className="theme-surface w-full max-w-lg rounded-3xl border p-8 shadow-2xl shadow-slate-900/5 sm:p-11">
            <p className="theme-text-muted mb-3 text-[10px] font-extrabold tracking-[0.14em]">A CLEARER DAY STARTS HERE</p>
            <h1 className="theme-text-primary text-4xl font-bold leading-[1.12] tracking-tight sm:text-5xl">Make room for what matters.</h1>
            <p className="theme-text-secondary mb-6 mt-4 text-sm leading-6">
              Sign in to see your personal tasks. Your list is protected by your account.
            </p>
            <button className="theme-accent-button theme-accent-shadow inline-flex min-h-12 items-center justify-center gap-3 rounded-xl px-5 text-sm font-bold transition hover:-translate-y-0.5" onClick={() => loginWithRedirect()} type="button">
              Continue with Auth0
              <span aria-hidden="true">→</span>
            </button>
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