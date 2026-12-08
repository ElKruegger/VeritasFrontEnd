# Véritas — Storefront

The storefront of **Véritas**, a luxury menswear and lifestyle e-commerce platform. Built with Next.js (App Router) on top of the [Véritas API](https://github.com/ElKruegger/VeritasBackEnd) (ASP.NET Core, PostgreSQL).

> Work in progress — see the roadmap in [CLAUDE.md](CLAUDE.md).

## Tech stack

| Area         | Choice                                                                      |
| ------------ | --------------------------------------------------------------------------- |
| Framework    | Next.js 16 (App Router, Cache Components), React 19                         |
| Language     | TypeScript (strict)                                                         |
| Styling      | Tailwind CSS 4                                                              |
| Data         | Server Components for catalog pages, TanStack Query for interactive data    |
| Client state | Zustand                                                                     |
| Forms        | Zod (validation mirrors the API's rules)                                    |
| Tests        | Vitest + Testing Library (unit/component), Playwright (end-to-end, planned) |
| Hosting      | Vercel                                                                      |

## Architecture

```
Browser ──► Vercel (Next.js) ──/api/* rewrite──► Render (ASP.NET Core API) ──► Supabase (PostgreSQL)
```

The browser only ever talks to the storefront's own domain. Requests to `/api/*` are proxied by Next.js to the API, so for the browser the API is same-origin: the httpOnly auth cookies are first-party and work in every browser, including Safari, which blocks third-party cookies.

### Typed API contract

The API's types are never written by hand. The backend publishes an OpenAPI document; a snapshot of it is committed in [`openapi/veritas-api.json`](openapi/veritas-api.json), and [openapi-typescript](https://openapi-ts.dev) turns it into `src/lib/api/schema.d.ts`. Every API call goes through [openapi-fetch](https://openapi-ts.dev/openapi-fetch/), so paths, query parameters and response bodies are checked by the compiler: when a backend DTO changes, `npm run api:sync` refreshes the snapshot and the build points at every page that has to follow. CI fails if the generated types and the snapshot disagree.

### Catalog pages

| Route             | Rendering                                                                                                                     |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `/`               | Prerendered shell; new arrivals and designers stream in                                                                       |
| `/shop/[slug]`    | Shell prerendered per department; products filtered by designer, size, stock and price, with sort and paging — all in the URL |
| `/product/[slug]` | Gallery, size picker, related products; per-product metadata and schema.org `Product` data                                    |
| `/search`         | Search by product or designer                                                                                                 |

API reads are cached on the server (`"use cache"` with short lifetimes), so popular pages don't hit the API on every visit.

### Bag

Add to bag on the product page, `/bag` to change quantities or remove pieces, and the count in the header. Guests get a bag too (the API keeps it behind an httpOnly cookie); signing in moves it into the account. Prices and totals always come from the API, recomputed on every change, and pieces whose stock fell are flagged rather than silently changed.

### Checkout and orders

`/checkout` asks for a delivery address (saved ones, or a new one kept in the address book), shows the order as the API priced it (shipping is free from $500), and hands the customer to **Stripe Checkout**: the card is typed on Stripe's page and never reaches Véritas. Stripe sends the customer back to `/checkout/success`, which reads the order from the API and waits for it to turn `paid` (Stripe confirms the payment to the API through a webhook, a moment after the redirect) instead of trusting the URL. `/account/orders` lists placed orders.

The demo runs in Stripe's test mode: pay with `4242 4242 4242 4242`, any future date and any CVC.

### Accounts

`/account/register`, `/account/login` and `/account` (details, default address, sign-out). Checkout and order pages send a guest to sign in and back. The API keeps the session in `httpOnly` cookies that JavaScript can't read; the storefront never sees a token.

- **Silent renewal.** The access token lives 15 minutes. When a call comes back `401`, the browser client asks for a new pair of tokens once and repeats the call. Refreshes are serialized, within a tab and across tabs (Web Locks), because the API treats a reused refresh token as theft and revokes every session.
- **Validation twice.** Zod schemas mirror the API's rules, so most mistakes are caught before a request is sent. The API still validates everything, and its errors land on the same fields.
- **Safe return path.** `?next=` only accepts paths on this site, so the sign-in page can't be used as an open redirect.
- **Email confirmation.** Registration signs the customer in at once and the API emails a confirmation link. Browsing and the bag work right away; until the link is opened, `/account` and `/checkout` show a "confirm your email" notice (with "send a new link") in place of the pay button. `/account/confirm-email` opens the link in any browser, then removes the token from the address bar so it doesn't stay in the history. Confirming in another tab is noticed when the customer comes back to this one. The order receipt is emailed by the API once the payment is confirmed.

### Content Security Policy

Every page is served with a CSP (`src/lib/content-security-policy.ts`): scripts, styles and fonts only from this site, images only from this site and the photo hosts, requests only to this site (the API sits behind `/api/*`), no plugins, no framing, forms only post here. React already escapes everything it renders; the CSP is the second layer, so even an injected script couldn't load code from elsewhere or send data out.

Inline scripts are allowed: Next.js writes each page's data into inline scripts, and the strict alternative (a per-request nonce) needs every page rendered per request, which rules out the Cache Components prerendering the catalog relies on. A production build was checked with a strict report-only policy first: inline scripts were the only violations.

## Getting started

Prerequisites: Node.js 24 (see `.nvmrc`) and the backend running locally (`dotnet run --project LuxuryStore-Backend --launch-profile http`, or its `docker compose` setup).

```bash
npm install
cp .env.example .env.local   # adjust API_URL if the backend runs elsewhere
npm run dev                  # http://localhost:3000
npm run api:sync             # after a backend DTO change (API running)
```

## Quality checks

| Command                | What it checks                                      |
| ---------------------- | --------------------------------------------------- |
| `npm run lint`         | ESLint (Next.js core web vitals + TypeScript rules) |
| `npm run format:check` | Prettier formatting, Tailwind classes sorted        |
| `npm run typecheck`    | TypeScript, including generated route types         |
| `npm test`             | Unit and component tests                            |
| `npm run build`        | Production build                                    |

All of them run in the [CI workflow](.github/workflows/ci.yml) on every pull request, plus `npm audit` (fails on High/Critical advisories). Dependabot opens weekly update PRs.

## Deployment

Vercel builds every branch: each pull request gets its own preview URL, and `main` is deployed to production. Environment variables of the Vercel project:

| Variable                  | Purpose                                                                                                                                |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `API_URL`                 | Base URL of the deployed API (required: the build fails on Vercel without it)                                                          |
| `STOREFRONT_PROXY_SECRET` | Same value as on the API. Lets the API rate-limit login attempts per visitor instead of per storefront server                          |
| `SITE_URL`                | Optional: the public address once on a custom domain. Defaults to the Vercel production domain; used for canonical and Open Graph URLs |
| `VERITAS_API_TIMEOUT_MS`  | Optional: how long pages wait for the API (default 10000)                                                                              |

### How the API sees the visitor

Requests to `/api/*` are relayed by `src/proxy.ts`, which tells the API the visitor's IP (as reported by Vercel's edge) and proves it is the relay with `STOREFRONT_PROXY_SECRET`. Copies of these headers sent by a browser are dropped, and the API ignores the IP without the secret.
