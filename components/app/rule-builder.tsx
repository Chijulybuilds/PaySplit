"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "motion/react";
import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button, buttonStyles } from "@/components/ui/button";
import { FieldError, Hint, Input, Label, Select } from "@/components/ui/field";
import { Amount } from "@/components/ui/amount";
import { nairaToKobo } from "@/lib/money";
import { parseRuleItems, ruleFormSchema, type RuleFormValues } from "@/lib/rule-form";
import { previewSplit } from "@/lib/split-engine";
import { saveRuleAction } from "@/server/actions/rules";
import { AllocationBar, type Segment } from "./allocation-bar";

export interface RecipientOption {
  id: string;
  label: string;
  bankName: string;
  accountNumber: string;
}

const blankItem: RuleFormValues["items"][number] = {
  label: "",
  destinationType: "RECIPIENT",
  recipientId: "",
  mode: "FIXED",
  value: "",
};

export function RuleBuilder({
  recipients,
  initial,
}: {
  recipients: RecipientOption[];
  initial: RuleFormValues;
}) {
  const [pending, start] = useTransition();
  const [sample, setSample] = useState("600,000");

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<RuleFormValues>({ resolver: zodResolver(ruleFormSchema), defaultValues: initial });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const items = useWatch({ control, name: "items" });

  // Live preview: the exact same engine the server runs.
  const preview = useMemo(() => {
    const incomeKobo = nairaToKobo(sample);
    if (!incomeKobo || incomeKobo <= 0) return { kind: "idle" as const, message: "Enter a sample salary to preview the split." };
    const parsed = parseRuleItems(items ?? []);
    if (!parsed.ok) return { kind: "idle" as const, message: parsed.error };
    const result = previewSplit(incomeKobo, parsed.items);
    if (!result.ok) {
      return {
        kind: "error" as const,
        message: result.error.message,
      };
    }
    return { kind: "ok" as const, result: result.result };
  }, [items, sample]);

  const segments: Segment[] =
    preview.kind === "ok"
      ? [
          ...preview.result.allocations.map((a): Segment => ({
            label: a.label,
            kobo: a.amountKobo,
            tone: a.destinationType === "SAVINGS" ? "amber" : "stream",
          })),
          { label: "Stays in wallet", kobo: preview.result.unallocatedKobo, tone: "mute" },
        ]
      : [];

  function onSubmit(values: RuleFormValues) {
    start(async () => {
      const res = await saveRuleAction(values);
      if (res.ok) toast.success("Rule saved.");
      else toast.error(res.error);
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-8 lg:grid-cols-[1.4fr_1fr]" noValidate>
      <div>
        <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
          <div>
            <Label htmlFor="rule-name">Rule name</Label>
            <Input id="rule-name" {...register("name")} />
            <FieldError message={errors.name?.message} />
          </div>
          <div>
            <Label htmlFor="pay-day">Pay day</Label>
            <Input id="pay-day" type="number" min={1} max={28} {...register("payDay", { valueAsNumber: true })} />
            <FieldError message={errors.payDay?.message} />
          </div>
        </div>

        <h2 className="mb-3 mt-8 text-lg font-semibold">Where each salary goes</h2>

        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {fields.map((field, index) => {
              const type = items?.[index]?.destinationType;
              const mode = items?.[index]?.mode;
              const itemErrors = errors.items?.[index];
              return (
                <motion.li
                  key={field.id}
                  layout
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22 }}
                  className="overflow-hidden"
                >
                  <div className="rounded-xl border border-line bg-ink-2 p-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label htmlFor={`label-${index}`}>Name</Label>
                        <Input id={`label-${index}`} placeholder="Mum" {...register(`items.${index}.label`)} />
                        <FieldError message={itemErrors?.label?.message} />
                      </div>
                      <div>
                        <Label htmlFor={`type-${index}`}>Send to</Label>
                        <Select
                          id={`type-${index}`}
                          {...register(`items.${index}.destinationType`, {
                            onChange: (e) => {
                              if (e.target.value === "SAVINGS") setValue(`items.${index}.recipientId`, "");
                            },
                          })}
                        >
                          <option value="SAVINGS">My savings</option>
                          <option value="RECIPIENT">A person</option>
                        </Select>
                      </div>

                      {type === "RECIPIENT" && (
                        <div className="sm:col-span-2">
                          <Label htmlFor={`rcp-${index}`}>Recipient</Label>
                          <Select id={`rcp-${index}`} {...register(`items.${index}.recipientId`)}>
                            <option value="">Choose a recipient</option>
                            {recipients.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.label} · {r.bankName} ····{r.accountNumber.slice(-4)}
                              </option>
                            ))}
                          </Select>
                          {recipients.length === 0 && (
                            <Hint>
                              No recipients yet.{" "}
                              <Link href="/recipients" className="text-paper underline underline-offset-4">
                                Add one
                              </Link>
                              .
                            </Hint>
                          )}
                        </div>
                      )}

                      <div>
                        <Label htmlFor={`mode-${index}`}>Amount type</Label>
                        <Select id={`mode-${index}`} {...register(`items.${index}.mode`)}>
                          <option value="PERCENT">Percentage of salary</option>
                          <option value="FIXED">Fixed amount</option>
                          <option value="REMAINDER">Whatever is left</option>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor={`value-${index}`}>
                          {mode === "PERCENT" ? "Percent" : mode === "FIXED" ? "Amount (₦)" : "Amount"}
                        </Label>
                        <Input
                          id={`value-${index}`}
                          inputMode="decimal"
                          disabled={mode === "REMAINDER"}
                          placeholder={mode === "PERCENT" ? "10" : mode === "FIXED" ? "100,000" : "Calculated for you"}
                          {...register(`items.${index}.value`)}
                        />
                      </div>
                    </div>

                    <div className="mt-3 flex justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => remove(index)}
                        disabled={fields.length === 1}
                        aria-label={`Remove destination ${index + 1}`}
                      >
                        <Trash2 className="size-4" aria-hidden="true" /> Remove
                      </Button>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>

        <FieldError message={errors.items?.message ?? errors.items?.root?.message} />

        <div className="mt-4 flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => append(blankItem)}>
            <Plus className="size-4" aria-hidden="true" /> Add destination
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save rule"}
          </Button>
        </div>
      </div>

      <aside className="lg:sticky lg:top-8 lg:self-start" aria-live="polite">
        <div className="rounded-xl border border-line bg-ink-2 p-5">
          <h2 className="text-lg font-semibold">Preview</h2>
          <div className="mt-3">
            <Label htmlFor="sample">If your salary is (₦)</Label>
            <Input id="sample" inputMode="decimal" value={sample} onChange={(e) => setSample(e.target.value)} />
          </div>

          <div className="mt-5">
            {preview.kind === "ok" ? (
              <>
                <AllocationBar segments={segments} />
                <ul className="mt-4 space-y-2.5 text-sm">
                  {preview.result.allocations.map((a) => (
                    <li key={a.itemId} className="flex items-baseline justify-between gap-3">
                      <span>{a.label}</span>
                      <Amount kobo={a.amountKobo} />
                    </li>
                  ))}
                  <li className="flex items-baseline justify-between gap-3 border-t border-line pt-2.5 text-mute">
                    <span>Stays in your wallet</span>
                    <Amount kobo={preview.result.unallocatedKobo} />
                  </li>
                </ul>
              </>
            ) : (
              <p className={preview.kind === "error" ? "text-bad" : "text-mute"} role={preview.kind === "error" ? "alert" : undefined}>
                {preview.message}
              </p>
            )}
          </div>
        </div>
        <p className="mt-3 text-sm text-mute">
          Percentages are worked out first, then fixed amounts. &ldquo;Whatever is left&rdquo; takes the rest.
        </p>
        <Link href="/simulate" className={buttonStyles("ghost", "sm", "mt-2 -ml-3")}>
          Try it with a salary
        </Link>
      </aside>
    </form>
  );
}
