import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { RunCycleButton } from "@/components/app/run-cycle-button";
import { TransferActions } from "@/components/app/transfer-actions";
import { Amount } from "@/components/ui/amount";
import { buttonStyles } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate } from "@/lib/utils";
import { requireUser } from "@/server/auth/session";
import { getCycles, getLedger } from "@/server/db/queries";

export const metadata: Metadata = { title: "Transactions" };

export default async function TransactionsPage() {
  const user = await requireUser();
  const [cycles, ledger] = await Promise.all([getCycles(user.id), getLedger(user.id)]);

  return (
    <>
      <PageHeader
        title="Transactions"
        description="Every salary that was split, and every movement of money behind it."
        actions={<RunCycleButton />}
      />

      <h2 className="mb-3 text-lg font-semibold">Pay cycles</h2>
      {cycles.length === 0 ? (
        <EmptyState
          title="No cycles yet"
          body="Once a salary is split, each cycle and its transfers show up here."
          action={
            <Link href="/simulate" className={buttonStyles("primary", "md")}>
              Add a salary
            </Link>
          }
        />
      ) : (
        <ul className="space-y-4">
          {cycles.map((c) => (
            <li key={c.id} className="rounded-xl border border-line">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
                <div>
                  <p className="font-medium">
                    <Amount kobo={c.incomeKobo} />
                  </p>
                  <p className="text-sm text-mute">
                    {formatDate(c.createdAt)} · {c.incomeEvent.source === "SIMULATED" ? "Simulated" : "Paystack"}
                  </p>
                </div>
                <StatusBadge status={c.status} />
              </div>
              <ul className="divide-y divide-line text-sm">
                {c.savingsKobo > 0 && (
                  <li className="flex items-center justify-between gap-3 px-4 py-3">
                    <span>Savings</span>
                    <span className="flex items-center gap-3">
                      <Amount kobo={c.savingsKobo} className="text-amber" />
                      <StatusBadge status="SUCCESS" />
                    </span>
                  </li>
                )}
                {c.transfers.map((t) => (
                  <li key={t.id} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p>{t.recipientLabel}</p>
                        <p className="truncate text-mute">{t.recipientAccountName}</p>
                      </div>
                      <span className="flex shrink-0 items-center gap-3">
                        <Amount kobo={t.amountKobo} />
                        <StatusBadge status={t.status} />
                      </span>
                    </div>
                    {t.status === "FAILED" && (
                      <div className="mt-2 space-y-2">
                        {t.failureReason && <p className="text-bad">{t.failureReason}</p>}
                        <TransferActions transferId={t.id} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mb-3 mt-12 text-lg font-semibold">Ledger</h2>
      {ledger.length === 0 ? (
        <p className="text-mute">No entries yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="border-b border-line bg-ink-2 text-mute">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">When</th>
                <th scope="col" className="px-4 py-3 font-medium">Entry</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Amount</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Balance after</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {ledger.map((e) => (
                <tr key={e.id}>
                  <td className="whitespace-nowrap px-4 py-3 text-mute">{formatDate(e.createdAt)}</td>
                  <td className="px-4 py-3">
                    {e.description}
                    <span className="ml-2 text-xs text-mute">{e.account === "SAVINGS" ? "Savings" : "Wallet"}</span>
                  </td>
                  <td className={`tabular px-4 py-3 text-right ${e.direction === "CREDIT" ? "text-ok" : "text-mute"}`}>
                    {e.direction === "CREDIT" ? "+" : "−"}
                    <Amount kobo={e.amountKobo} />
                  </td>
                  <td className="px-4 py-3 text-right text-mute">
                    <Amount kobo={e.balanceAfterKobo} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
