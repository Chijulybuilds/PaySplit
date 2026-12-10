import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { RunCycleButton } from "@/components/app/run-cycle-button";
import { SalaryForm } from "@/components/app/salary-form";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Add salary" };

const ERRORS: Record<string, string> = {
  missing_reference: "Paystack didn't send a payment reference. Try the payment again.",
  payment_not_completed: "The payment wasn't completed, so nothing was split.",
  verification_failed: "We couldn't confirm that payment with Paystack. Nothing was split.",
};

export default async function SimulatePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireUser();
  const { error } = await searchParams;

  return (
    <>
      <PageHeader
        title="Add salary"
        description="Simulate a salary landing, or pay through Paystack's test checkout. Either way it goes through the same split."
        actions={<RunCycleButton />}
      />

      {error && ERRORS[error] && (
        <p role="alert" className="mb-6 rounded-lg border border-bad/40 bg-bad/10 px-3 py-2 text-sm text-bad">
          {ERRORS[error]}
        </p>
      )}

      <SalaryForm />

      <section className="mt-10 max-w-2xl text-sm leading-relaxed text-mute">
        <h2 className="mb-2 text-base font-semibold text-paper">What happens next</h2>
        <p>
          The salary is credited to your wallet, then divided by your rule. Savings are moved
          straight away and each transfer is sent on its own. If one fails, you can retry or refund it
          from Transactions without affecting the others.
        </p>
      </section>
    </>
  );
}
