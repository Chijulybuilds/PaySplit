import Link from "next/link";
import Image from "next/image";
import { Steps } from "@/components/landing/steps";
import { buttonStyles } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";

const LEDGER = [
  { what: "Salary received", change: "+₦600,000", balance: "₦600,000", tone: "text-green" },
  { what: "Moved to savings", change: "−₦200,000", balance: "₦400,000", tone: "text-brand-300" },
  { what: "Transfer to Mum", change: "−₦100,000", balance: "₦300,000", tone: "text-brand-400" },
  { what: "Transfer to Brother", change: "−₦50,000", balance: "₦250,000", tone: "text-brand-400" },
  { what: "Transfer to Church, 10%", change: "−₦60,000", balance: "₦190,000", tone: "text-brand-400" },
];

const GUARANTEES = [
  {
    title: "A salary is split once",
    body: "Each payment is tied to one cycle. A repeated webhook, a double click or a retry cannot split it twice.",
  },
  {
    title: "One failure stays small",
    body: "Every transfer is sent on its own. If Mum's bank is down, your savings and your brother's transfer still go through.",
  },
  {
    title: "History is never rewritten",
    body: "Each cycle keeps the rule it ran with. Edit your rule next month and last month's record stays exactly as it was.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh overflow-x-clip bg-ink text-paper">
      <header className="mx-auto flex max-w-[1440px] items-center justify-between border-b border-white/10 px-5 py-4 sm:px-8 lg:px-12">
        <Logo />
        <nav className="hidden items-center gap-9 text-sm text-white/80 md:flex" aria-label="Main">
          <a href="#about" className="transition hover:text-white">About PaySplit</a>
          <a href="#how" className="transition hover:text-white">Blog</a>
          <a href="mailto:hello@paysplit.app" className="transition hover:text-white">Contact</a>
        </nav>
        <nav className="flex items-center gap-3 sm:gap-6" aria-label="Account">
          <Link href="/login" className="px-2 py-2 text-sm text-white/90 transition hover:text-white">Login <span aria-hidden="true">→</span></Link>
          <Link href="/signup" className="rounded-xl bg-sky-400 px-4 py-3 text-sm font-medium text-white transition hover:bg-sky-300 sm:px-5">Get Started <span aria-hidden="true">→</span></Link>
        </nav>
      </header>

      <main>
        <section id="about" className="relative isolate mx-auto flex min-h-[calc(100svh-73px)] max-w-[1440px] items-center overflow-hidden px-5 py-12 sm:px-8 lg:px-12 lg:py-16">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_12%_100%,rgba(0,119,190,.3),transparent_48%),radial-gradient(ellipse_at_78%_45%,rgba(12,49,71,.42),transparent_54%)]" />
          <div className="grid w-full items-center gap-10 lg:grid-cols-[.85fr_1.35fr] lg:gap-5">
            <div className="relative z-10 pb-4 lg:pb-10">
              <p className="mb-5 text-xs font-semibold uppercase tracking-[.22em] text-sky-300">Paydays, made simpler</p>
              <h1 className="text-balance max-w-[590px] text-[clamp(2.8rem,6vw,5.25rem)] font-normal leading-[.98] tracking-[-.04em]">
                We automate salary partitions that ignite financial clarity.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
                Set your rules once. When payday comes, PaySplit sends money to savings and to the people who count on you.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/signup" className={buttonStyles("primary", "lg")}>Start splitting →</Link>
                <a href="#how" className={buttonStyles("secondary", "lg")}>See how it works</a>
              </div>
            </div>

            <div className="relative mx-auto aspect-[1.647] w-full max-w-[850px] lg:scale-[1.1] lg:translate-x-8">
              <div className="absolute inset-x-[18%] top-0 h-[90%]">
                <Image src="/landing/dashboard-screen.webp" alt="PaySplit dashboard shown on a laptop" fill sizes="(max-width: 1024px) 90vw, 60vw" className="object-fill" priority />
              </div>
              <Image src="/landing/macbook-frame.webp" alt="" fill sizes="(max-width: 1024px) 90vw, 60vw" className="pointer-events-none z-10 object-contain" priority />
              <div aria-hidden="true" className="absolute inset-x-[8%] bottom-0 -z-10 h-1/3 rounded-full bg-sky-500/20 blur-3xl" />
            </div>
          </div>
        </section>

        <section id="how" className="border-t border-line bg-ink-2/50">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 md:py-28">
            <h2 className="text-balance max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Three steps, then it runs on its own.
            </h2>
            <div className="mt-14">
              <Steps />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 md:py-28">
          <div className="grid gap-12 md:grid-cols-[1fr_1.2fr] md:items-start md:gap-16">
            <div>
              <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
                Every kobo accounted for.
              </h2>
              <p className="mt-4 max-w-md leading-relaxed text-mute">
                Each cycle leaves a trail of entries, each with the balance after it. Entries are only
                ever added. A refund after a failed transfer is its own line, never an edit.
              </p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[30rem] text-left text-sm">
                <caption className="sr-only">Example ledger for a ₦600,000 salary</caption>
                <thead className="border-b border-line bg-ink-2 text-mute">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Entry</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Amount</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Balance after</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {LEDGER.map((row) => (
                    <tr key={row.what}>
                      <td className="px-4 py-3.5">{row.what}</td>
                      <td className={`tabular px-4 py-3.5 text-right ${row.tone}`}>{row.change}</td>
                      <td className="tabular px-4 py-3.5 text-right text-mute">{row.balance}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 md:py-28">
            <h2 className="text-balance max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Built so money moves exactly once.
            </h2>
            <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-12">
              {GUARANTEES.map((g) => (
                <div key={g.title}>
                  <h3 className="text-lg font-semibold">{g.title}</h3>
                  <p className="mt-2 leading-relaxed text-mute">{g.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-line bg-ink-2/50">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-20 sm:px-8 md:flex-row md:items-center md:justify-between md:py-24">
            <h2 className="text-balance max-w-lg text-3xl font-semibold tracking-tight sm:text-4xl">
              Set the rules once. Let payday do the rest.
            </h2>
            <Link href="/signup" className={buttonStyles("primary", "lg")}>
              Create your account
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-sm text-mute sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Logo className="opacity-80" />
          <nav aria-label="Legal" className="flex gap-5">
            <Link href="/privacy" className="underline underline-offset-4 hover:text-paper">
              Privacy policy
            </Link>
            <Link href="/terms" className="underline underline-offset-4 hover:text-paper">
              Terms of service
            </Link>
          </nav>
          <p>Demo build on payment sandboxes (test mode). No real money moves.</p>
        </div>
      </footer>
    </div>
  );
}
