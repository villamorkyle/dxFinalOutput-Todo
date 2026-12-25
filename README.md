# Taskflow

A private task list built with React, Tailwind CSS, Auth0, and Hasura GraphQL.

Use the **Appearance** control in the header to switch light/dark mode or choose an indigo, blue, emerald, rose, or amber accent. Preferences are saved in this browser.

## Run locally

1. Install dependencies from the lockfile with `npm ci`.
2. Copy `.env.example` to `.env.local` and fill in the public Auth0 and Hasura values.
3. In Auth0, allow `http://localhost:3000` as a callback URL, logout URL, and web origin.
4. Configure the Auth0 API and Hasura permissions described below.
5. Start the development server with `npm run dev` (or `npm start`).

Create a production build with `npm run build`; run tests with `npm test -- --watchAll=false`.

The `.env.local` file is ignored by Git. Values prefixed with `REACT_APP_` are included in browser code and are public. Never put an Auth0 client secret or a Hasura admin secret in a React environment variable.

### Auth0 signup and session errors

The sign-in page has a separate **Create account** action. If Auth0 displays “session not found” during signup, use the app's sign-in page to start again rather than refreshing or revisiting the Auth0 page, and avoid starting multiple sign-in attempts. If the app was opened inside a social app's embedded browser, open it in the device's regular browser and retry.

Also verify in the Auth0 Dashboard that the database connection allows signups, and that the Single Page Application's Allowed Callback URLs, Allowed Logout URLs, and Allowed Web Origins include the exact origin where this app is hosted. `http://localhost:3000` only covers local development.

## Auth0 and Hasura setup

The app sends an Auth0 access token to Hasura. It intentionally does not use a Hasura admin secret in the browser.

1. Create an Auth0 Single Page Application and an Auth0 API. Set the API identifier as `REACT_APP_AUTH0_AUDIENCE`. This is the Auth0 API identifier, not the Hasura GraphQL URL or the Auth0 Management API audience ending in `/api/v2/`.
2. In the Auth0 Dashboard, add a post-login Action that issues the Hasura role and user-id claims in the access token. The code below is documentation only; paste it into the Auth0 Action editor, then deploy the Action and add it to your Auth0 **Login** flow:

   ```js
   exports.onExecutePostLogin = async (event, api) => {
     api.accessToken.setCustomClaim('https://hasura.io/jwt/claims', {
       'x-hasura-default-role': 'user',
       'x-hasura-allowed-roles': ['user'],
       'x-hasura-user-id': event.user.user_id,
     });
   };
   ```

   After changing the Action or its Login flow, sign out and sign in again to get a new access token.

3. Keep `HASURA_GRAPHQL_ADMIN_SECRET` set as a secret in the Hasura server/project configuration. Hasura requires it when JWT authentication is enabled; it is for trusted administration only and must never be put in this React app.
4. Configure Hasura JWT verification on the **Hasura server**, not in this React app. Set `HASURA_GRAPHQL_JWT_SECRET` in Hasura Cloud's project configuration (or the server environment) to JSON like this, replacing the placeholders:

   ```json
   {
     "type": "RS256",
     "jwk_url": "https://YOUR_AUTH0_DOMAIN/.well-known/jwks.json",
     "issuer": "https://YOUR_AUTH0_DOMAIN/",
     "audience": "YOUR_AUTH0_API_IDENTIFIER",
     "claims_namespace": "https://hasura.io/jwt/claims"
   }
   ```

   The issuer must match the Auth0 token's `iss`, and the audience must match its `aud`. Save the setting and allow Hasura to restart/reload its configuration.
5. Add the task owner, completion, due-date, priority, and category columns to `public.tasks`, then track the table in Hasura:

   ```sql
   ALTER TABLE public.tasks
     ADD COLUMN IF NOT EXISTS user_id text,
     ADD COLUMN IF NOT EXISTS is_completed boolean NOT NULL DEFAULT false,
     ADD COLUMN IF NOT EXISTS due_date date,
     ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'medium',
     ADD COLUMN IF NOT EXISTS category text;
   ```

6. Create Hasura permissions for the `user` role:
   - **Select:** row filter `user_id` equals the session variable `X-Hasura-User-Id`; expose `id`, `task`, `is_completed`, `due_date`, `priority`, and `category`.
   - **Insert:** set the `user_id` column preset to `X-Hasura-User-Id`; allow client input for `task`, `due_date`, `priority`, and `category`.
   - **Update:** filter rows by `user_id` equals `X-Hasura-User-Id`; if using a post-update check, check that same `user_id` condition; allow updates to `task`, `is_completed`, `due_date`, `priority`, and `category`; do not configure column presets.

   The app moves tasks between active and completed lists by updating `is_completed`; it does not permanently delete tasks. If you have already added any of these columns, the `IF NOT EXISTS` clauses leave them unchanged.
   Do not add a preset for `task` or other task fields: an Insert or Update preset can replace submitted values with the user's ID. The only Insert preset should be `user_id`; Update should have no presets.
   Remove any existing Delete permission if users should not be able to permanently delete their own tasks through GraphQL.

   Do not grant the `user` role admin access. Before enabling the row filter, assign existing tasks to their owner if you need to keep them visible; leave rows unassigned if ownership is unknown.

   If Hasura reports `field 'tasks' not found in type: 'query_root'`, confirm `public.tasks` is tracked and the JWT's default role (`user`) has a Select permission. Hasura omits fields from a role's GraphQL schema when that role has no permission for them.
   If Hasura reports `'update_tasks' has no argument named '_set'`, confirm the `user` role has an Update permission with the fields above allowed, then reload the table schema/metadata.

The app supports quick task entry with optional details, inline editing, due dates, priorities, free-form categories, search, compact overdue/today and category/priority filters, sorting, and undoing the latest completion for five seconds. Each active task can open its own local AI coach in a right-side dialog; completed tasks are kept in a collapsed section. The interface supports mobile layouts, keyboard navigation, visible focus, screen-reader labels, and reduced-motion preferences. Filters and sorting apply in the browser to the current user's tasks.

## Local AI task coach

The AI task coach uses Ollama running on your own device. It lists installed Ollama models and can create a task workflow and suggested solution. The app sends only the selected task's details and optional context to `http://localhost:11434`; it does not send them to a hosted AI provider.

Start Ollama before opening the app. If the browser cannot connect, check that Ollama is running and allows requests from `http://localhost:3000`. To use a different local Ollama address, set `REACT_APP_OLLAMA_URL` in `.env.local` and restart the app. This setting is a public address, not a secret.

This local setup is intended for development on the same device as Ollama. A deployed Vercel app will need a server-side AI endpoint and a provider key stored in Vercel environment variables; do not put provider keys in `REACT_APP_` variables or browser code.

If a Hasura admin secret was previously placed in client code, rotate it in Hasura. Removing it from the current source does not invalidate copies in old builds or Git history.

## Project layout

- `src/components/` — task form, list, and dashboard
- `src/graphql/` — Hasura queries and mutations
- `src/lib/` — Apollo client and Auth0 token integration
- `examples/` — original standalone examples, not imported by the app
- `tailwind.config.js` and `craco.config.js` — Tailwind and Create React App integration
