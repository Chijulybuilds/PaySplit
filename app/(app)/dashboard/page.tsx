import type { Metadata } from "next";
import Link from "next/link";
import { AllocationBar, type Segment } from "@/components/app/allocation-bar";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { RunCycleButton } from "@/components/app/run-cycle-button";
import { SavingsChart } from "@/components/app/savings-chart";
import { Amount } from "@/components/ui/amount";
import { buttonStyles } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { bpsToPercent } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { requireUser } from "@/server/auth/session";
import { getDashboardData } from "@/server/db/queries";

export const metadata: Metadata = { title: "Overview" };

export default async function DashboardPage() {
  const user = await requireUser();
  const { user: u, rule, cycles, ledger, pendingIncome, openTransfers, savingsSeries } =
    await getDashboardData(user.id);

  const last = cycles[0];
  const segments: Segment[] = last
    ? [
        { label: "Savings", kobo: last.savingsKobo, tone: "amber" },
        {
          label: "Transfers",
          kobo: last.transfers.filter((t) => t.status !== "REVERSED").reduce((s, t) => s + t.amountKobo, 0),
          tone: "stream",
        },
        { label: "Stays in wallet", kobo: last.unallocatedKobo, tone: "mute" },
      ]
    : [];

  const chartPoints = savingsSeries.map((p) => ({
    label: formatDate(p.createdAt, false),
    kobo: p.balanceAfterKobo,
  }));

  return (
    <>
      <PageHeader
        title={`Hello, ${u.name.split(" ")[0]}`}
        description="Here is where your money stands."
        actions={<RunCycleButton />}
      />

      {(pendingIncome > 0 || openTransfers > 0) && (
        <div role="status" className="mb-6 rounded-lg border border-amber/40 bg-amber/10 px-4 py-3 text-sm text-amber">
          {pendingIncome > 0 && `${pendingIncome} salary payment${pendingIncome > 1 ? "s are" : " is"} waiting to be split. `}
          {openTransfers > 0 && `${openTransfers} transfer${openTransfers > 1 ? "s need" : " needs"} attention. `}
          <Link href="/transactions" className="font-medium underline underline-offset-4">
            Review
          </Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-line bg-ink-2 p-5">
          <p className="text-sm text-mute">Savings</p>
          <p className="mt-1 text-3xl font-semibold text-amber">
            <Amount kobo={u.savingsKobo} />
          </p>
        </div>
        <div className="rounded-xl border border-line bg-ink-2 p-5">
          <p className="text-sm text-mute">In your wallet</p>
          <p className="mt-1 text-3xl font-semibold">
            <Amount kobo={u.walletKobo} />
          </p>
        </div>
      </div>

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-line p-5">
          <h2 className="text-lg font-semibold">Your rule</h2>
          {rule ? (
            <>
              <p className="mt-1 text-sm text-mute">
                {rule.name} · runs on day {rule.payDay}
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                {rule.items.map((i) => (
                  <li key={i.id} className="flex items-baseline justify-between gap-3">
                    <span>{i.label}</span>
                    <span className="tabular text-mute">
                      {i.mode === "PERCENT" && i.valueBps != null && `${bpsToPercent(i.valueBps)}%`}
                      {i.mode === "FIXED" && i.amountKobo != null && <Amount kobo={i.amountKobo} compact />}
                      {i.mode === "REMAINDER" && "the rest"}
                    </span>
                  </li>
                ))}
              </ul>
              <Link href="/rules" className={buttonStyles("secondary", "sm", "mt-5")}>
                Edit rule
              </Link>
            </>
          ) : (
            <EmptyState
              title="No rule yet"
              body="Create a rule to decide how each salary is divided."
              action={
                <Link href="/rules" className={buttonStyles("primary", "md")}>
                  Create a rule
                </Link>
              }
            />
          )}
        </div>

        <div className="rounded-xl border border-line p-5">
          <h2 className="text-lg font-semibold">Latest salary</h2>
          {last ? (
            <>
              <div className="mt-1 flex items-baseline justify-between gap-3">
                <p className="text-sm text-mute">{formatDate(last.createdAt)}</p>
                <StatusBadge status={last.status} />
              </div>
              <p className="mt-3 text-2xl font-semibold">
                <Amount kobo={last.incomeKobo} />
              </p>
              <div className="mt-4">
                <AllocationBar segments={segments} />
              </div>
              <ul className="mt-4 space-y-2 text-sm">
                {last.transfers.map((t) => (
                  <li key={t.id} className="flex items-baseline justify-between gap-3">
                    <span>{t.recipientLabel}</span>
                    <span className="flex items-center gap-2">
                      <Amount kobo={t.amountKobo} className="text-mute" />
                      <StatusBadge status={t.status} />
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <EmptyState
              title="No salary split yet"
              body="Simulate a salary to see your rule in action."
              action={
                <Link href="/simulate" className={buttonStyles("primary", "md")}>
                  Add a salary
                </Link>
              }
            />
          )}
        </div>
      </section>

      {chartPoints.length > 1 && (
        <section className="mt-6 rounded-xl border border-line p-5">
          <h2 className="mb-2 text-lg font-semibold">Savings over time</h2>
          <SavingsChart points={chartPoints} />
        </section>
      )}

      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent activity</h2>
          <Link href="/transactions" className="text-sm text-mute underline underline-offset-4 hover:text-paper">
            See all
          </Link>
        </div>
        {ledger.length === 0 ? (
          <p className="text-mute">Nothing yet. Activity appears here as soon as money moves.</p>
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line">
            {ledger.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <span className="min-w-0 truncate">{e.description}</span>
                <span className={`tabular shrink-0 ${e.direction === "CREDIT" ? "text-ok" : "text-mute"}`}>
                  {e.direction === "CREDIT" ? "+" : "−"}
                  <Amount kobo={e.amountKobo} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
