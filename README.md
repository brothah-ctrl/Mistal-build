# DOTHOST.CO

Mistral-powered multi-tenant storefront & digital experience builder for South Africa.
Prompt → ZAR storefront → wildcard subdomain → WhatsApp checkout → standalone Next.js export.

## Stack

- **Next.js 16** (App Router, Server Components, Route Handlers, `src/proxy.ts` edge/request routing)
- **Tailwind CSS v4** (`@import "tailwindcss"` + CSS custom-property theming)
- **PostgreSQL + Prisma** (pooled `DATABASE_URL` on 6543, `DIRECT_URL` on 5432 for migrations)
- **Mistral AI** (direct HTTPS to `api.mistral.ai/v1/chat/completions`, streaming + non-streaming)
- **Resend** (workspace invites) · **jszip** (standalone site & repository exports) · **jose** (JWT) · **bcryptjs**

## Quick start

```bash
cp .env.example .env       # fill in DATABASE_URL, DIRECT_URL, JWT_SECRET, MISTRAL_API_KEY
npm install
npx prisma migrate dev     # or: npx prisma db push
npm run dev
```

Open http://localhost:3000, register (100 free AI credits), describe your business, and Mistral
generates a complete storefront.

## Multi-tenant routing

`src/proxy.ts` reads the `Host` header and `NEXT_PUBLIC_ROOT_DOMAIN` (default `dothost.co`):

| Host                          | Rewrites to                       |
| ----------------------------- | --------------------------------- |
| `brand.dothost.co`            | `/sites/brand/…`                  |
| `www` / apex / localhost      | normal app routes                 |
| `shop.customer.co.za` (other) | `/sites/custom-shop.customer.co.za` |

`/dashboard`, `/studio`, `/agency` are protected by `dothost_token` JWT verification and redirect
to `/login` when unauthenticated.

For local wildcard testing: `*.localhost` resolves to `127.0.0.1` on modern browsers, so
`mystore.localhost:3000` works out of the box.

## AI endpoints (Mistral)

- `POST /api/ai/generate-manifest` — business prompt → validated `SiteManifest` JSON (costs 1 credit)
- `POST /api/ai/chat` — streaming manifest patcher for Builder Studio (SSE from Mistral, plain-text
  deltas to the client, final `NUL`-delimited `MANIFEST:{json}` frame with the parsed manifest)

Both verify the `dothost_token` cookie and workspace membership before touching project data.
Costs are controlled: no autonomous background jobs, no spend without an explicit user request,
deployments fire only when the user clicks Publish.

## Export & deploy

- `GET /api/projects/[projectId]/export` — standalone Next.js 16 + Tailwind v4 project ZIP
- `GET /api/export-repository?projectId=…` — packages this repo (excluding `node_modules`, `.next`, `.git`, `.env*`)
- `POST /api/deploy` — `{ projectId, provider: "vercel" | "cloudflare" }`; marks the project published and
  POSTs the configured deploy hook (`VERCEL_DEPLOY_HOOK_URL` / `CLOUDFLARE_DEPLOY_WEBHOOK_URL`) — user-invoked only

## Health

`GET /api/health` — checks Postgres (`prisma.$queryRaw`), `MISTRAL_API_KEY`, `RESEND_API_KEY`, and payment
keys. `200` healthy, `503` when the database is unreachable.

## Project layout

```
prisma/schema.prisma            # User, Workspace, WorkspaceMember, Project
src/proxy.ts                    # multi-tenant rewrite + auth guard
src/types/manifest.ts           # SiteManifest contract + normalizeManifest
src/lib/mistral.ts              # Mistral client, streaming, JSON extraction, prompts
src/lib/auth.ts                 # jose JWT sessions, bcrypt, membership helpers
src/lib/prisma.ts               # hot-reload-safe Prisma singleton
src/lib/exportUtils.ts          # standalone Next.js ZIP builder
src/lib/themes.ts               # obsidian-gold / electric-midnight / titanium-light
src/app/api/**                  # auth, workspaces, projects, ai, deploy, exports, health
src/app/sites/[domain]/[[...slug]]  # tenant storefront (+ claim/unmapped 404)
src/app/dashboard · studio · agency · login · register
src/components/**               # Storefront, BuilderWorkspace, StudioPublishToolbar, …
```

## Environment variables

See [.env.example](.env.example): `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `MISTRAL_API_KEY`,
`MISTRAL_MODEL`, `NEXT_PUBLIC_ROOT_DOMAIN`, `NEXT_PUBLIC_APP_URL`, `RESEND_API_KEY`, `RESEND_FROM`,
`VERCEL_DEPLOY_HOOK_URL`, `CLOUDFLARE_DEPLOY_WEBHOOK_URL`.

## Site-to-store landing page

The reference-inspired landing page is available at `/site-to-store`. It is a separate route and does not replace the root landing page, dashboard, studio, or tenant storefront.

### Configuration

Edit `src/lib/site-to-store-config.ts` to update the WhatsApp number, display number, prefilled message, reference price, package summary, inclusions, and renewal-term notes. The R1,999 package is intentionally labelled as a reference offer until DoTHost confirms the final commercial terms. Do not remove the confirmation notes or imply lifetime hosting, domain ownership, checkout, or payment processing without verified terms.

The fixed, text-free scene is `public/site-to-store/cinematic-scene.svg`. Page content, the storefront concept, process cards, navigation, and calls to action are foreground HTML in `src/components/site-to-store/`.

### Run and verify

```bash
npm ci
npm run typecheck
npm run build
npm run start -- --hostname 127.0.0.1 --port 3000
```

Open `http://127.0.0.1:3000/site-to-store` locally. The route needs no additional environment variables. See [the test report](docs/site-to-store-test-report.md) for responsive, interaction, accessibility, and fixed-background checks.

### Deployment and SEO

Deploy the app using the existing Next.js deployment flow; `/site-to-store` is statically generated. Before adding a canonical URL, Open Graph metadata, sitemap entries, or structured data, confirm the production URL and factual business details. Keep credentials and API secrets out of frontend code.
