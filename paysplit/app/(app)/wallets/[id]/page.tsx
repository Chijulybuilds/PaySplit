import { notFound } from "next/navigation";
import Link from "next/link";
import { FilterTabs, Pagination, href } from "@/components/app/filter-tabs";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, Inset, Panel, TintCard } from "@/components/app/panel";
import { DeleteWalletButton, MoveMoneyButton, WalletDialogButton } from "@/components/wallets/wallet-dialogs";
import { formatDateTime } from "@/lib/dates";
import { bpsToPercent, formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";
import { requireUser } from "@/server/auth/session";
import { getWalletDetail } from "@/server/db/queries";

export const metadata = { title: "Wallet" };

export default async function WalletPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; page?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const tab = sp.tab === "allocated" || sp.tab === "moved" ? sp.tab : "all";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const d = await getWalletDetail(user.id, id, { filter: tab, page });
  if (!d) notFound();
  const { wallet } = d;
  const pct = wallet.goalKobo ? Math.min(100, Math.round((wallet.balanceKobo / wallet.goalKobo) * 100)) : null;
  const base = `/wallets/${wallet.id}`;

  return (
    <>
      <PageHeader
        title={wallet.name}
        crumbs={[{ label: "Destination", href: "/wallets" }, { label: wallet.name }]}
        actions={
          <>
            <WalletDialogButton variant="outline" wallet={{ id: wallet.id, name: wallet.name, category: wallet.category, goalNaira: wallet.goalKobo ? String(wallet.goalKobo / 100) : "" }}>
              Edit wallet
            </WalletDialogButton>
            <MoveMoneyButton walletId={wallet.id} name={wallet.name} balanceNaira={formatNaira(wallet.balanceKobo)} />
            <DeleteWalletButton id={wallet.id} name={wallet.name} />
          </>
        }
      />
      <Panel className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <TintCard><p className="text-sm text-subtle">Available balance</p><p className="tabular mt-2 text-2xl font-semibold">{formatNaira(wallet.balanceKobo)}</p></TintCard>
          <TintCard><p className="text-sm text-subtle">Total allocated</p><p className="tabular mt-2 text-2xl font-semibold">{formatNaira(d.totalAllocatedKobo)}</p></TintCard>
          <TintCard><p className="text-sm text-subtle">Total moved back</p><p className="tabular mt-2 text-2xl font-semibold">{formatNaira(d.totalMovedBackKobo)}</p></TintCard>
          <TintCard>
            <p className="text-sm text-subtle">Goal progress</p>
            <p className="mt-2 text-2xl font-semibold">{pct != null ? `${pct}%` : "No target"}</p>
            {wallet.goalKobo && <p className="mt-1 text-sm text-subtle">Target {formatNaira(wallet.goalKobo)}</p>}
          </TintCard>
        </div>

        <Inset className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-subtle">Linked rule</p>
            <p className="mt-1 font-medium">
              {d.rule ? `${d.rule.label} · ${d.rule.mode === "PERCENT" ? `${bpsToPercent(d.rule.valueBps ?? 0)}%` : formatNaira(d.rule.amountKobo ?? 0)}${d.rule.active ? "" : " (paused)"}` : "No rule sends money here yet"}
            </p>
          </div>
          <Link href="/rules" className="rounded-xl border border-hair bg-white px-4 py-2.5 text-sm font-medium text-brand-strong hover:bg-gray-50">
            {d.rule ? "Reconfigure rule" : "Add a rule"}
          </Link>
        </Inset>

        <Inset>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-medium">Wallet transaction history</h2>
            <FilterTabs label="Filter wallet history" active={tab} tabs={[
              { key: "all", label: "All", href: base },
              { key: "allocated", label: "Allocated", href: href(base, { tab: "allocated" }) },
              { key: "moved", label: "Moved", href: href(base, { tab: "moved" }) },
            ]} />
          </div>
          <div className="rounded-2xl bg-white">
            {d.rows.length === 0 ? (
              <EmptyState title="Nothing here yet" body="Allocations from your split rules and moves you make will appear here." />
            ) : (
              <ul>
                {d.rows.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-4 border-t border-hair/70 px-4 py-3.5 first:border-t-0">
                    <div className="min-w-0">
                      <Link href={`/transactions/${r.reference}`} className="font-medium text-brand-strong hover:underline">{r.reference}</Link>
                      <p className="truncate text-sm text-subtle">{r.description} · {formatDateTime(r.createdAt)}</p>
                    </div>
                    <p className={cn("tabular shrink-0 font-medium", r.direction === "CREDIT" ? "text-green-text" : "text-red-text")}>
                      <span className="sr-only">{r.direction === "CREDIT" ? "Money in " : "Money out "}</span>
                      {r.direction === "CREDIT" ? "+" : "-"}{formatNaira(r.amountKobo)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Pagination page={d.page} pages={d.pages} total={d.total} shown={d.rows.length} noun="wallet entries" makeHref={(p) => href(base, { tab, page: p })} />
        </Inset>
      </Panel>
    </>
  );
}
