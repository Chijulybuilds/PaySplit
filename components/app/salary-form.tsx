"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Hint, Input, Label } from "@/components/ui/field";
import { simulateSalaryAction, startCheckoutAction } from "@/server/actions/money";

export function SalaryForm() {
  const [amount, setAmount] = useState("600,000");
  const [pending, start] = useTransition();

  function simulate() {
    start(async () => {
      const res = await simulateSalaryAction(amount);
      if (res.ok) toast.success(res.data.message);
      else toast.error(res.error);
    });
  }

  function checkout() {
    start(async () => {
      const res = await startCheckoutAction(amount);
      if (res.ok) window.location.assign(res.data.url);
      else toast.error(res.error);
    });
  }

  return (
    <div className="rounded-xl border border-line bg-ink-2 p-5">
      <Label htmlFor="amount">Salary amount (₦)</Label>
      <Input
        id="amount"
        inputMode="decimal"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        className="max-w-xs"
      />
      <Hint>Up to ₦10,000,000 per payment.</Hint>

      <div className="mt-5 flex flex-wrap gap-3">
        <Button onClick={simulate} disabled={pending}>
          {pending ? "Working…" : "Simulate salary"}
        </Button>
        <Button variant="secondary" onClick={checkout} disabled={pending}>
          Pay with Paystack
        </Button>
      </div>
    </div>
  );
}
