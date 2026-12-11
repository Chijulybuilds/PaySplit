import Link from "next/link";
import { Steps } from "@/components/landing/steps";
import { buttonStyles } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";

const LEDGER = [
  { what: "Salary received", change: "+₦600,000", balance: "₦600,000", tone: "text-ok" },
  { what: "Moved to savings", change: "−₦200,000", balance: "₦400,000", tone: "text-amber" },
  { what: "Transfer to Mum", change: "−₦100,000", balance: "₦300,000", tone: "text-stream" },
  { what: "Transfer to Brother", change: "−₦50,000", balance: "₦250,000", tone: "text-stream" },
  { what: "Transfer to Church, 10%", change: "−₦60,000", balance: "₦190,000", tone: "text-stream" },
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
    <div className="overflow-x-clip bg-white text-slate-950">
      <section className="pay-hero relative isolate overflow-hidden bg-[#4169e8] text-white">
        <div className="pay-hero-pattern pointer-events-none absolute inset-0 -z-10" />
        <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" className="text-xl font-bold tracking-tight text-white">PaySplit</Link>
          <nav className="flex items-center gap-2" aria-label="Main">
            <Link href="/login" className="rounded-full px-4 py-2 text-sm font-semibold text-white/90 hover:bg-white/10">Sign in</Link>
            <Link href="/signup" className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#3158d4]">Get started</Link>
          </nav>
        </header>

        <section className="mx-auto grid min-h-[650px] max-w-6xl items-center gap-2 px-5 pb-16 pt-8 sm:px-8 lg:grid-cols-[.9fr_1.1fr] lg:pt-0">
          <div className="relative z-10 max-w-xl pb-8 text-center lg:pb-20 lg:text-left">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[.16em] text-blue-100">Paydays, made simpler</p>
            <h1 className="text-balance text-[clamp(3rem,6vw,5.6rem)] font-semibold leading-[.98] tracking-[-.055em]">Your salary,<br className="hidden sm:block" /> already divided.</h1>
            <p className="mx-auto mt-6 max-w-lg text-base leading-7 text-blue-50/90 sm:text-lg lg:mx-0">Set your rules once. When payday comes, PaySplit sends money to savings and to the people who count on you.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
              <Link href="/signup" className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#3158d4]">Start splitting →</Link>
              <a href="#how" className="rounded-full border border-white/40 px-6 py-3 text-sm font-semibold text-white">See how it works</a>
            </div>
          </div>
          <div className="phone-stage relative mx-auto h-[470px] w-full max-w-[570px] sm:h-[560px] lg:h-[620px]" aria-label="PaySplit app preview">
            <div className="absolute left-[7%] top-[13%] z-10 h-[420px] w-[218px] phone phone-left sm:left-[10%] sm:h-[500px] sm:w-[255px]">
              <div className="phone-screen bg-white text-slate-900">
                <div className="phone-status"><span>9:41</span><span>● ᯤ ▰</span></div>
                <div className="phone-account bg-[#4169e8] px-5 pb-7 pt-5 text-white">
                  <p className="text-[10px] text-blue-100">Good morning 👋</p><p className="mt-1 text-xs font-semibold">Alex Morgan</p>
                  <p className="mt-6 text-[10px] text-blue-100">Available balance</p><p className="text-[26px] font-semibold">₦780,000.00</p>
                </div>
                <div className="px-4 py-4"><p className="text-[11px] font-semibold">Your payday plan</p><div className="mt-3 h-2 rounded-full bg-blue-100"><div className="h-full w-3/4 rounded-full bg-[#4169e8]" /></div><p className="mt-4 text-[10px] font-semibold">Split destinations</p>
                  {[["Mum", "₦100,000"], ["Savings", "₦200,000"], ["Giving", "₦78,000"]].map(([name, amount]) => <div key={name} className="mt-2 flex justify-between rounded-lg border border-slate-100 px-2.5 py-2 text-[9px]"><span>{name}</span><strong>{amount}</strong></div>)}
                </div><div className="phone-tabbar"><span>⌂<small>Home</small></span><span>⇄<small>Activity</small></span><span>◎<small>Plan</small></span><span>◯<small>Profile</small></span></div>
              </div>
            </div>
            <div className="absolute right-[5%] top-[7%] h-[440px] w-[228px] phone phone-right sm:right-[7%] sm:h-[520px] sm:w-[270px]">
              <div className="phone-screen relative grid place-items-center bg-[#4169e8] text-white"><div className="phone-island" /><div className="text-center text-[44px] font-semibold leading-[.8] tracking-[-.08em]">Pay<br />Split</div></div>
            </div>
          </div>
        </section>
      </section>

      <main>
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

        <section className="border-t border-white/20 bg-[#4169e8] text-white">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 md:py-28">
            <h2 className="text-balance max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Built so money moves exactly once.
            </h2>
            <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-12">
              {GUARANTEES.map((g) => (
                <div key={g.title}>
                  <h3 className="text-lg font-semibold">{g.title}</h3>
                  <p className="mt-2 leading-relaxed text-blue-50/85">{g.body}</p>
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
          <p>Demo build on Paystack test mode. No real money moves.</p>
        </div>
      </footer>
    </div>
  );
}
