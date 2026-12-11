# PaySplit

PaySplit automatically routes a user's incoming salary into savings and transfers to other people, based on rules the user defines. Each pay cycle it splits the income, sends every amount to the right place, and keeps a clear record of every movement.

> Example: a user earns ₦600,000 and sets rules of 10% to church, ₦100,000 to Mum, ₦50,000 to their brother, and ₦200,000 saved. PaySplit sends ₦60,000, ₦100,000 and ₦50,000, saves ₦200,000, and records each step.

**Stack:** Next.js (App Router) · React · TypeScript · Node.js · Tailwind CSS v4 · Motion · Prisma · PostgreSQL on **Neon** · Better Auth (Google + email) · Paystack (test mode) · Vitest · Playwright · Vercel

This is a demo build on Paystack **test mode**. No real money moves.

---

## Run it locally

You need Node 20+ and pnpm.

```bash
pnpm install
cp .env.example .env.local     # then fill in the values (see below)
pnpm db:migrate                # creates the tables in your Neon database
pnpm dev                       # http://localhost:3000
```

### Environment variables

| Variable | Where it comes from |
|---|---|
| `DATABASE_URL` | Neon → Connect → **pooled** connection string (host contains `-pooler`) |
| `DIRECT_URL` | Neon → Connect → **direct** connection string (turn off "Connection pooling") |
| `BETTER_AUTH_SECRET` | `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | `http://localhost:3000` locally, your Vercel URL in production |
| `NEXT_PUBLIC_APP_URL` | Same as above |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google Cloud Console (optional; the Google button appears once both are set) |
| `GOOGLE_SITE_VERIFICATION` | Optional Google Search Console HTML-tag verification value |
| `PAYSTACK_SECRET_KEY` | Paystack dashboard → Settings → API Keys (**test** key) |
| `PAYSTACK_MOCK` | `true` to simulate Paystack with no keys (default in `.env.example`) |
| `CRON_SECRET` | Any long random string |
| `NEXT_PUBLIC_OPERATOR_NAME` | Optional operator name displayed on the privacy and terms pages |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Optional contact email displayed on the privacy and terms pages |

The dashboard includes **Settings → Dashboard theme**, where each user can choose the white or PaySplit Blue theme. The choice is saved in that browser on that device.

### Google sign-in

1. Google Cloud Console → APIs & Services → Credentials → **Create OAuth client ID** → Web application.
2. Authorized redirect URIs: `http://localhost:3000/api/auth/callback/google` and `https://YOUR-APP.vercel.app/api/auth/callback/google`.
3. Put the client ID and secret in `.env.local` and in Vercel.

### Paystack in test mode

- With `PAYSTACK_MOCK=true` everything works offline: any 10-digit account resolves, transfers succeed, and accounts ending in `9999` fail so you can demo retry and refund.
- With a real test key and `PAYSTACK_MOCK=false`, recipients are verified and transfers are sent through Paystack's test API. In the Paystack dashboard, turn off **transfer OTP** (Settings → Preferences) and set the webhook URL to `https://YOUR-APP.vercel.app/api/webhooks/paystack`.

---

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Start the dev server |
| `pnpm build` | Generate the Prisma client and build for production |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm test:e2e` | End-to-end tests (Playwright). `landing.spec.ts` needs only the app; `happy-path.spec.ts` needs a throwaway database. Skip it with `E2E_SKIP_DB=1` |
| `pnpm db:migrate` | Create and apply a migration in development |
| `pnpm db:deploy` | Apply existing migrations (production / CI) |
| `pnpm db:studio` | Browse the data |

---

## Approach

**One Next.js app with two clean layers.** The UI lives in `app/` and `components/`. All backend logic lives in `server/` as plain TypeScript services that never import from the UI, so they can be tested alone. Route handlers and Server Actions stay thin.

```
app/                    pages and route handlers (webhook, cron, health, auth)
components/             UI (landing, app shell, forms)
server/
  services/             split cycle, ledger, income, payouts, sweep
  providers/paystack/   the only code that talks to Paystack
  auth/                 Better Auth config and session helpers
  actions/              Server Actions called by the UI
  db/                   Prisma client (Neon) and read queries
lib/                    money maths, split engine, schemas shared by browser and server
prisma/                 schema and migrations
tests/                  unit (Vitest) and e2e (Playwright)
```

**How money moves**

1. Salary arrives: Paystack `charge.success` webhook, the checkout callback, or the **Simulate salary** button. All three use the same path.
2. `recordIncome` credits the wallet once. The provider reference is unique in the database, so replays are harmless.
3. `runCycleForIncome` runs the pure **split engine** (`lib/split-engine.ts`) on the active rule, then in **one database transaction** creates the cycle (with a snapshot of the rule), debits the wallet, credits savings and creates one pending transfer per recipient.
4. Each transfer is sent to Paystack independently. Webhooks (`transfer.success`, `transfer.failed`) update the status. A failed transfer can be retried or refunded to the wallet without touching the others.
5. A scheduled sweep (Vercel Cron) and the **Run cycle now** button split any waiting income, re-check unconfirmed transfers, retry failures, and refund those that keep failing.

**Correctness choices**

- Money is always **integer kobo**. Percentages are stored as basis points. No floats.
- The engine rejects rules that exceed the income and leaves rounding dust in the wallet, so `allocated + unallocated = income` always holds (tested).
- **Idempotency:** one cycle per income event (unique key), unique transfer references sent to Paystack, unique webhook event keys.
- The **ledger is append-only**: every entry stores the balance after it. Refunds are new entries, never edits.
- Webhooks verify the **HMAC-SHA512 signature** on the raw body in constant time.

See [`docs/architecture.md`](docs/architecture.md) and [`docs/tool-choices.md`](docs/tool-choices.md).

---

## Deploy to Vercel (with Neon)

1. Push the repo to GitHub and import it in Vercel (framework: Next.js).
2. Add the required variables from the table above in Project Settings → Environment Variables. Use the **pooled** `DATABASE_URL`. Add optional Google verification and public contact details if you use them.
3. Apply the schema once from your machine: `pnpm db:deploy` (with `DIRECT_URL` set to the Neon direct string).
4. Deploy. `vercel.json` registers a daily cron on `/api/cron/run-cycle`, protected by `CRON_SECRET`.
5. Update `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, the Google redirect URI and the Paystack webhook URL to the Vercel domain, then redeploy.

Vercel's Hobby plan limits cron frequency, so the app also has a manual **Run cycle now** button. Check Vercel's current cron limits in their docs.
