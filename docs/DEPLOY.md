# Deploying DOTHOST.CO

## Vercel (recommended)

### 1. Import the project

Push this repo to GitHub, then in [vercel.com/new](https://vercel.com/new) import
`brothah-ctrl/Mistal-build`. Framework preset: **Next.js** (auto-detected). No build overrides needed.

### 2. Environment variables

Set these in Vercel → Project → Settings → Environment Variables:

| Variable                  | Value                                                                    |
| ------------------------- | ------------------------------------------------------------------------ |
| `DATABASE_URL`            | Pooled Postgres (Supabase/Neon), port **6543**, `?pgbouncer=true&connection_limit=1` |
| `DIRECT_URL`              | Direct Postgres, port **5432** (used by `prisma migrate deploy`)          |
| `JWT_SECRET`              | `openssl rand -base64 32`                                                 |
| `MISTRAL_API_KEY`         | Your Mistral API key                                                      |
| `MISTRAL_MODEL`           | `mistral-large-latest` (or `mistral-small-latest` to cut costs)            |
| `NEXT_PUBLIC_ROOT_DOMAIN` | `dothost.co`                                                              |
| `NEXT_PUBLIC_APP_URL`     | `https://dothost.co`                                                      |
| `RESEND_API_KEY`          | Resend key (workspace invites)                                            |
| `RESEND_FROM`             | `DOTHOST <invites@dothost.co>`                                            |
| `VERCEL_DEPLOY_HOOK_URL`  | From step 4 — enables the Publish Live → Vercel button                    |
| `CLOUDFLARE_DEPLOY_WEBHOOK_URL` | Optional — enables the Publish Live → Cloudflare button              |

> `NEXT_PUBLIC_*` variables are inlined at build time — set them **before** the first deploy.

### 3. Wildcard subdomains

In Vercel → Project → Settings → Domains add:

- `dothost.co` (production)
- `*.dothost.co` (wildcard — serves every tenant subdomain via `src/proxy.ts`)

DNS at your registrar:

```
A      @      76.76.21.21
CNAME  *      cname.vercel-dns.com
```

**Glob/brace note:** Vercel wildcards match exactly one level — `*.dothost.co` covers
`brand.dothost.co` but **not** `a.b.dothost.co`, and you **cannot** use brace globs like
`*.{co,co.za}`. One wildcard per domain: add `dothost.co.za` and `*.dothost.co.za` as separate
entries if you want both TLDs. Wildcard TLS certificates are issued automatically once DNS verifies.

### 4. Deploy hook (Publish Live button)

1. Vercel → Project → Settings → Git → **Deploy Hooks** → create a hook (e.g. `dothost-publish`)
2. Copy the hook URL into the `VERCEL_DEPLOY_HOOK_URL` environment variable and redeploy

`POST /api/deploy` with `{ "projectId": "...", "provider": "vercel" }` then marks the project
published and fires the hook. The hook only fires on an explicit user action — there is no
background or automatic deployment anywhere in the codebase.

### 5. Migrations & seed

The repo ships without migration files, so create them once from your machine (this also creates
all tables and commits `prisma/migrations/` for future `migrate deploy` runs):

```bash
npx prisma migrate dev --name init
```

Commit the generated `prisma/migrations/` folder. After that, `npx prisma migrate deploy`
against `DIRECT_URL` applies schema changes on Vercel or CI. For a quick throwaway test,
`npx prisma db push` skips migration files entirely.

Optional demo data: `npx prisma db seed` (login `demo@dothost.co` / `dothost-demo`,
pre-built tenant at `vuyos-kitchen.<your-domain>`).

## Cloudflare (alternative)

Deploy the Next.js app via Workers (OpenNext adapter) or Pages, then:

1. Add the custom domain `dothost.co` and a wildcard route/dns record for `*.dothost.co`
   (a Worker route `*.dothost.co/*` is the usual pattern for multi-tenant subdomains)
2. Create a Cloudflare **Deploy Hook** (Workers Builds → Settings → Deploy hooks)
3. Store it as `CLOUDFLARE_DEPLOY_WEBHOOK_URL`

The same `POST /api/deploy` call with `provider: "cloudflare"` triggers it.

## Local development

Modern browsers resolve `*.localhost` to `127.0.0.1`, so after `npm run dev`:

- App: http://localhost:3000
- Tenant: http://vuyos-kitchen.localhost:3000 (after `npx prisma db seed`)

## Health & monitoring

`GET /api/health` returns `200` when Postgres is reachable and `503` otherwise, with per-service
status for the database, Mistral key, Resend key, and payment keys. Point an uptime monitor at it.
