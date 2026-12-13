import { BadgeCheck, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/app/profile-menu";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { SettingsForm } from "@/components/settings/settings-form";
import { formatDay } from "@/lib/dates";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/db/prisma";
import { getWallets } from "@/server/db/queries";
import { formatNaira } from "@/lib/money";

export const metadata = { title: "Profile & settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const [wallets, creds] = await Promise.all([
    getWallets(user.id),
    db.account.count({ where: { userId: user.id, providerId: "credential" } }),
  ]);
  const verified = user.kycStatus === "VERIFIED";

  return (
    <>
      <PageHeader title="Profile & setting" crumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Settings" }]} />
      <div className="grid gap-5 lg:grid-cols-[22rem_1fr]">
        <aside className="space-y-4">
          <Panel>
            <div className="flex items-center gap-4 p-3">
              <Avatar name={user.name} className="size-14 text-lg" />
              <div className="min-w-0">
                <p className="truncate text-lg font-medium">{user.name}</p>
                <p className={`mt-1 inline-flex items-center gap-1 text-sm ${verified ? "text-green-text" : "text-orange-text"}`}>
                  {verified ? <BadgeCheck className="size-4" aria-hidden="true" /> : <ShieldAlert className="size-4" aria-hidden="true" />}
                  {verified ? "Verified" : "Not verified"}
                </p>
              </div>
            </div>
            <dl className="divide-y divide-hair/70 px-3 pb-2 text-sm">
              <div className="flex justify-between py-3"><dt className="text-subtle">Member since</dt><dd>{formatDay(user.createdAt)}</dd></div>
              {user.kycIdType && <div className="flex justify-between py-3"><dt className="text-subtle">{user.kycIdType.toUpperCase()}</dt><dd className="tabular">•••••••{user.kycIdLast4}</dd></div>}
            </dl>
            {!verified && <div className="p-3"><Link href="/kyc" className="block rounded-xl bg-brand-strong py-3 text-center text-sm font-medium text-white hover:bg-brand-700">Verify identity</Link></div>}
          </Panel>

          <Panel>
            <h2 className="p-3 text-base font-medium">Account details</h2>
            {user.virtualAccountNumber ? (
              <dl className="divide-y divide-hair/70 px-3 pb-2 text-sm">
                <div className="flex justify-between py-3"><dt className="text-subtle">Account number</dt><dd className="tabular">{user.virtualAccountNumber}</dd></div>
                <div className="flex justify-between py-3"><dt className="text-subtle">Account name</dt><dd>{user.virtualAccountName}</dd></div>
                <div className="flex justify-between py-3"><dt className="text-subtle">Bank</dt><dd>{user.virtualAccountBank}</dd></div>
              </dl>
            ) : (
              <p className="px-3 pb-4 text-sm text-subtle">You don&apos;t have a dedicated account yet. <Link href="/account" className="text-brand-strong underline">Set one up</Link>.</p>
            )}
          </Panel>

          <Panel>
            <h2 className="p-3 text-base font-medium">Wallets</h2>
            <ul className="divide-y divide-hair/70 px-3 pb-2 text-sm">
              {wallets.length === 0 && <li className="py-3 text-subtle">No wallets yet.</li>}
              {wallets.map((w) => (
                <li key={w.id} className="flex justify-between py-3"><Link href={`/wallets/${w.id}`} className="hover:underline">{w.name}</Link><span className="tabular">{formatNaira(w.balanceKobo)}</span></li>
              ))}
            </ul>
          </Panel>
        </aside>

        <SettingsForm
          canChangePassword={creds > 0}
          initial={{
            name: user.name,
            email: user.email,
            phone: user.phone ?? "",
            employer: user.salaryEmployer ?? "",
            salaryNaira: user.salaryAmountKobo ? String(user.salaryAmountKobo / 100) : "",
            payday: user.paydayDom ?? "",
            notifyInApp: user.notifyInApp,
            notifyEmail: user.notifyEmail,
          }}
        />
      </div>
    </>
  );
}
