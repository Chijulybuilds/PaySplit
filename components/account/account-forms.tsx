"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FieldError, Hint, Input, Label, Select } from "@/components/ui/field";
import { openDedicatedAccountAction } from "@/server/actions/account";
import { simulateSalaryAction } from "@/server/actions/money";

export function OpenAccountForm() {
  const router = useRouter();
  const [type, setType] = useState<"Nin" | "Bvn">("Nin");
  const [number, setNumber] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="max-w-md space-y-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await openDedicatedAccountAction({ type, number });
          if (!res.ok) return setError(res.error);
          setNumber("");
          toast.success("Dedicated account opened.");
          router.refresh();
        });
      }}
    >
      <p className="text-sm text-subtle">The bank needs your ID once to issue an account in your name. We don&apos;t keep it.</p>
      <div><Label htmlFor="a-type">ID type</Label><Select id="a-type" value={type} onChange={(e) => setType(e.target.value as "Nin" | "Bvn")}><option value="Nin">NIN</option><option value="Bvn">BVN</option></Select></div>
      <div><Label htmlFor="a-num">{type.toUpperCase()}</Label><Input id="a-num" inputMode="numeric" maxLength={11} autoComplete="off" value={number} onChange={(e) => setNumber(e.target.value.replace(/\D/g, ""))} /></div>
      <FieldError message={error} />
      <Button type="submit" size="lg" disabled={pending || number.length !== 11}>{pending ? "Opening…" : "Open my dedicated account"}</Button>
    </form>
  );
}

export function TestDepositForm() {
  const router = useRouter();
  const [amount, setAmount] = useState("600000");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="max-w-md space-y-3"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await simulateSalaryAction(amount);
          if (!res.ok) return setError(res.error);
          setError("");
          toast.success(res.data.message);
          router.refresh();
        });
      }}
    >
      <div>
        <Label htmlFor="d-amt">Test deposit amount (₦)</Label>
        <div className="flex gap-2">
          <Input id="d-amt" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <Button type="submit" disabled={pending}>{pending ? "Sending…" : "Simulate deposit"}</Button>
        </div>
        <Hint>Runs through the same code as a real transfer into your account, then your split rules apply.</Hint>
      </div>
      <FieldError message={error} />
    </form>
  );
}
