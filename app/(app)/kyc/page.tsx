import { redirect } from "next/navigation";
import { KycWizard } from "@/components/kyc/kyc-wizard";
import { PageHeader } from "@/components/app/page-header";
import { requireUser } from "@/server/auth/session";

export const metadata = { title: "Verify identity" };

export default async function KycPage() {
  const user = await requireUser();
  if (user.kycStatus === "VERIFIED") redirect("/account");
  return (
    <>
      <PageHeader title="Verify your identity" crumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Verification" }]} />
      <KycWizard initialPhone={user.phone?.replace(/^\+234/, "0") ?? ""} startStep={user.phone ? 1 : 0} />
    </>
  );
}
