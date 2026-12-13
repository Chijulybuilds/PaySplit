import Link from "next/link";
import { FilterTabs, SearchBox, href } from "@/components/app/filter-tabs";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, Inset, Panel } from "@/components/app/panel";
import { RuleDialogButton } from "@/components/rules/rule-dialog";
import { RuleRowActions } from "@/components/rules/rule-row-actions";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDay } from "@/lib/dates";
import { bpsToPercent, formatNaira } from "@/lib/money";
import { requireUser } from "@/server/auth/session";
import { getRules } from "@/server/db/queries";

export const metadata = { title: "Split rules" };

export default async function RulesPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const tab = sp.tab === "active" || sp.tab === "paused" ? sp.tab : "all";
  const q = sp.q?.trim().slice(0, 60) ?? "";
  const data = await getRules(user.id);

  const wallets = data.wallets.map((w) => ({ id: w.id, label: w.name }));
  const recipients = data.recipients.map((r) => ({ id: r.id, label: `${r.label} · ${r.bankName}` }));

  const items = data.items.filter((i) => {
    if (tab === "active" && !i.active) return false;
    if (tab === "paused" && i.active) return false;
    return !q || i.label.toLowerCase().includes(q.toLowerCase());
  });

  const base = data.baselineKobo;
  const alloc = data.allocatedKobo;
  const pct = base && alloc != null ? Math.min(100, Math.round((alloc / base) * 100)) : 0;

  const tabs = [
    { key: "all", label: "All" },
    { key: "active", label: "Active" },
    { key: "paused", label: "Paused" },
  ].map((t) => ({ ...t, href: href("/rules", { tab: t.key, q }) }));

  return (
    <>
      <PageHeader
        title="Split rules"
        crumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Split rules" }]}
        actions={<RuleDialogButton trigger="add" wallets={wallets} recipients={recipients} />}
      />

      <Panel className="space-y-4">
        <Inset>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-subtle">Monthly salary baseline</p>
              <p className="tabular mt-1 text-2xl font-semibold">{base ? formatNaira(base) : "Not set"}</p>
            </div>
            <div className="text-right text-sm">
              <p className="text-subtle">Allocated by active rules</p>
              <p className="tabular mt-1 text-lg font-medium">{alloc != null ? formatNaira(alloc) : "—"}</p>
            </div>
          </div>
          {base ? (
            <>
              <div
                className="mt-4 h-4 overflow-hidden rounded-full bg-gray-100"
                role="img"
                aria-label={`${pct}% of your salary is allocated`}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${pct}%`,
                    backgroundImage: "repeating-linear-gradient(135deg,#33a7f5 0 8px,#5cb9f7 8px 16px)",
                  }}
                />
              </div>
              <p className="mt-2 text-sm text-subtle">
                {pct}% allocated · {alloc != null ? formatNaira(base - alloc) : "—"} stays in your main balance.
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-subtle">
              Add your monthly salary in <Link href="/settings" className="text-brand-strong underline">settings</Link> and we&apos;ll show how much your rules use.
            </p>
          )}
        </Inset>

        <Inset>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-medium">All salary rules</h2>
            <div className="flex flex-wrap items-center gap-3">
              <FilterTabs tabs={tabs} active={tab} label="Filter rules" />
              <SearchBox action="/rules" q={q} keep={{ tab: tab === "all" ? undefined : tab }} placeholder="Search rules" />
            </div>
          </div>
          <div className="rounded-2xl bg-white">
            {items.length === 0 ? (
              <EmptyState
                title={data.items.length === 0 ? "No split rules yet" : "No rules match"}
                body={data.items.length === 0 ? "Create a rule to tell PaySplit where each salary should go." : "Try a different filter or search."}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <caption className="sr-only">Split rules</caption>
                  <thead className="text-xs text-subtle">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-medium">Rule name</th>
                      <th scope="col" className="px-4 py-3 font-medium">Destination</th>
                      <th scope="col" className="px-4 py-3 font-medium">Method</th>
                      <th scope="col" className="px-4 py-3 font-medium">Date created</th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">Allocated this month</th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((i) => {
                      const dest = i.destinationType === "SAVINGS" ? (i.wallet?.name ?? "Wallet removed") : (i.recipient?.label ?? "Beneficiary removed");
                      const method = i.mode === "PERCENT" ? `${bpsToPercent(i.valueBps ?? 0)}%` : formatNaira(i.amountKobo ?? 0);
                      return (
                        <tr key={i.id} className="border-t border-hair/70">
                          <td className="px-4 py-3.5">
                            <p className="font-medium">{i.label}</p>
                            <p className="text-xs text-subtle">Priority {i.priority} {i.active ? "" : "· Paused"}</p>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="mr-2">{dest}</span>
                            <StatusBadge status={i.destinationType === "SAVINGS" ? "PENDING" : "PARTIAL"} label={i.destinationType === "SAVINGS" ? "Wallet" : "Beneficiary"} />
                          </td>
                          <td className="tabular px-4 py-3.5">{method}</td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-subtle">{formatDay(i.createdAt)}</td>
                          <td className="tabular px-4 py-3.5 text-right">{formatNaira(i.monthKobo)}</td>
                          <td className="px-4 py-3.5">
                            <div className="flex justify-end">
                              <RuleRowActions id={i.id} name={i.label} active={i.active} />
                              <RuleDialogButton
                                trigger="edit"
                                wallets={wallets}
                                recipients={recipients}
                                rule={{
                                  id: i.id,
                                  name: i.label,
                                  priority: i.priority,
                                  destinationType: i.destinationType,
                                  walletId: i.walletId ?? "",
                                  recipientId: i.recipientId ?? "",
                                  mode: i.mode === "PERCENT" ? "PERCENT" : "FIXED",
                                  value: i.mode === "PERCENT" ? String(bpsToPercent(i.valueBps ?? 0)) : String((i.amountKobo ?? 0) / 100),
                                }}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Inset>
      </Panel>
    </>
  );
}
