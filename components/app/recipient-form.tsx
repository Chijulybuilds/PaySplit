"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { BadgeCheck } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FieldError, Hint, Input, Label, Select } from "@/components/ui/field";
import { recipientSchema, type RecipientInput } from "@/lib/schemas";
import { addRecipientAction, lookupAccountAction } from "@/server/actions/recipients";

export function RecipientForm({ banks }: { banks: { name: string; code: string }[] }) {
  const [pending, start] = useTransition();
  const [verified, setVerified] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm<RecipientInput>({ resolver: zodResolver(recipientSchema) });

  async function verify() {
    const { bankCode, accountNumber } = getValues();
    setChecking(true);
    setVerified(null);
    const res = await lookupAccountAction({ bankCode, accountNumber });
    setChecking(false);
    if (res.ok) setVerified(res.data.accountName);
    else toast.error(res.error);
  }

  function onSubmit(values: RecipientInput) {
    start(async () => {
      const res = await addRecipientAction(values);
      if (res.ok) {
        toast.success("Recipient added.");
        setVerified(null);
        reset();
      } else toast.error(res.error);
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="rounded-xl border border-line bg-ink-2 p-5" noValidate>
      <h2 className="text-lg font-semibold">Add a recipient</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="label">Label</Label>
          <Input id="label" placeholder="Mum" {...register("label")} />
          <FieldError message={errors.label?.message} />
        </div>
        <div>
          <Label htmlFor="bank">Bank</Label>
          <Select id="bank" defaultValue="" {...register("bankCode", { onChange: () => setVerified(null) })}>
            <option value="" disabled>
              Choose a bank
            </option>
            {banks.map((b) => (
              <option key={b.code} value={b.code}>
                {b.name}
              </option>
            ))}
          </Select>
          <FieldError message={errors.bankCode?.message} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="account">Account number</Label>
          <div className="flex gap-2">
            <Input
              id="account"
              inputMode="numeric"
              maxLength={10}
              placeholder="0123456789"
              {...register("accountNumber", { onChange: () => setVerified(null) })}
            />
            <Button variant="secondary" onClick={verify} disabled={checking}>
              {checking ? "Checking…" : "Check name"}
            </Button>
          </div>
          <FieldError message={errors.accountNumber?.message} />
          {verified ? (
            <p className="mt-2 flex items-center gap-1.5 text-sm text-ok" role="status">
              <BadgeCheck className="size-4" aria-hidden="true" /> {verified}
            </p>
          ) : (
            <Hint>In test mode, any 10-digit number works. Numbers ending in 9999 are set up to fail, so you can demo retries.</Hint>
          )}
        </div>
      </div>
      <Button type="submit" className="mt-5" disabled={pending}>
        {pending ? "Adding…" : "Add recipient"}
      </Button>
    </form>
  );
}
