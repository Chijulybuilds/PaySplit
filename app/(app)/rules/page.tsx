import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { RuleBuilder } from "@/components/app/rule-builder";
import { bpsToPercent } from "@/lib/money";
import type { RuleFormValues } from "@/lib/rule-form";
import { requireUser } from "@/server/auth/session";
import { getRecipients, getRuleForEdit } from "@/server/db/queries";

export const metadata: Metadata = { title: "Rules" };

export default async function RulesPage() {
  const user = await requireUser();
  const [rule, recipients] = await Promise.all([getRuleForEdit(user.id), getRecipients(user.id)]);

  const initial: RuleFormValues = rule
    ? {
        name: rule.name,
        payDay: rule.payDay,
        items: rule.items.map((i) => ({
          label: i.label,
          destinationType: i.destinationType,
          recipientId: i.recipientId ?? "",
          mode: i.mode,
          value:
            i.mode === "PERCENT" && i.valueBps != null
              ? String(bpsToPercent(i.valueBps))
              : i.mode === "FIXED" && i.amountKobo != null
                ? String(i.amountKobo / 100)
                : "",
        })),
      }
    : {
        name: "My salary split",
        payDay: 25,
        items: [{ label: "Savings", destinationType: "SAVINGS", recipientId: "", mode: "FIXED", value: "200000" }],
      };

  return (
    <>
      <PageHeader
        title="Rules"
        description="Decide how every salary is divided. Changes apply to the next salary, never to past ones."
      />
      <RuleBuilder
        recipients={recipients.map((r) => ({
          id: r.id,
          label: r.label,
          bankName: r.bankName,
          accountNumber: r.accountNumber,
        }))}
        initial={initial}
      />
    </>
  );
}
