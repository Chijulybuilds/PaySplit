import Link from "next/link";
import type { LedgerKind, LedgerDirection, TransferStatus } from "@prisma/client";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDateTime } from "@/lib/dates";
import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";
import { EmptyState } from "./panel";

export interface ActivityRow {
  id: string;
  reference: string;
  kind: LedgerKind;
  direction: LedgerDirection;
  amountKobo: number;
  description: string;
  counterparty: string | null;
  category: string | null;
  createdAt: Date;
  transfer?: { status: TransferStatus } | null;
}

const KIND_STYLE: Record<string, { chip: string; sign: "+" | "-"; amount: string }> = {
  INCOME: { chip: "bg-green/15 text-green-text", sign: "+", amount: "text-green-text" },
  SPLIT_SAVINGS: { chip: "bg-brand/15 text-brand-700", sign: "-", amount: "text-brand-700" },
  WALLET_MOVE: { chip: "bg-brand/15 text-brand-700", sign: "-", amount: "text-brand-700" },
  SPLIT_TRANSFER: { chip: "bg-red/10 text-red-text", sign: "-", amount: "text-red-text" },
};

function statusOf(r: ActivityRow): string {
  if (!r.transfer) return "SUCCESS";
  if (r.transfer.status === "SUCCESS") return "SUCCESS";
  if (r.transfer.status === "FAILED") return "FAILED";
  if (r.transfer.status === "REVERSED") return "REVERSED";
  return "PENDING";
}

export function ActivityTable({ rows, emptyAction }: { rows: ActivityRow[]; emptyAction?: React.ReactNode }) {
  if (rows.length === 0) {
    return (
      <EmptyState
        title="No activity yet"
        body="When salary arrives and a split runs, every movement of money shows up here with its own reference."
        action={emptyAction}
      />
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] text-left text-sm">
        <caption className="sr-only">Transactions and splits</caption>
        <thead className="text-xs text-subtle">
          <tr>
            <th scope="col" className="px-3 py-2.5 font-medium">Reference</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Destination</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Category</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Date</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
            <th scope="col" className="px-3 py-2.5 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const style = KIND_STYLE[r.kind] ?? KIND_STYLE.INCOME!;
            const sign = r.kind === "TRANSFER_REVERSAL" ? "+" : style.sign;
            const amountClass = r.kind === "TRANSFER_REVERSAL" ? "text-green-text" : style.amount;
            return (
              <tr key={r.id} className="border-t border-hair/70 align-middle">
                <td className="px-3 py-3.5">
                  <Link href={`/transactions/${r.reference}`} className="font-medium text-brand-strong hover:underline">
                    {r.reference}
                  </Link>
                </td>
                <td className="max-w-56 truncate px-3 py-3.5 text-fg">{r.counterparty ?? r.description}</td>
                <td className="px-3 py-3.5">
                  <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", style.chip)}>
                    {r.category ?? "Activity"}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-3.5 text-subtle">{formatDateTime(r.createdAt)}</td>
                <td className="px-3 py-3.5">
                  <StatusBadge status={statusOf(r)} />
                </td>
                <td className={cn("tabular whitespace-nowrap px-3 py-3.5 text-right font-medium", amountClass)}>
                  <span className="sr-only">{sign === "+" ? "Credit " : "Debit "}</span>
                  {sign}
                  {formatNaira(r.amountKobo)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
