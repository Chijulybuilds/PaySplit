import { Prisma, type IncomeSource } from "@prisma/client";
import { AppError } from "@/lib/errors";
import { MAX_INCOME_KOBO } from "@/lib/money";
import { db } from "@/server/db/prisma";
import { postEntry } from "./ledger.service";

export function isUniqueViolation(e: unknown): boolean {
  return (
    (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") ||
    (e instanceof Error && /unique constraint/i.test(e.message))
  );
}

export interface RecordIncomeInput {
  userId: string;
  amountKobo: number;
  source: IncomeSource;
  /** Unique per real-world payment. Replaying the same ref is a no-op. */
  providerRef: string;
  note?: string;
  /** Who paid, when known (shown in the history). */
  counterparty?: string;
}

/**
 * Credit incoming money to the user's wallet exactly once.
 * `providerRef` is unique in the database, so webhook retries, a callback
 * landing alongside a webhook, or a double click can never double-credit.
 */
export async function recordIncome(input: RecordIncomeInput) {
  if (!Number.isSafeInteger(input.amountKobo) || input.amountKobo <= 0) {
    throw new AppError("Amount must be greater than zero.", "INVALID_AMOUNT");
  }
  if (input.amountKobo > MAX_INCOME_KOBO) {
    throw new AppError("Amount is above the NGN 10,000,000 limit for a single payment.", "AMOUNT_TOO_LARGE");
  }

  try {
    const event = await db.$transaction(async (tx) => {
      const created = await tx.incomeEvent.create({
        data: {
          userId: input.userId,
          amountKobo: input.amountKobo,
          source: input.source,
          providerRef: input.providerRef,
          note: input.note,
        },
      });
      await postEntry(tx, {
        userId: input.userId,
        account: "WALLET",
        direction: "CREDIT",
        amountKobo: input.amountKobo,
        kind: "INCOME",
        description: input.note ?? (input.source === "SIMULATED" ? "Simulated salary" : "Salary received"),
        counterparty: input.counterparty ?? (input.source === "SIMULATED" ? "Test deposit" : "Salary"),
        category: "Salary",
      });
      return created;
    });
    return { event, duplicate: false as const };
  } catch (e) {
    if (isUniqueViolation(e)) {
      const existing = await db.incomeEvent.findUnique({ where: { providerRef: input.providerRef } });
      if (existing) return { event: existing, duplicate: true as const };
    }
    throw e;
  }
}
