# Job Portal - admin

Nuxt 4 + Nuxt UI 4 admin console (Vue 3, Pinia, Zod) for the job portal. It is a client-rendered SPA on its own origin and talks to the Laravel API in the sibling repository `../backend`, using only the `/auth/*` and `/admin/*` endpoints. The public site and the candidate/employer portals live in `../web`.

Only accounts with the `admin` role can sign in: any other account is signed out again (its token revoked) with a message pointing to the main site. When `PORTAL_ADMIN_REQUIRE_2FA` is on in the API, every page except Account security is blocked until two-factor authentication is enabled.

## Requirements

- Node.js 22 and npm
- The API running on `http://localhost:8000` (see `../backend/README.md`), with this app's origin allowed by CORS: the backend's `ADMIN_URL` (default `http://localhost:3002`)

## Install and run

```bash
npm install
npm run dev        # http://localhost:3002
```

### Environment

| Variable | Default | Purpose |
|----------|---------|---------|
| `NUXT_PUBLIC_API_BASE` | `http://localhost:8000/api/v1` | Base URL of the API, including `/api/v1`. |
| `NUXT_PUBLIC_SITE_URL` | `http://localhost:3000` | The public site: "View site" / "View on site" links and the Forgot password link (password resets run on the public site). |

Set them in a `.env` file (git-ignored; see `.env.example`) or in the process environment.

## Commands

```bash
npx vitest run      # unit and component tests (Nuxt test environment)
npm run typecheck   # nuxi typecheck (vue-tsc)
npm run lint        # eslint
npm run generate    # static SPA build (.output/public), deployable to any static host with an SPA fallback to index.html
npm run build       # Node server build (.output/)
npm run e2e         # Playwright end-to-end tests (see below)
```

### End-to-end tests

`npm run e2e` starts the API from `../backend` on port 8000 (it must be free) against a dedicated `job_portal_e2e` database, which it migrates and seeds fresh, and this app on port 3002. The seeders create the admin account `admin@e2e.test` (override with `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD`). Employer steps run against the API directly, so the public site does not need to be running. Run `npx playwright install chromium` once beforehand; set `E2E_SKIP_MIGRATE=1` to keep the existing e2e data.

## Layout

Same classic layout as the web app (`srcDir: '.'`). Routes sit at the root of the admin origin:

```
pages/         / (dashboard), /users, /employers, /jobs, /job-reports, /applications, /featured, /taxonomy,
               /payments, /plans, /promotions, /reports, /cms/* (posts, pages, testimonials, reviews, newsletter),
               /email-templates, /settings, /audit-log, /security, /login
layouts/       admin (DashboardShell + 2FA gate), auth (login)
components/    admin/* (DataTable, FilterBar, drawers, moderation, editors), DashboardShell, SecuritySettings, ...
composables/   useApi (bearer token from the `admin_auth_token` cookie), useDataTable (URL-synced tables), useAdminDialogs
middleware/    auth (signed-in admin required), guest (login page)
```

The design system (`assets/css/main.css`, `app.config.ts`) and the shared components are copies of the web app's. Keep them in step when either side changes.
