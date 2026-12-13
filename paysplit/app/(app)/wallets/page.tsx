import { Plus, Target } from "lucide-react";
import Link from "next/link";
import { FilterTabs, Pagination, href } from "@/components/app/filter-tabs";
import { DeleteRecipientButton } from "@/components/app/delete-recipient-button";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, Inset, Panel } from "@/components/app/panel";
import { RecipientForm } from "@/components/app/recipient-form";
import { WalletDialogButton } from "@/components/wallets/wallet-dialogs";
import { formatDateTime } from "@/lib/dates";
import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";
import { requireUser } from "@/server/auth/session";
import { getRecipients, getWalletActivity, getWallets } from "@/server/db/queries";
import { getBanksAction } from "@/server/actions/recipients";

export const metadata = { title: "Destination" };

const TINT: Record<string, { card: string; bar: string }> = {
  Vacation: { card: "bg-green/10", bar: "bg-green" },
  Emergency: { card: "bg-orange/10", bar: "bg-orange" },
  Investment: { card: "bg-[#efe9fb]", bar: "bg-[#8b5cf6]" },
  Rent: { card: "bg-brand-50", bar: "bg-brand" },
  Education: { card: "bg-brand-50", bar: "bg-brand" },
  General: { card: "bg-gray-50", bar: "bg-gray-600" },
};

export default async function WalletsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; flow?: string; page?: string }>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const tab = sp.tab === "beneficiary" ? "beneficiary" : "wallets";
  const flow = sp.flow === "in" || sp.flow === "out" ? sp.flow : "all";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const [wallets, recipients, activity] = await Promise.all([
    getWallets(user.id),
    getRecipients(user.id),
    tab === "wallets" ? getWalletActivity(user.id, { filter: flow, page }) : null,
  ]);
  let banks: { name: string; code: string }[] = [];
  if (tab === "beneficiary") {
    try {
      banks = await getBanksAction();
    } catch {
      banks = []; // the form shows an empty list; the provider outage is logged server-side
    }
  }

  return (
    <>
      <PageHeader
        title="Destination"
        crumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Destination" }]}
        actions={tab === "wallets" ? <WalletDialogButton><Plus className="size-4" aria-hidden="true" /> Create wallet</WalletDialogButton> : undefined}
      />
      <Panel className="space-y-4">
        <FilterTabs
          label="Destination type"
          active={tab}
          tabs={[
            { key: "wallets", label: "Wallets", href: "/wallets" },
            { key: "beneficiary", label: "Beneficiary", href: "/wallets?tab=beneficiary" },
          ]}
        />

        {tab === "wallets" ? (
          <>
            {wallets.length === 0 ? (
              <Inset>
                <EmptyState title="No wallets yet" body="Create a wallet to set money aside for rent, emergencies or goals." action={<WalletDialogButton>Create wallet</WalletDialogButton>} />
              </Inset>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {wallets.map((w) => {
                  const t = TINT[w.category] ?? TINT.General!;
                  const pct = w.goalKobo ? Math.min(100, Math.round((w.balanceKobo / w.goalKobo) * 100)) : null;
                  return (
                    <li key={w.id}>
                      <div className={cn("rounded-3xl p-5", t.card)}>
                        <div className="flex items-center gap-3">
                          <span className="grid size-10 place-items-center rounded-xl bg-white/80"><Target className="size-5 text-brand-strong" aria-hidden="true" /></span>
                          <div>
                            <p className="font-medium">{w.name}</p>
                            <p className="text-xs text-subtle">{w.category}</p>
                          </div>
                        </div>
                        <p className="tabular mt-4 text-2xl font-semibold">{formatNaira(w.balanceKobo)}</p>
                        {pct != null ? (
                          <div className="mt-3">
                            <div className="h-2 rounded-full bg-white/70" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${w.name} progress`}>
                              <div className={cn("h-full rounded-full", t.bar)} style={{ width: `${pct}%` }} />
                            </div>
                            <p className="mt-1.5 text-xs text-subtle">{pct}% of {formatNaira(w.goalKobo!)}</p>
                          </div>
                        ) : (
                          <p className="mt-3 text-xs text-subtle">No target set</p>
                        )}
                        <Link href={`/wallets/${w.id}`} className="mt-4 inline-flex h-9 items-center rounded-lg bg-white px-3 text-sm font-medium text-brand-strong hover:shadow-sm">
                          View wallet
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <Inset>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-medium">All wallet activity</h2>
                <FilterTabs
                  label="Filter wallet activity"
                  active={flow}
                  tabs={[
                    { key: "all", label: "All", href: "/wallets" },
                    { key: "in", label: "Money in", href: href("/wallets", { flow: "in" }) },
                    { key: "out", label: "Money out", href: href("/wallets", { flow: "out" }) },
                  ]}
                />
              </div>
              <div className="rounded-2xl bg-white">
                {activity && activity.rows.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-left text-sm">
                      <caption className="sr-only">Wallet activity</caption>
                      <thead className="text-xs text-subtle"><tr>
                        <th scope="col" className="px-4 py-3 font-medium">Reference</th>
                        <th scope="col" className="px-4 py-3 font-medium">Wallet</th>
                        <th scope="col" className="px-4 py-3 font-medium">Date</th>
                        <th scope="col" className="px-4 py-3 text-right font-medium">Amount</th>
                      </tr></thead>
                      <tbody>
                        {activity.rows.map((r) => (
                          <tr key={r.id} className="border-t border-hair/70">
                            <td className="px-4 py-3.5"><Link className="font-medium text-brand-strong hover:underline" href={`/transactions/${r.reference}`}>{r.reference}</Link></td>
                            <td className="px-4 py-3.5">{r.wallet?.name ?? "Deleted wallet"}</td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-subtle">{formatDateTime(r.createdAt)}</td>
                            <td className={cn("tabular px-4 py-3.5 text-right font-medium", r.direction === "CREDIT" ? "text-green-text" : "text-red-text")}>
                              <span className="sr-only">{r.direction === "CREDIT" ? "Money in " : "Money out "}</span>
                              {r.direction === "CREDIT" ? "+" : "-"}{formatNaira(r.amountKobo)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState title="No wallet activity yet" body="Money in and out of your wallets shows up here." />
                )}
              </div>
              {activity && <Pagination page={activity.page} pages={activity.pages} total={activity.total} shown={activity.rows.length} noun="wallet entries" makeHref={(p) => href("/wallets", { flow, page: p })} />}
            </Inset>
          </>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
            <Inset><RecipientForm banks={banks} /></Inset>
            <Inset>
              <h2 className="mb-3 text-lg font-medium">Your beneficiaries</h2>
              {recipients.length === 0 ? (
                <div className="rounded-2xl bg-white"><EmptyState title="No beneficiaries yet" body="Add someone you send money to every month, like family or a landlord." /></div>
              ) : (
                <ul className="space-y-2">
                  {recipients.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4">
                      <div className="min-w-0">
                        <p className="font-medium">{r.label}</p>
                        <p className="truncate text-sm text-subtle">{r.accountName} · {r.bankName} · {r.accountNumber}</p>
                      </div>
                      <DeleteRecipientButton id={r.id} label={r.label} />
                    </li>
                  ))}
                </ul>
              )}
            </Inset>
          </div>
        )}
      </Panel>
    </>
  );
}
