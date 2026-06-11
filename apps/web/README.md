# @unimap/web

Frontend for the Unimap interactive university navigation map. Built on Next.js 15 (App Router, React 19), styled with Tailwind v4 + Material Design 3 tokens, internationalized with `next-intl` (uk/en).

The first iteration ships a Google-Maps-like main page (search pill, category chips, side rail, floor switcher, zoom controls) and modal sign-in / register dialogs. Authentication relies directly on the backend's httpOnly cookies (`unimap_at`, `unimap_rt`) via an axios client with a 401 refresh interceptor.

## Local development

Prerequisites:

- Node.js 20+
- Backend running on `http://localhost:3000` (see `apps/api/README` for setup)
- Backend `CORS_ORIGIN=http://localhost:3001` and `APP_URL=http://localhost:3001`

From the monorepo root:

```bash
# Install workspace deps (only first time)
npm install

# Run the web dev server on http://localhost:3001
npm run dev --workspace @unimap/web
```

Or, from `apps/web/`:

```bash
npm run dev        # next dev --port 3001
npm run build      # production build
npm run start      # next start --port 3001
npm run lint       # eslint
npm run lint:fix   # eslint --fix
npm run typecheck  # tsc --noEmit
```

## Environment variables

See [`.env.example`](./.env.example). All client-readable variables are prefixed `NEXT_PUBLIC_`.

| Var                                 | Description                                   |
| ----------------------------------- | --------------------------------------------- |
| `NEXT_PUBLIC_API_URL`               | Backend base URL (must include `/api`).       |
| `NEXT_PUBLIC_DEFAULT_BUILDING_CODE` | Building shown on the main page on cold load. |

## Architecture (`src/`)

```
app/                       — App Router (locale-scoped routes)
  [locale]/layout.tsx      — NextIntl + Auth + Query + Theme providers
  [locale]/page.tsx        — Main map page (delegates to HomeView)
  api/maps/.../svg/route.ts— Same-origin proxy for floor SVGs
components/
  common/                  — Design system primitives (Button, Dialog, Menu, …)
  layouts/MapLayout.tsx    — Full-bleed shell with chrome slots
  map/                     — MapCanvas, InlineSvgRenderer, SearchPill, …
  auth/                    — AuthDialog + LoginForm/RegisterForm (RHF + Zod)
  providers/               — Provider composition (QueryProvider, AuthProvider, ThemeProvider)
  views/HomeView.tsx       — Composition root for the main page
hooks/                     — React Query wrappers per domain (auth, maps, rooms)
services/api/              — Thin axios services per domain
store/                     — Zustand stores (auth, map, ui)
lib/                       — apiClient (axios + refresh mutex), queryClient, env, cn, svg-inline
i18n/                      — next-intl routing & request config
styles/                    — globals.css + Material Design 3 tokens
messages/                  — uk.json + en.json
```

### Layered data flow

`Page (RSC)` → `Layout` → `View` → `hooks/<domain>` (React Query) → `services/api/<domain>.ts` → `lib/api-client` → Backend (with cookies).

### Auth

- On boot, `AuthProvider` calls `GET /api/auth/me`. Anonymous users get a one-shot `POST /api/auth/guest` so cookie-based history (future feature) is supported.
- `useLogin` / `useRegister` / `useLogout` invalidate the `auth.me` query.
- `AuthDialog` (single modal with Sign in / Register tabs) is triggered from the user avatar menu.

### Map rendering

- `useFloorGraph(code, n)` — `GET /api/maps/buildings/<code>/floors/<n>` for the graph JSON.
- `useFloorSvgText(code, n)` — fetches `/api/maps/<code>/floors/<n>/svg` against the same-origin Next route, which proxies the backend's 302 to S3/MinIO. This avoids storage CORS issues.
- `<InlineSvgRenderer>` inlines the SVG and lets the canvas pan/zoom around it via `react-zoom-pan-pinch`.
- `<FloorRenderer>` is an interface (`FloorRenderer.ts`) so alternative renderers (Canvas, WebGL) can plug in without changes to `MapCanvas`.

### Stubbed-but-styled (next iterations)

- `<SearchPill>`, `<SideRail>` items, and `<CategoryChipsRow>` toggle render today but show "Coming soon" toasts — the wiring is intentionally cheap to extend.
- Room details sheet, panorama viewer, wayfinding, history, admin module are not implemented in this iteration.

## Conventions

- **Server Components by default**; opt into `'use client'` for interactive or stateful components.
- Strict TypeScript with `@/*` path alias.
- ESLint 9 (flat), Prettier 3 (`prettier-plugin-tailwindcss` for class ordering).
- All UI copy lives under `messages/{uk,en}.json` and is consumed via `useTranslations`.
