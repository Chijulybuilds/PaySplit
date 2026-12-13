"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FieldError, Hint, Input, Label, Select } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { createRuleAction, updateRuleAction } from "@/server/actions/rules";

export interface RuleInitial {
  id: string;
  name: string;
  priority: number;
  destinationType: "SAVINGS" | "RECIPIENT";
  walletId: string;
  recipientId: string;
  mode: "PERCENT" | "FIXED";
  value: string;
}

interface Option {
  id: string;
  label: string;
}

export function RuleDialogButton({
  wallets,
  recipients,
  rule,
  trigger,
}: {
  wallets: Option[];
  recipients: Option[];
  rule?: RuleInitial;
  trigger: "add" | "edit";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [dest, setDest] = useState<"SAVINGS" | "RECIPIENT">(rule?.destinationType ?? "SAVINGS");
  const [mode, setMode] = useState<"PERCENT" | "FIXED">(rule?.mode ?? "FIXED");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const input = {
      name: f.get("name"),
      priority: f.get("priority"),
      destinationType: dest,
      walletId: dest === "SAVINGS" ? (f.get("walletId") ?? undefined) : undefined,
      recipientId: dest === "RECIPIENT" ? (f.get("recipientId") ?? undefined) : undefined,
      mode,
      value: f.get("value"),
    };
    start(async () => {
      const res = rule ? await updateRuleAction(rule.id, input) : await createRuleAction(input);
      if (!res.ok) return setError(res.error);
      toast.success(rule ? "Rule updated." : "Split rule activated.");
      setOpen(false);
      setError("");
      router.refresh();
    });
  }

  const radio = (active: boolean) =>
    cn("cursor-pointer rounded-2xl border p-4 text-sm transition-colors", active ? "border-brand-strong bg-brand-50" : "border-hair hover:bg-gray-50");

  return (
    <>
      {trigger === "add" ? (
        <Button onClick={() => setOpen(true)}>
          <Plus className="size-4" aria-hidden="true" /> Add new rule
        </Button>
      ) : (
        <Button variant="ghost" size="sm" onClick={() => setOpen(true)} aria-label={`Edit ${rule?.name}`}>
          Edit
        </Button>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} title={rule ? "Edit split rule" : "Create split rule"} description="Each rule sends part of every salary to one place.">
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
            <div>
              <Label htmlFor="r-name">Rule name</Label>
              <Input id="r-name" name="name" defaultValue={rule?.name} placeholder="Rent savings" maxLength={40} />
            </div>
            <div>
              <Label htmlFor="r-pri">Priority</Label>
              <Input id="r-pri" name="priority" type="number" min={1} max={99} defaultValue={rule?.priority ?? 10} />
            </div>
          </div>
          <Hint>Lower priority numbers run first. If your salary falls short, later rules are the ones that miss out.</Hint>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Destination type</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={radio(dest === "SAVINGS")}>
                <input type="radio" className="sr-only" checked={dest === "SAVINGS"} onChange={() => setDest("SAVINGS")} name="dest" />
                <span className="block font-medium">Move to wallet</span>
                <span className="text-subtle">Keep it in a PaySplit wallet</span>
              </label>
              <label className={radio(dest === "RECIPIENT")}>
                <input type="radio" className="sr-only" checked={dest === "RECIPIENT"} onChange={() => setDest("RECIPIENT")} name="dest" />
                <span className="block font-medium">Send to beneficiary</span>
                <span className="text-subtle">Transfer to a bank account</span>
              </label>
            </div>
          </fieldset>

          {dest === "SAVINGS" ? (
            <div>
              <Label htmlFor="r-wallet">Wallet</Label>
              <Select id="r-wallet" name="walletId" defaultValue={rule?.walletId ?? ""}>
                <option value="" disabled>Select a wallet</option>
                {wallets.map((w) => <option key={w.id} value={w.id}>{w.label}</option>)}
              </Select>
              {wallets.length === 0 && <Hint>You have no wallets yet. <Link href="/wallets" className="text-brand-strong underline">Create one first</Link>.</Hint>}
            </div>
          ) : (
            <div>
              <Label htmlFor="r-ben">Beneficiary</Label>
              <Select id="r-ben" name="recipientId" defaultValue={rule?.recipientId ?? ""}>
                <option value="" disabled>Select a beneficiary</option>
                {recipients.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
              </Select>
              {recipients.length === 0 && <Hint>You have no beneficiaries yet. <Link href="/wallets?tab=beneficiary" className="text-brand-strong underline">Add one first</Link>.</Hint>}
            </div>
          )}

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Allocation method</legend>
            <div className="inline-flex rounded-xl bg-gray-100 p-1" role="radiogroup">
              {([["FIXED", "Fixed amount (₦)"], ["PERCENT", "Percentage (%)"]] as const).map(([v, l]) => (
                <button key={v} type="button" role="radio" aria-checked={mode === v} onClick={() => setMode(v)}
                  className={cn("rounded-lg px-4 py-1.5 text-sm", mode === v ? "bg-white font-medium shadow-sm" : "text-gray-800")}>
                  {l}
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <Label htmlFor="r-val">{mode === "FIXED" ? "Amount (₦)" : "Percentage of each salary"}</Label>
            <Input id="r-val" name="value" inputMode="decimal" defaultValue={rule?.value} placeholder={mode === "FIXED" ? "100,000" : "10"} />
          </div>

          <FieldError message={error} />
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? "Saving…" : rule ? "Save changes" : "Activate split rule"}
          </Button>
        </form>
      </Dialog>
    </>
  );
}
