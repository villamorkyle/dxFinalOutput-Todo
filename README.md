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
5. Add the task owner and completion columns to `public.tasks`, then track the table in Hasura:

   ```sql
   ALTER TABLE public.tasks
     ADD COLUMN IF NOT EXISTS user_id text,
     ADD COLUMN IF NOT EXISTS is_completed boolean NOT NULL DEFAULT false;
   ```

6. Create Hasura permissions for the `user` role:
   - **Select:** row filter `user_id` equals the session variable `X-Hasura-User-Id`; expose `id`, `task`, and `is_completed`.
   - **Insert:** set the `user_id` column preset to `X-Hasura-User-Id`; allow the client to provide only `task`.
   - **Update:** filter rows by `user_id` equals `X-Hasura-User-Id`; if using a post-update check, check that same `user_id` condition; allow updates to only `is_completed`; do not configure column presets.

   The app moves tasks between active and completed lists by updating `is_completed`; it does not permanently delete tasks. If you already have a `user_id` column, add only the `is_completed` column.
   Do not add a preset for `task`: an Insert or Update preset can replace the task text with the user's ID. The only Insert preset should be `user_id`; Update should have no presets.
   Remove any existing Delete permission if users should not be able to permanently delete their own tasks through GraphQL.

   Do not grant the `user` role admin access. Before enabling the row filter, assign existing tasks to their owner if you need to keep them visible; leave rows unassigned if ownership is unknown.

   If Hasura reports `field 'tasks' not found in type: 'query_root'`, confirm `public.tasks` is tracked and the JWT's default role (`user`) has a Select permission. Hasura omits fields from a role's GraphQL schema when that role has no permission for them.
   If Hasura reports `'update_tasks' has no argument named '_set'`, confirm the `user` role has an Update permission with `is_completed` allowed, then reload the table schema/metadata.

If a Hasura admin secret was previously placed in client code, rotate it in Hasura. Removing it from the current source does not invalidate copies in old builds or Git history.

## Project layout

- `src/components/` — task form, list, and dashboard
- `src/graphql/` — Hasura queries and mutations
- `src/lib/` — Apollo client and Auth0 token integration
- `examples/` — original standalone examples, not imported by the app
- `tailwind.config.js` and `craco.config.js` — Tailwind and Create React App integration
