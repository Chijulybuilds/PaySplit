# Architecture

## Layers

```
Browser (React) ──▶ Next.js on Vercel
                     ├─ Server Components / pages
                     ├─ Server Actions (thin)        ─┐
                     └─ Route Handlers                │
                          /api/webhooks/hepaid        ├─▶ services ─▶ Prisma ─▶ Neon Postgres (pooled)
                          /api/webhooks/paystack      │             └▶ provider adapter ─▶ HePaid / Paystack API
                          /api/cron/run-cycle         │
                          /api/paystack/callback      │
                          /api/auth/[...all]         ─┘
```

Dependencies only point one way: `UI → actions / routes → services → db / providers`. Services never import from `app/`.

## Data model

- **User** (also the Better Auth user): `walletKobo`, `savingsKobo`, dedicated account (`virtualAccountRef/Number/Bank/Name`)
- **Session / Account / Verification**: Better Auth tables
- **Recipient**: a verified bank account belonging to a user
- **SplitRule** → **SplitRuleItem**: destination (savings or recipient), mode (`PERCENT` as basis points, `FIXED` as kobo, `REMAINDER`)
- **IncomeEvent**: money received; `providerRef` is unique
- **Cycle**: one per income event (unique); holds a JSON snapshot of the rule it ran with
- **Transfer**: one per recipient per cycle; stable `reference`, plus a unique `providerRef` (`<reference>_a<n>`) per attempt sent to the provider
- **LedgerEntry**: append-only movements with `balanceAfterKobo`
- **WebhookEvent**: every delivery, unique by provider key

## Why the cycle is safe to repeat

| Risk | Guard |
|---|---|
| Same salary credited twice | `IncomeEvent.providerRef` unique |
| Same salary split twice | `Cycle.incomeEventId` unique; the transaction rolls back on conflict |
| Transfer sent twice | Unique `reference`, optimistic claim on `updatedAt`, verify-before-resend |
| Webhook replayed | `WebhookEvent.providerKey` unique, `processedAt` marks completion |
| Partial failure | One transfer failing never rolls back or blocks the others |
| Refund twice | State guard `FAILED → REVERSED` inside a transaction |
| Wallet overdrawn | Ledger rolls back any debit that would go below zero |

## Neon on Vercel

- Runtime uses the **pooled** connection (`-pooler` host, PgBouncer) through `@prisma/adapter-pg` with `max: 1` per function instance.
- Migrations use the **direct** connection (`DIRECT_URL`).
- The Prisma client is Rust-free (`engineType = "client"`), so no native query engine is shipped to Vercel.
