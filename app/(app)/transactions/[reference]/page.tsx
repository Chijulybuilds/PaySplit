import { notFound } from "next/navigation";
import { PageHeader } from "@/components/app/page-header";
import { PrintButton } from "@/components/app/print-button";
import { Panel } from "@/components/app/panel";
import { TransferActions } from "@/components/app/transfer-actions";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDateTime } from "@/lib/dates";
import { formatNaira } from "@/lib/money";
import { requireUser } from "@/server/auth/session";
import { getReceipt } from "@/server/db/queries";

export const metadata = { title: "Receipt" };

export default async function ReceiptPage({ params }: { params: Promise<{ reference: string }> }) {
  const user = await requireUser();
  const { reference } = await params;
  if (!/^[A-Za-z0-9._:-]{1,100}$/.test(reference)) notFound();
  const data = await getReceipt(user.id, reference);
  if (!data) notFound();
  const { entry, user: owner } = data;

  const t = entry.transfer;
  const status = !t ? "SUCCESS" : t.status === "SUCCESS" ? "SUCCESS" : t.status === "FAILED" ? "FAILED" : t.status === "REVERSED" ? "REVERSED" : "PENDING";
  const credit = entry.direction === "CREDIT";

  const rows: [string, React.ReactNode][] = [
    ["Reference", entry.reference],
    ["Date", formatDateTime(entry.createdAt)],
    ["Type", entry.category ?? entry.kind],
    [credit ? "From" : "To", entry.counterparty ?? "—"],
    ...(t?.recipient ? ([["Beneficiary account", `${t.recipientAccountName} · ${t.recipient.accountNumber}`]] as [string, React.ReactNode][]) : []),
    ...(entry.wallet ? ([["Wallet", entry.wallet.name]] as [string, React.ReactNode][]) : []),
    ["Description", entry.description],
    ["Balance after", formatNaira(entry.balanceAfterKobo)],
    ...(t ? ([["Provider reference", t.providerRef ?? "—"], ["Attempts", String(t.attempts)]] as [string, React.ReactNode][]) : []),
  ];

  return (
    <>
      <PageHeader
        title="Receipt"
        crumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Transactions", href: "/transactions" }, { label: entry.reference }]}
        actions={<PrintButton />}
      />
      <Panel className="mx-auto max-w-2xl">
        <article className="rounded-3xl bg-white p-6 sm:p-8" aria-label="Receipt">
          <p className="text-sm text-subtle">{credit ? "Amount received" : "Amount sent"}</p>
          <p className="tabular mt-1 text-4xl font-semibold tracking-tight">{formatNaira(entry.amountKobo)}</p>
          <div className="mt-3"><StatusBadge status={status} /></div>
          {t?.failureReason && <p className="mt-3 rounded-xl bg-red/10 p-3 text-sm text-red-text">{t.failureReason}</p>}
          <dl className="mt-6 divide-y divide-hair/70 text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 py-3">
                <dt className="text-subtle">{k}</dt>
                <dd className="break-all text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-xs text-subtle">
            Issued to {owner.name}. This receipt is generated from PaySplit&apos;s ledger and is not a bank statement.
          </p>
          {t && (t.status === "FAILED") && <div className="no-print mt-5"><TransferActions transferId={t.id} /></div>}
        </article>
      </Panel>
    </>
  );
}
