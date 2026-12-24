import React from 'react';
import ReactDOM from 'react-dom/client';
import { Auth0Provider } from '@auth0/auth0-react';
import './index.css';
import TodoApp from './TodoApp';

const auth0Domain = process.env.REACT_APP_AUTH0_DOMAIN;
const auth0ClientId = process.env.REACT_APP_AUTH0_CLIENT_ID;
const auth0Audience = process.env.REACT_APP_AUTH0_AUDIENCE;
const hasuraUrl = process.env.REACT_APP_HASURA_GRAPHQL_URL;
const missingConfiguration = [
  ['REACT_APP_AUTH0_DOMAIN', auth0Domain],
  ['REACT_APP_AUTH0_CLIENT_ID', auth0ClientId],
  ['REACT_APP_AUTH0_AUDIENCE', auth0Audience],
  ['REACT_APP_HASURA_GRAPHQL_URL', hasuraUrl],
]
  .filter(([, value]) => !value)
  .map(([name]) => name);

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('The app root element was not found.');
}

const root = ReactDOM.createRoot(rootElement);

root.render(
  <React.StrictMode>
    {missingConfiguration.length > 0 ? (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-slate-50 to-indigo-50 px-6 py-10 text-slate-900">
        <section className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-8 shadow-2xl sm:p-11" aria-labelledby="setup-title">
          <span className="mb-7 grid h-[34px] w-[34px] place-items-center rounded-xl bg-indigo-600 text-lg font-extrabold text-white shadow-lg shadow-indigo-200" aria-hidden="true">✓</span>
          <p className="mb-3 text-[10px] font-extrabold tracking-[0.14em] text-slate-500">ONE-TIME SETUP</p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900" id="setup-title">Connect your workspace</h1>
          <p className="mb-6 mt-4 text-sm leading-6 text-slate-600">
            Add the following public configuration values to a <code>.env.local</code>{' '}
            file in the project root, then restart the development server.
          </p>
          <ul className="mb-6 grid gap-2 pl-4 text-sm text-slate-600">
            {missingConfiguration.map((name) => (
              <li key={name}><code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-indigo-700">{name}</code></li>
            ))}
          </ul>
          <p className="border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">
            Do not put an Auth0 client secret or a Hasura admin secret in this file.
            Browser environment values are visible to visitors.
          </p>
        </section>
      </main>
    ) : (
      <Auth0Provider
        domain={auth0Domain}
        clientId={auth0ClientId}
        authorizationParams={{
          redirect_uri: window.location.origin,
          audience: auth0Audience,
          scope: 'openid profile email',
        }}
      >
        <TodoApp hasuraUrl={hasuraUrl} />
      </Auth0Provider>
    )}
  </React.StrictMode>
);
