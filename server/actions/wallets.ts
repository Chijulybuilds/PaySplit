"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AppError, fail, ok, type ActionResult } from "@/lib/errors";
import { nairaToKobo } from "@/lib/money";
import { amountNairaSchema, idSchema } from "@/lib/schemas";
import { requireUser } from "@/server/auth/session";
import { createWallet, deleteWallet, moveMoney, updateWallet } from "@/server/services/wallet.service";

export const WALLET_CATEGORIES = ["General", "Vacation", "Emergency", "Investment", "Rent", "Education"] as const;

export const walletSchema = z.object({
  name: z.string().trim().min(1, "Name your wallet").max(40, "Keep the name under 40 characters"),
  category: z.enum(WALLET_CATEGORIES),
  goal: z.string().trim().optional(),
});

function goalToKobo(goal?: string): number | null {
  if (!goal) return null;
  const kobo = nairaToKobo(goal.replace(/[,\s₦]/g, ""));
  if (kobo == null || kobo <= 0) throw new AppError("Enter the goal as an amount in naira, like 2,500,000.", "INVALID_GOAL");
  return kobo;
}

function refresh() {
  for (const p of ["/wallets", "/dashboard", "/rules"]) revalidatePath(p);
}

export async function createWalletAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const v = walletSchema.parse(input);
    const wallet = await createWallet(user.id, { name: v.name, category: v.category, goalKobo: goalToKobo(v.goal) });
    refresh();
    return ok({ id: wallet.id });
  } catch (e) {
    return fail(e);
  }
}

export async function updateWalletAction(id: string, input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const v = walletSchema.parse(input);
    await updateWallet(user.id, idSchema.parse(id), { name: v.name, category: v.category, goalKobo: goalToKobo(v.goal) });
    refresh();
    return ok();
  } catch (e) {
    return fail(e);
  }
}

export async function deleteWalletAction(id: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await deleteWallet(user.id, idSchema.parse(id));
    refresh();
    return ok();
  } catch (e) {
    return fail(e);
  }
}

export async function moveMoneyAction(
  walletId: string,
  amountNaira: string,
  direction: "to_main" | "from_main",
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await moveMoney(
      user.id,
      idSchema.parse(walletId),
      amountNairaSchema.parse(amountNaira),
      z.enum(["to_main", "from_main"]).parse(direction),
    );
    refresh();
    return ok();
  } catch (e) {
    return fail(e);
  }
}
