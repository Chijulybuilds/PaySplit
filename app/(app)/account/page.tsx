import { Info } from "lucide-react";
import Link from "next/link";
import { CopyButton } from "@/components/app/copy-button";
import { PageHeader } from "@/components/app/page-header";
import { Inset, Panel } from "@/components/app/panel";
import { OpenAccountForm, TestDepositForm } from "@/components/account/account-forms";
import { buttonStyles } from "@/components/ui/button";
import { formatNaira } from "@/lib/money";
import { requireUser } from "@/server/auth/session";
import { getAccountPage } from "@/server/db/queries";

export const metadata = { title: "Dedicated account" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const session = await requireUser();
  const sp = await searchParams;
  const a = await getAccountPage(session.id);
  const verified = a.kycStatus === "VERIFIED";

  return (
    <>
      <PageHeader title="Dedicated account" crumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Account" }]} />
      <div className="space-y-5">
        {sp.error && <p role="alert" className="rounded-2xl bg-red/10 p-4 text-sm text-red-text">{sp.error.slice(0, 200)}</p>}

        <Panel className="space-y-4">
          <Inset>
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-medium">Your salary account</h2>
              <div className="wallet-card-art h-16 w-20 shrink-0 rounded-xl bg-brand-50" aria-hidden="true" />
            </div>
            {a.virtualAccountNumber ? (
              <div className="mt-4 grid gap-6 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-subtle">Account number</p>
                  <p className="tabular mt-1 flex items-center text-3xl font-semibold tracking-wide">{a.virtualAccountNumber}<CopyButton value={a.virtualAccountNumber} label="Copy account number" /></p>
                  <p className="mt-2 text-sm text-subtle">{a.virtualAccountName} · {a.virtualAccountBank}</p>
                  <p className="mt-3 text-sm">Ask your employer to pay your salary here. Each deposit is split by your rules automatically.</p>
                </div>
                <div>
                  <p className="text-sm text-subtle">Main balance</p>
                  <p className="tabular mt-1 text-3xl font-semibold">{formatNaira(a.walletKobo)}</p>
                </div>
              </div>
            ) : verified ? (
              <div className="mt-4"><OpenAccountForm /></div>
            ) : (
              <div className="mt-4 max-w-md">
                <p className="text-sm text-subtle">Verify your identity first. Then we open an account number that&apos;s yours alone.</p>
                <Link href="/kyc" className={buttonStyles("primary", "lg", "mt-4")}>Verify identity</Link>
              </div>
            )}
          </Inset>

          <Inset>
            <h2 className="text-lg font-medium">Test a deposit</h2>
            <div className="mt-3 flex gap-2 rounded-2xl bg-brand-50 p-4 text-sm text-brand-850">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>The payment sandbox doesn&apos;t offer a way to push test money into an account number, so this button records a deposit the same way a real one would be recorded. You can still try real transfers into the account from your bank&apos;s sandbox if your provider supports it.</p>
            </div>
            <div className="mt-4"><TestDepositForm /></div>
            {!verified && <p className="mt-3 text-sm text-subtle">Until you verify, deposits wait here and are split the moment you&apos;re verified. Money can&apos;t leave your account before that.</p>}
          </Inset>
        </Panel>
      </div>
    </>
  );
}
