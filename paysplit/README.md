# PaySplit

PaySplit automatically routes a user's incoming salary into savings and transfers to other people, based on rules the user defines. Each pay cycle it splits the income, sends every amount to the right place, and keeps a clear record of every movement.

> Example: a user earns ₦600,000 and sets rules of 10% to church, ₦100,000 to Mum, ₦50,000 to their brother, and ₦200,000 saved. PaySplit sends ₦60,000, ₦100,000 and ₦50,000, saves ₦200,000, and records each step.

**Stack:** Next.js (App Router) · React · TypeScript · Node.js · Tailwind CSS v4 · Motion · Prisma · PostgreSQL on **Neon** · Better Auth (Google + email) · Paystack (test mode) · Vitest · Playwright · Vercel

This is a demo build on payment **sandboxes** (HePaid by default, Paystack optional). No real money moves.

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
| `PAYMENT_PROVIDER` | `hepaid` (default) or `paystack`. `mock` is for CI/Playwright only and is never a fallback |
| `HEPAID_SECRET_KEY` | HePaid **test** secret key (`hp_test_sk_…`) |
| `HEPAID_WEBHOOK_SECRET` | `whsec_…`, shown once when you add the webhook endpoint in the HePaid console |
| `PAYSTACK_SECRET_KEY` | Only if `PAYMENT_PROVIDER=paystack`: Paystack dashboard → Settings → API Keys (**test** key) |
| `CRON_SECRET` | Any long random string |

### Google sign-in

1. Google Cloud Console → APIs & Services → Credentials → **Create OAuth client ID** → Web application.
2. Authorized redirect URIs: `http://localhost:3000/api/auth/callback/google` and `https://YOUR-APP.vercel.app/api/auth/callback/google`.
3. Put the client ID and secret in `.env.local` and in Vercel.

### Payments in test mode

One setting, `PAYMENT_PROVIDER`, chooses the live provider. All code sits behind a single interface (`server/providers/types.ts`).

**HePaid (default)**
- Recipients are checked with HePaid name enquiry; transfers go through `POST /v1/transfers` with the attempt reference as the `Idempotency-Key`.
- In the HePaid console: Products → your product → Webhooks → **Add endpoint** with `https://YOUR-APP.vercel.app/api/webhooks/hepaid` (mode **Test**), events `virtual_account.credited`, `transfer.succeeded`, `transfer.failed`, `transfer.reversed`. Copy the `whsec_…` secret into `HEPAID_WEBHOOK_SECRET`.
- Each user can open a **dedicated account** (virtual account). It needs their BVN or NIN, which is sent to HePaid and never stored. Money paid into it arrives as `virtual_account.credited` and triggers the split.
- Check your key from your own machine: `node --env-file=.env.local scripts/hepaid-smoke.mjs`.

**Paystack (optional)**
- Set `PAYMENT_PROVIDER=paystack` and `PAYSTACK_SECRET_KEY`. Turn off **transfer OTP** (Settings → Preferences) and set the webhook URL to `https://YOUR-APP.vercel.app/api/webhooks/paystack`. Salary can be added through Paystack's test checkout.

**Mock (CI only)**
- `PAYMENT_PROVIDER=mock` runs everything offline: any 10-digit account resolves, and accounts ending in `9999` fail so you can see retry and refund.

### Identity checks (Dojah), email (ZeptoMail) and the design

- **KYC**: `KYC_PROVIDER=dojah` uses the Dojah sandbox (`DOJAH_APP_ID`, `DOJAH_SECRET_KEY`). The wizard at `/kyc` collects phone, NIN or BVN, and a camera selfie; Dojah runs liveness and a face match. Sandbox test NIN `70123456789`, BVN `22222222222`. Only the ID type and last 4 digits are stored. Until a user is verified they can set everything up, but a deposit stays `PENDING` and nothing is sent; verifying splits the waiting money.
- **Dedicated account**: opened with HePaid after KYC (`/account`). HePaid's docs don't describe a way to push test money into a virtual account and test mode may refuse to open one, so `/account` has a **Simulate deposit** button that goes through the same `creditDedicatedAccount` code as the `virtual_account.credited` webhook.
- **Email**: ZeptoMail SMTP via `SMTP_*` and `MAIL_FROM`. Split-completed and transfer-failed events create an in-app notification and, if enabled in Settings, an email. Both are best-effort and never block a transfer.
- **Receipts and statements**: every ledger line has a `PS-YYYYMMDD-XXXXXX` reference and a receipt page (`/transactions/<reference>`, print or save as PDF). `/api/statements` downloads a CSV (formula-injection safe).
- **Design**: tokens come from the Figma style guide (Inter, the blue scale, top navigation). One deliberate deviation: text and buttons on white use `#2279B3` rather than Figma's `#33A7F5`, because the latter only reaches 2.6:1 contrast on white and fails WCAG AA. Fills, underlines and chart bars use the true `#33A7F5`.
- Not built: admin screens and the analytics page from the Figma file, SMS notifications.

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
  providers/            the only code that talks to payment providers (hepaid/, paystack/, mock/)
  auth/                 Better Auth config and session helpers
  actions/              Server Actions called by the UI
  db/                   Prisma client (Neon) and read queries
lib/                    money maths, split engine, schemas shared by browser and server
prisma/                 schema and migrations
tests/                  unit (Vitest) and e2e (Playwright)
```

**How money moves**

1. Salary arrives: a `virtual_account.credited` webhook (HePaid) or `charge.success` (Paystack), the checkout callback, or the **Simulate salary** button. All of them use the same path.
2. `recordIncome` credits the wallet once. The provider reference is unique in the database, so replays are harmless.
3. `runCycleForIncome` runs the pure **split engine** (`lib/split-engine.ts`) on the active rule, then in **one database transaction** creates the cycle (with a snapshot of the rule), debits the wallet, credits savings and creates one pending transfer per recipient.
4. Each transfer is sent through the provider independently. Webhooks (`transfer.succeeded`, `transfer.failed`, `transfer.reversed`) update the status. A failed transfer can be retried or refunded to the wallet without touching the others.
5. A scheduled sweep (Vercel Cron) and the **Run cycle now** button split any waiting income, re-check unconfirmed transfers, retry failures, and refund those that keep failing.

**Correctness choices**

- Money is always **integer kobo**. Percentages are stored as basis points. No floats.
- The engine rejects rules that exceed the income and leaves rounding dust in the wallet, so `allocated + unallocated = income` always holds (tested).
- **Idempotency:** one cycle per income event (unique key), a unique reference per transfer attempt (also the provider's idempotency key), and unique webhook event keys. A retry first looks up the previous attempt at the provider and never resends while it is pending or succeeded.
- The **ledger is append-only**: every entry stores the balance after it. Refunds are new entries, never edits.
- Webhooks verify the signature on the raw body in constant time (HePaid: HMAC-SHA256 over `t.body` with a 5-minute replay window; Paystack: HMAC-SHA512).

See [`docs/architecture.md`](docs/architecture.md) and [`docs/tool-choices.md`](docs/tool-choices.md).

---

## Deploy to Vercel (with Neon)

1. Push the repo to GitHub and import it in Vercel (framework: Next.js).
2. Add every variable from the table above in Project Settings → Environment Variables. Use the **pooled** `DATABASE_URL`.
3. Apply the schema once from your machine: `pnpm db:deploy` (with `DIRECT_URL` set to the Neon direct string).
4. Deploy. `vercel.json` registers a daily cron on `/api/cron/run-cycle`, protected by `CRON_SECRET`.
5. Update `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, the Google redirect URI and the provider webhook URL to the Vercel domain, then redeploy.

Vercel's Hobby plan limits cron frequency, so the app also has a manual **Run cycle now** button. Check Vercel's current cron limits in their docs.
