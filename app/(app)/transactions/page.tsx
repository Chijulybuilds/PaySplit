import { Download } from "lucide-react";
import { ActivityTable } from "@/components/app/activity-table";
import { FilterTabs, Pagination, SearchBox, href } from "@/components/app/filter-tabs";
import { PageHeader } from "@/components/app/page-header";
import { Inset, Panel } from "@/components/app/panel";
import { buttonStyles } from "@/components/ui/button";
import { requireUser } from "@/server/auth/session";
import { getActivity, type ActivityFilter } from "@/server/db/queries";

export const metadata = { title: "Transactions" };

const FILTERS: ActivityFilter[] = ["all", "wallet", "beneficiary"];

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string; page?: string; focus?: string }>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const tab = (FILTERS as string[]).includes(sp.tab ?? "") ? (sp.tab as ActivityFilter) : "all";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const q = sp.q?.slice(0, 80);
  const data = await getActivity(user.id, { filter: tab, q, page });

  const tabs = [
    { key: "all", label: "All" },
    { key: "wallet", label: "Wallet" },
    { key: "beneficiary", label: "Beneficiary" },
  ].map((t) => ({ ...t, href: href("/transactions", { tab: t.key, q }) }));

  return (
    <>
      <PageHeader
        title="Transaction & splits history"
        crumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Transactions" }]}
        actions={
          <a href="/api/statements" className={buttonStyles("primary", "md")}>
            <Download className="size-4" aria-hidden="true" /> Export statement CSV
          </a>
        }
      />
      <Panel>
        <Inset>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <FilterTabs tabs={tabs} active={tab} label="Filter transactions" />
            <SearchBox action="/transactions" q={q} keep={{ tab: tab === "all" ? undefined : tab }} placeholder="Search reference or name" autoFocus={sp.focus === "search"} />
          </div>
          <div className="rounded-2xl bg-white">
            <ActivityTable rows={data.rows} />
          </div>
          <Pagination page={data.page} pages={data.pages} total={data.total} shown={data.rows.length} makeHref={(p) => href("/transactions", { tab, q, page: p })} />
        </Inset>
      </Panel>
    </>
  );
}
