import type { Metadata } from "next";
import { DeleteRecipientButton } from "@/components/app/delete-recipient-button";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { RecipientForm } from "@/components/app/recipient-form";
import { requireUser } from "@/server/auth/session";
import { getRecipients } from "@/server/db/queries";
import { listBanks } from "@/server/providers/paystack";

export const metadata: Metadata = { title: "Recipients" };

export default async function RecipientsPage() {
  const user = await requireUser();
  const [recipients, banks] = await Promise.all([getRecipients(user.id), listBanks()]);

  return (
    <>
      <PageHeader
        title="Recipients"
        description="The people your salary can be sent to. Account names are checked with the bank before they are saved."
      />

      <div className="space-y-8">
        <RecipientForm banks={banks} />

        {recipients.length === 0 ? (
          <EmptyState
            title="No recipients yet"
            body="Add a bank account above, then use it in a rule."
          />
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line">
            {recipients.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-4 px-4 py-4">
                <div className="min-w-0">
                  <p className="font-medium">{r.label}</p>
                  <p className="truncate text-sm text-mute">
                    {r.accountName} · {r.bankName} · <span className="tabular">{r.accountNumber}</span>
                  </p>
                </div>
                <DeleteRecipientButton id={r.id} label={r.label} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
