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
          <Link href="/" aria-label="PaySplit home" className="text-xl font-bold tracking-tight">Pay<span className="text-blue-100">Split</span></Link>
          <nav className="flex items-center gap-2" aria-label="Main">
            <Link href="/login" className="rounded-full px-4 py-2 text-sm font-semibold text-white/90 transition hover:bg-white/10">Sign in</Link>
            <Link href="/signup" className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#3158d4] shadow-lg shadow-blue-950/15 transition hover:-translate-y-0.5">Get started</Link>
          </nav>
        </header>

        <div className="mx-auto grid min-h-[650px] max-w-6xl items-center gap-2 px-5 pb-16 pt-8 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:pb-20 lg:pt-0">
          <div className="relative z-10 max-w-xl pb-8 text-center lg:pb-20 lg:text-left">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-blue-50"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Paydays, made simpler</p>
            <h1 className="text-balance text-[clamp(3rem,6vw,5.6rem)] font-semibold leading-[0.98] tracking-[-0.055em]">Your salary,<br className="hidden sm:block" /> already divided.</h1>
            <p className="mx-auto mt-6 max-w-lg text-base leading-7 text-blue-50/90 sm:text-lg lg:mx-0">Set your rules once. When payday comes, PaySplit sends money to savings and to the people who count on you.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
              <Link href="/signup" className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#3158d4] shadow-xl shadow-blue-950/20 transition hover:-translate-y-0.5">Start splitting <span aria-hidden="true">→</span></Link>
              <a href="#how" className="rounded-full border border-white/35 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10">See how it works</a>
            </div>
            <p className="mt-5 text-xs text-blue-100/80">A simple, secure way to make every payday count.</p>
          </div>

          <div className="phone-stage relative mx-auto h-[470px] w-full max-w-[570px] sm:h-[560px] lg:h-[620px]" aria-label="Preview of the PaySplit mobile app">
            <div className="phone-glow absolute left-1/2 top-1/2 h-[70%] w-[74%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-300/30 blur-3xl" />
            <div className="phone phone-left absolute left-[7%] top-[13%] z-10 h-[420px] w-[218px] sm:left-[10%] sm:h-[500px] sm:w-[255px]">
              <div className="phone-screen bg-white text-slate-900">
                <div className="phone-status"><span>9:41</span><span>● ᯤ ▰</span></div>
                <div className="phone-account bg-[#4169e8] px-5 pb-7 pt-5 text-white">
                  <div className="flex items-center gap-2.5"><div className="grid h-9 w-9 place-items-center rounded-full bg-blue-200 text-sm font-bold text-blue-900">A</div><div><p className="text-[10px] text-blue-100">Good morning 👋</p><p className="text-xs font-semibold">Alex Morgan</p></div><span className="ml-auto grid h-8 w-8 place-items-center rounded-full border border-white/30 text-xs">♧</span></div>
                  <p className="mt-6 text-[10px] text-blue-100">Available balance</p><p className="mt-1 text-[26px] font-semibold tracking-tight">₦ 780,000<span className="text-base">.00</span></p>
                </div>
                <div className="px-4 py-4">
                  <div className="flex items-center justify-between"><p className="text-[11px] font-semibold">Your payday plan</p><span className="text-[9px] text-blue-600">Edit</span></div>
                  <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50/70 p-3"><div className="flex items-center justify-between text-[9px]"><span className="font-medium">Monthly salary</span><span className="font-semibold">₦780,000</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-blue-100"><div className="h-full w-[76%] rounded-full bg-[#4169e8]" /></div><div className="mt-2 flex justify-between text-[8px] text-slate-500"><span>76% allocated</span><span>₦187,000 left</span></div></div>
                  <p className="mt-4 text-[10px] font-semibold">Split destinations</p>
                  <div className="mt-2 space-y-2">
                    {[{ icon: "↗", name: "Mum", sub: "GTBank ·· 4821", amount: "₦100,000" }, { icon: "◉", name: "Savings", sub: "Your savings pot", amount: "₦200,000" }, { icon: "♡", name: "Giving", sub: "10% of payday", amount: "₦78,000" }].map((item) => <div key={item.name} className="flex items-center gap-2 rounded-lg border border-slate-100 px-2.5 py-2"><span className="grid h-7 w-7 place-items-center rounded-lg bg-blue-50 text-xs text-blue-600">{item.icon}</span><span className="min-w-0 flex-1"><span className="block text-[9px] font-semibold">{item.name}</span><span className="block text-[8px] text-slate-400">{item.sub}</span></span><span className="text-[8px] font-semibold">{item.amount}</span></div>)}
                  </div>
                  <div className="mt-4 rounded-lg bg-emerald-50 px-3 py-2.5"><p className="text-[9px] font-semibold text-emerald-800">✓ You’re ready for payday</p><p className="mt-0.5 text-[8px] text-emerald-700">Your plan runs automatically</p></div>
                </div>
                <div className="phone-tabbar"><span>⌂<small>Home</small></span><span>⇄<small>Activity</small></span><span>◎<small>Plan</small></span><span>◯<small>Profile</small></span></div>
              </div>
            </div>
            <div className="phone phone-right absolute right-[5%] top-[7%] h-[440px] w-[228px] sm:right-[7%] sm:top-[6%] sm:h-[520px] sm:w-[270px]">
              <div className="phone-screen flex flex-col items-center justify-center bg-[#4169e8] text-white"><div className="phone-island" /><div className="text-center"><span className="block text-[44px] font-semibold leading-[0.78] tracking-[-0.08em]">Pay</span><span className="mt-1 block text-[44px] font-semibold leading-[0.78] tracking-[-0.08em]">Split</span><span className="mx-auto mt-5 block h-1 w-8 rounded-full bg-white/70" /></div><p className="absolute bottom-12 text-[9px] tracking-[0.18em] text-blue-100">PAYDAY, IN GOOD HANDS</p></div>
            </div>
            <div className="absolute bottom-[3%] left-1/2 z-20 -translate-x-1/2 rounded-full border border-white/20 bg-white/15 px-4 py-2 text-[10px] font-medium text-white shadow-lg backdrop-blur-md">Every kobo has a place <span className="ml-1 text-blue-100">✦</span></div>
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
          <p>This is a demo build on Paystack test mode. No real money moves.</p>
        </div>
      </footer>
    </div>
  );
}
