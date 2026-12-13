import { ArrowRight, Download, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { ActivityTable } from "@/components/app/activity-table";
import { CopyButton } from "@/components/app/copy-button";
import { EmptyState, Panel, TintCard } from "@/components/app/panel";
import { RunSplitButton } from "@/components/app/run-split-button";
import { WalletDialogButton } from "@/components/wallets/wallet-dialogs";
import { CashFlowChart } from "@/components/charts/cash-flow-chart";
import { Donut } from "@/components/charts/donut";
import { buttonStyles } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDay } from "@/lib/dates";
import { formatNaira } from "@/lib/money";
import { requireUser } from "@/server/auth/session";
import { getDashboard } from "@/server/db/queries";

export const metadata = { title: "Dashboard" };

const TINTS: Record<string, string> = {
  Vacation: "bg-green/10",
  Emergency: "bg-orange/10",
  Investment: "bg-[#efe9fb]",
  Rent: "bg-brand-50",
  Education: "bg-brand-50",
  General: "bg-gray-50",
};

export default async function DashboardPage() {
  const session = await requireUser();
  const d = await getDashboard(session.id);
  const verified = d.user.kycStatus === "VERIFIED";
  const first = d.user.name.split(" ")[0];

  return (
    <div className="space-y-5">
      <section className="rounded-[28px] bg-ink-2 p-6 text-paper sm:p-8" style={{ backgroundImage: "radial-gradient(60% 120% at 100% 0%, rgba(51,167,245,.28), transparent 60%)" }}>
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <h1 className="text-2xl font-medium tracking-tight sm:text-3xl">Good day, {first}</h1>
            <p className="mt-2 max-w-md text-sm text-mute">
              {d.pendingIncome > 0
                ? `${d.pendingIncome} deposit${d.pendingIncome > 1 ? "s are" : " is"} waiting to be split.`
                : d.ruleCount === 0
                  ? "Add your first split rule and your next salary routes itself."
                  : "Your split rules are active. Nothing needs your attention."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="/api/statements" className={buttonStyles("secondary", "md")}>
              <Download className="size-4" aria-hidden="true" /> Export
            </a>
            <WalletDialogButton>Create wallet</WalletDialogButton>
          </div>
        </div>
      </section>

      {!verified && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange/40 bg-orange/10 p-4 text-sm">
          <p className="flex items-center gap-2 text-fg">
            <ShieldCheck className="size-5 text-orange-text" aria-hidden="true" />
            You can set up rules now, but money only leaves your account after you verify your identity.
          </p>
          <Link href="/kyc" className={buttonStyles("primary", "sm")}>Verify identity</Link>
        </div>
      )}

      <Panel>
        <div className="grid gap-3 lg:grid-cols-[1.2fr_1fr_1fr_1fr]">
          <TintCard className="lg:row-span-1">
            <p className="text-sm text-subtle">Salary account balance</p>
            <p className="tabular mt-2 text-3xl font-semibold tracking-tight">{formatNaira(d.user.walletKobo)}</p>
            {d.user.virtualAccountNumber ? (
              <p className="mt-3 flex items-center text-sm text-subtle">
                {d.user.virtualAccountBank} · <span className="tabular ml-1 text-fg">{d.user.virtualAccountNumber}</span>
                <CopyButton value={d.user.virtualAccountNumber} label="Copy account number" />
              </p>
            ) : (
              <p className="mt-3 text-sm text-subtle">No dedicated account yet.</p>
            )}
            <Link href="/account" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-strong hover:underline">
              View account details <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </TintCard>
          <TintCard>
            <p className="text-sm text-subtle">Split allocation</p>
            <p className="tabular mt-2 text-2xl font-semibold">{d.allocatedKobo != null ? formatNaira(d.allocatedKobo) : "—"}</p>
            <p className="mt-2 text-sm text-subtle">{d.ruleCount} active rule{d.ruleCount === 1 ? "" : "s"}{d.baseline ? ` of ${formatNaira(d.baseline)} salary` : ""}</p>
          </TintCard>
          <TintCard>
            <p className="text-sm text-subtle">Total in wallets</p>
            <p className="tabular mt-2 text-2xl font-semibold">{formatNaira(d.totalInWallets)}</p>
            <p className="mt-2 text-sm text-subtle">{d.wallets.length} wallet{d.wallets.length === 1 ? "" : "s"}</p>
          </TintCard>
          <TintCard>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-subtle">Expected next split run</p>
              <StatusBadge status={d.fundAvailable ? "AVAILABLE" : "UNAVAILABLE"} label={d.fundAvailable ? "Funds available" : "Funds unavailable"} />
            </div>
            <p className="mt-2 text-2xl font-semibold">{d.nextRun ? formatDay(d.nextRun) : "Not set"}</p>
            <div className="mt-2 flex items-center gap-3 text-sm">
              {d.nextRun ? <span className="text-subtle">Payday, day {d.user.paydayDom}</span> : <Link href="/settings" className="text-brand-strong hover:underline">Set your payday</Link>}
            </div>
          </TintCard>
        </div>
      </Panel>

      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Panel>
          <h2 className="px-2 pt-2 text-lg font-medium">Salary allocation &amp; split cash flow</h2>
          <div className="p-2"><CashFlowChart data={d.flow} /></div>
        </Panel>
        <Panel>
          <h2 className="px-2 pt-2 text-lg font-medium">Salary partition</h2>
          <div className="p-4"><Donut wallets={d.planned.wallets} beneficiaries={d.planned.beneficiaries} baseline={d.baseline} /></div>
          <div className="px-4 pb-3"><RunSplitButton /></div>
        </Panel>
      </div>

      <Panel>
        <div className="flex items-center justify-between px-2 pt-2">
          <h2 className="text-lg font-medium">Recent activity &amp; splits</h2>
          <Link href="/transactions" className="text-sm font-medium text-brand-strong hover:underline">See all</Link>
        </div>
        <div className="mt-2">
          <ActivityTable rows={d.activity} emptyAction={<Link href="/account" className={buttonStyles("primary", "md")}>Make a test deposit</Link>} />
        </div>
      </Panel>

      <Panel>
        <div className="flex items-center justify-between px-2 pt-2">
          <h2 className="text-lg font-medium">Wallets</h2>
          <Link href="/wallets" className="text-sm font-medium text-brand-strong hover:underline">Manage</Link>
        </div>
        {d.wallets.length === 0 ? (
          <EmptyState title="No wallets yet" body="Create a wallet for rent, emergencies or a trip, then point a split rule at it." action={<WalletDialogButton>Create wallet</WalletDialogButton>} />
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {d.wallets.map((w) => (
              <li key={w.id}>
                <Link href={`/wallets/${w.id}`} className={`block rounded-3xl p-5 transition-shadow hover:shadow-md ${TINTS[w.category] ?? "bg-gray-50"}`}>
                  <p className="text-sm text-subtle">{w.name}</p>
                  <p className="tabular mt-1 text-xl font-semibold">{formatNaira(w.balanceKobo)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
