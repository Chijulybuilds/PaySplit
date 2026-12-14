"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FieldError, Hint, Input, Label, Select } from "@/components/ui/field";
import { WALLET_CATEGORIES } from "@/lib/wallet-categories";
import {
  createWalletAction,
  deleteWalletAction,
  moveMoneyAction,
  updateWalletAction,
} from "@/server/actions/wallets";

export interface WalletLite {
  id: string;
  name: string;
  category: string;
  goalNaira: string;
}

export function WalletDialogButton({
  wallet,
  variant = "primary",
  children,
}: {
  wallet?: WalletLite;
  variant?: "primary" | "outline";
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const input = { name: f.get("name"), category: f.get("category"), goal: f.get("goal") ?? "" };
    start(async () => {
      const res = wallet ? await updateWalletAction(wallet.id, input) : await createWalletAction(input);
      if (!res.ok) return setError(res.error);
      toast.success(wallet ? "Wallet updated." : "Wallet created.");
      setOpen(false);
      setError("");
      router.refresh();
    });
  }

  const cls =
    variant === "primary"
      ? "bg-brand-strong text-white hover:bg-brand-700"
      : "border border-hair bg-white text-fg hover:bg-gray-50";

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-medium ${cls}`}>
        {children}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={wallet ? "Edit wallet" : "Create wallet"} description="Wallets hold the money your split rules set aside.">
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div>
            <Label htmlFor="w-name">Wallet name</Label>
            <Input id="w-name" name="name" defaultValue={wallet?.name} placeholder="Emergency fund" required maxLength={40} />
          </div>
          <div>
            <Label htmlFor="w-cat">Category</Label>
            <Select id="w-cat" name="category" defaultValue={wallet?.category ?? "General"}>
              {WALLET_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="w-goal">Target amount (₦, optional)</Label>
            <Input id="w-goal" name="goal" inputMode="decimal" defaultValue={wallet?.goalNaira} placeholder="2,500,000" />
            <Hint>We use it to show your progress.</Hint>
          </div>
          <FieldError message={error} />
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? "Saving…" : wallet ? "Save changes" : "Create wallet"}
          </Button>
        </form>
      </Dialog>
    </>
  );
}

export function MoveMoneyButton({ walletId, name, balanceNaira }: { walletId: string; name: string; balanceNaira: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [dir, setDir] = useState<"to_main" | "from_main">("to_main");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const res = await moveMoneyAction(walletId, amount, dir);
      if (!res.ok) return setError(res.error);
      toast.success("Money moved.");
      setOpen(false);
      setAmount("");
      setError("");
      router.refresh();
    });
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>Move</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Move money" description={`${name} has ${balanceNaira} available.`}>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Direction</legend>
            <div className="grid grid-cols-2 gap-2">
              {([["to_main", "Wallet → main balance"], ["from_main", "Main balance → wallet"]] as const).map(([v, l]) => (
                <label key={v} className={`cursor-pointer rounded-xl border p-3 text-sm ${dir === v ? "border-brand-strong bg-brand-50 font-medium" : "border-hair"}`}>
                  <input type="radio" name="dir" value={v} checked={dir === v} onChange={() => setDir(v)} className="sr-only" />
                  {l}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <Label htmlFor="m-amt">Amount (₦)</Label>
            <Input id="m-amt" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="50,000" />
          </div>
          <FieldError message={error} />
          <Button type="submit" size="lg" className="w-full" disabled={pending || !amount}>
            {pending ? "Moving…" : "Move money"}
          </Button>
        </form>
      </Dialog>
    </>
  );
}

export function DeleteWalletButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      variant="danger"
      disabled={pending}
      onClick={() => {
        if (!confirm(`Delete "${name}"? A wallet can only be deleted when it is empty and no rule uses it.`)) return;
        start(async () => {
          const res = await deleteWalletAction(id);
          if (!res.ok) return void toast.error(res.error);
          toast.success("Wallet deleted.");
          router.push("/wallets");
        });
      }}
    >
      Delete
    </Button>
  );
}
