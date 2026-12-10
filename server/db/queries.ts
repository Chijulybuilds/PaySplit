import "server-only";
import { db } from "./prisma";

export async function getDashboardData(userId: string) {
  const [user, rule, cycles, ledger, pendingIncome, openTransfers, savingsSeries] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: userId },
      select: { walletKobo: true, savingsKobo: true, name: true, email: true },
    }),
    db.splitRule.findFirst({
      where: { userId, active: true },
      orderBy: { updatedAt: "desc" },
      include: { items: { orderBy: { position: "asc" } } },
    }),
    db.cycle.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { transfers: { orderBy: { createdAt: "asc" } } },
    }),
    db.ledgerEntry.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 8 }),
    db.incomeEvent.count({ where: { userId, status: "PENDING" } }),
    db.transfer.count({ where: { userId, status: { in: ["PENDING", "FAILED"] } } }),
    db.ledgerEntry.findMany({
      where: { userId, account: "SAVINGS" },
      orderBy: { createdAt: "asc" },
      take: 30,
      select: { balanceAfterKobo: true, createdAt: true },
    }),
  ]);

  return { user, rule, cycles, ledger, pendingIncome, openTransfers, savingsSeries };
}

export async function getRecipients(userId: string) {
  return db.recipient.findMany({ where: { userId }, orderBy: { createdAt: "desc" } });
}

export async function getRuleForEdit(userId: string) {
  return db.splitRule.findFirst({
    where: { userId, active: true },
    orderBy: { updatedAt: "desc" },
    include: { items: { orderBy: { position: "asc" } } },
  });
}

export async function getCycles(userId: string, take = 25) {
  return db.cycle.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take,
    include: { transfers: { orderBy: { createdAt: "asc" } }, incomeEvent: true },
  });
}

export async function getLedger(userId: string, take = 60) {
  return db.ledgerEntry.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take });
}
