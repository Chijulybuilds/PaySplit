# Tool choices

| Area | Choice | Why |
|---|---|---|
| Language | **TypeScript** everywhere | One language and shared types (rules, schemas, money helpers) across browser and server. Catches money-handling mistakes at compile time. |
| Framework | **Next.js (App Router) + React** | Frontend and backend in one deployable unit with zero CORS, and first-class Vercel support. Server Components keep money data on the server. |
| Runtime | **Node.js** | Needed for Prisma and `node:crypto` (webhook signatures). Route handlers pin `runtime = "nodejs"`. |
| Styling | **Tailwind CSS v4** | Design tokens as CSS variables, small output, fast iteration. |
| Motion | **Motion** (`motion/react`) | The hero salary-splitting sequence, animated rule list, and counters. Honours `prefers-reduced-motion` through `MotionConfig`. |
| Database | **PostgreSQL on Neon** | Relational data with strong constraints. Unique keys are what make the cycle idempotent. Free tier, serverless-friendly pooling, and database branches for tests. |
| ORM | **Prisma** (Rust-free client + `pg` adapter) | Typed queries and migrations; smaller serverless bundle with no native engine. |
| Auth | **Better Auth** | Stores users and sessions in the same Neon database, supports "Continue with Google" and email/password, no extra auth service. |
| Payments | **HePaid sandbox** (default), **Paystack test mode** (optional) | HePaid is the gateway provided in the brief and offers dedicated (virtual) accounts, name enquiry, idempotent transfers and signed webhooks, all free in test mode. Paystack is kept behind the same `PaymentProvider` interface as an alternative, chosen with one environment variable. A mock provider exists for CI only. |
| Validation | **Zod** | One schema validates the form in the browser and the action on the server. |
| Forms | **React Hook Form** | Dynamic rule builder with a field array and a live preview. |
| Charts | **Recharts** | Savings-over-time chart. |
| Unit tests | **Vitest** | Fast tests for the split engine, money parsing, rule parsing and webhook signatures. |
| E2E tests | **Playwright** | Real-browser happy path: sign up → recipients → rule → salary → ledger → refund. |
| CI | **GitHub Actions** | Typecheck, unit tests and build on every push. |
| Hosting | **Vercel** | Free host with serverless functions and cron. |
| Package manager | **pnpm** | Fast, strict dependency resolution. |
| KYC | **Dojah** (sandbox) | Suggested by the brief; NIN/BVN lookup plus selfie liveness and face match in one vendor. Behind a small provider interface so tests use a mock. |
| Email | **Nodemailer + ZeptoMail SMTP** | The SMTP relay supplied with the brief; no extra SDK. |
| Typeface | **Inter** (`@fontsource-variable/inter`) | The font in the Figma style guide, self-hosted so no third-party request. |
| Charts | **Recharts** + a plain SVG donut | The cash-flow bars need tooltips and axes; the donut is simple enough to stay dependency-free. |

