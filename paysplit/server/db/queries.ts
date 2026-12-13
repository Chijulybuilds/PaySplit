import "server-only";
import type { LedgerKind, Prisma } from "@prisma/client";
import { nextPayday } from "@/lib/dates";
import { checkRuleBudget } from "@/lib/rule-form";
import { transferStatusLabel, type StatementRow } from "@/lib/statement";
import { db } from "./prisma";

export const PAGE_SIZE = 10;
export type ActivityFilter = "all" | "wallet" | "beneficiary";

/** What the app shell (top bar) needs on every page. */
export async function getShell(userId: string) {
  const [user, unread] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: userId },
      select: { name: true, image: true, kycStatus: true },
    }),
    db.notification.count({ where: { userId, readAt: null } }),
  ]);
  return { user, unread };
}

export async function getRecipients(userId: string) {
  return db.recipient.findMany({ where: { userId }, orderBy: { createdAt: "desc" } });
}

export async function getWallets(userId: string) {
  return db.wallet.findMany({ where: { userId }, orderBy: { createdAt: "asc" } });
}

const WALLET_KINDS: LedgerKind[] = ["SPLIT_SAVINGS", "WALLET_MOVE"];
const BENEFICIARY_KINDS: LedgerKind[] = ["SPLIT_TRANSFER", "TRANSFER_REVERSAL"];

function activityWhere(userId: string, filter: ActivityFilter, q?: string): Prisma.LedgerEntryWhereInput {
  const where: Prisma.LedgerEntryWhereInput = { userId, account: "WALLET" };
  if (filter === "wallet") where.kind = { in: WALLET_KINDS };
  if (filter === "beneficiary") where.kind = { in: BENEFICIARY_KINDS };
  const term = q?.trim();
  if (term) {
    where.OR = [
      { reference: { contains: term, mode: "insensitive" } },
      { description: { contains: term, mode: "insensitive" } },
      { counterparty: { contains: term, mode: "insensitive" } },
      { category: { contains: term, mode: "insensitive" } },
    ];
  }
  return where;
}

/** The main-balance activity feed (money in, to wallets, to beneficiaries). */
export async function getActivity(
  userId: string,
  opts: { filter?: ActivityFilter; q?: string; page?: number; pageSize?: number } = {},
) {
  const filter = opts.filter ?? "all";
  const pageSize = opts.pageSize ?? PAGE_SIZE;
  const page = Math.max(1, opts.page ?? 1);
  const where = activityWhere(userId, filter, opts.q);
  const [total, rows] = await Promise.all([
    db.ledgerEntry.count({ where }),
    db.ledgerEntry.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { transfer: { select: { status: true } } },
    }),
  ]);
  return { rows, total, page, pageSize, pages: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Everything for the CSV statement (capped, newest first). */
export async function getStatementRows(
  userId: string,
  range: { from?: Date; to?: Date } = {},
  cap = 5000,
): Promise<StatementRow[]> {
  const rows = await db.ledgerEntry.findMany({
    where: {
      userId,
      account: "WALLET",
      ...(range.from || range.to ? { createdAt: { gte: range.from, lte: range.to } } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: cap,
    include: { transfer: { select: { status: true } } },
  });
  return rows.map((r) => ({
    reference: r.reference,
    date: r.createdAt,
    description: r.description,
    counterparty: r.counterparty,
    category: r.category,
    status: transferStatusLabel(r.transfer?.status),
    direction: r.direction,
    amountKobo: r.amountKobo,
    balanceAfterKobo: r.balanceAfterKobo,
  }));
}

/** One receipt, scoped to its owner. Returns null for other people's references. */
export async function getReceipt(userId: string, reference: string) {
  const entry = await db.ledgerEntry.findFirst({
    where: { userId, reference },
    include: {
      transfer: { include: { recipient: true } },
      cycle: { include: { incomeEvent: true } },
      wallet: true,
    },
  });
  if (!entry) return null;
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { name: true, virtualAccountNumber: true, virtualAccountBank: true },
  });
  return { entry, user };
}

export async function getWalletDetail(
  userId: string,
  walletId: string,
  opts: { filter?: "all" | "allocated" | "moved"; q?: string; page?: number } = {},
) {
  const wallet = await db.wallet.findFirst({ where: { id: walletId, userId } });
  if (!wallet) return null;

  const filter = opts.filter ?? "all";
  const page = Math.max(1, opts.page ?? 1);
  const where: Prisma.LedgerEntryWhereInput = { userId, walletId, account: "SAVINGS" };
  if (filter === "allocated") where.kind = "SPLIT_SAVINGS";
  if (filter === "moved") where.kind = "WALLET_MOVE";
  const term = opts.q?.trim();
  if (term) {
    where.OR = [
      { reference: { contains: term, mode: "insensitive" } },
      { description: { contains: term, mode: "insensitive" } },
    ];
  }

  const [total, rows, allocated, moved, rule] = await Promise.all([
    db.ledgerEntry.count({ where }),
    db.ledgerEntry.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.ledgerEntry.aggregate({
      where: { walletId, userId, account: "SAVINGS", kind: "SPLIT_SAVINGS" },
      _sum: { amountKobo: true },
    }),
    db.ledgerEntry.aggregate({
      where: { walletId, userId, account: "SAVINGS", kind: "WALLET_MOVE", direction: "DEBIT" },
      _sum: { amountKobo: true },
    }),
    db.splitRuleItem.findFirst({ where: { walletId, rule: { userId } }, orderBy: { createdAt: "desc" } }),
  ]);

  return {
    wallet,
    rows,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    totalAllocatedKobo: allocated._sum.amountKobo ?? 0,
    totalMovedBackKobo: moved._sum.amountKobo ?? 0,
    rule,
  };
}

export async function getRules(userId: string) {
  const [user, items, wallets, recipients] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: userId }, select: { salaryAmountKobo: true } }),
    db.splitRuleItem.findMany({
      where: { rule: { userId } },
      orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
      include: { wallet: true, recipient: true },
    }),
    getWallets(userId),
    getRecipients(userId),
  ]);

  // "Allocated this month": what each rule actually moved since the 1st (UTC).
  const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
  const cycles = await db.cycle.findMany({
    where: { userId, createdAt: { gte: monthStart } },
    select: { ruleSnapshot: true },
  });
  const perItem = new Map<string, number>();
  for (const c of cycles) {
    const snap = c.ruleSnapshot as { allocations?: { itemId: string; amountKobo: number }[] } | null;
    for (const a of snap?.allocations ?? []) perItem.set(a.itemId, (perItem.get(a.itemId) ?? 0) + a.amountKobo);
  }

  const active = items.filter((i) => i.active);
  const budget = checkRuleBudget(
    active.map((i) => ({ mode: i.mode, valueBps: i.valueBps, amountKobo: i.amountKobo })),
    user.salaryAmountKobo,
  );
  const baselineKobo = user.salaryAmountKobo;
  const allocatedKobo = budget.ok ? budget.allocatedKobo : null;

  return {
    items: items.map((i) => ({ ...i, monthKobo: perItem.get(i.id) ?? 0 })),
    wallets,
    recipients,
    baselineKobo,
    allocatedKobo,
  };
}

export async function getDashboard(userId: string) {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  const [wallets, rules, activity, pendingIncome, openTransfers, flow] = await Promise.all([
    getWallets(userId),
    db.splitRuleItem.findMany({ where: { rule: { userId }, active: true }, include: { wallet: true, recipient: true } }),
    getActivity(userId, { pageSize: 5 }),
    db.incomeEvent.count({ where: { userId, status: "PENDING" } }),
    db.transfer.count({ where: { userId, status: { in: ["PENDING", "FAILED"] } } }),
    db.ledgerEntry.findMany({
      where: { userId, account: "WALLET", kind: { in: ["SPLIT_SAVINGS", "SPLIT_TRANSFER"] }, createdAt: { gte: monthsAgo(8) } },
      select: { kind: true, amountKobo: true, createdAt: true },
    }),
  ]);

  const baseline = user.salaryAmountKobo;
  const budget = checkRuleBudget(
    rules.map((r) => ({ mode: r.mode, valueBps: r.valueBps, amountKobo: r.amountKobo })),
    baseline,
  );
  const allocatedKobo = budget.ok ? budget.allocatedKobo : null;

  // Planned split per destination type, for the donut.
  const planned = { wallets: 0, beneficiaries: 0 };
  if (baseline) {
    for (const r of rules) {
      const amt = r.mode === "PERCENT" ? Math.floor((baseline * (r.valueBps ?? 0)) / 10_000) : (r.amountKobo ?? 0);
      if (r.destinationType === "SAVINGS") planned.wallets += amt;
      else planned.beneficiaries += amt;
    }
  }

  // Cash-flow chart: last 9 months, wallets vs beneficiaries.
  const months: { key: string; label: string; wallets: number; beneficiaries: number }[] = [];
  for (let i = 8; i >= 0; i--) {
    const d = monthsAgo(i);
    months.push({
      key: `${d.getUTCFullYear()}-${d.getUTCMonth()}`,
      label: d.toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" }),
      wallets: 0,
      beneficiaries: 0,
    });
  }
  for (const e of flow) {
    const slot = months.find((m) => m.key === `${e.createdAt.getUTCFullYear()}-${e.createdAt.getUTCMonth()}`);
    if (!slot) continue;
    if (e.kind === "SPLIT_SAVINGS") slot.wallets += e.amountKobo;
    else slot.beneficiaries += e.amountKobo;
  }

  const totalInWallets = wallets.reduce((s, w) => s + w.balanceKobo, 0);
  return {
    user,
    wallets,
    ruleCount: rules.length,
    allocatedKobo,
    baseline,
    planned,
    totalInWallets,
    activity: activity.rows,
    nextRun: nextPayday(user.paydayDom),
    fundAvailable: baseline != null ? user.walletKobo >= baseline : user.walletKobo > 0,
    pendingIncome,
    openTransfers,
    flow: months,
    beneficiaryCount: await db.recipient.count({ where: { userId } }),
  };
}

function monthsAgo(n: number): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - n, 1));
}

export async function getAccountPage(userId: string) {
  return db.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      kycStatus: true,
      virtualAccountNumber: true,
      virtualAccountBank: true,
      virtualAccountName: true,
      walletKobo: true,
    },
  });
}

/** "All wallet activity": money in/out of every savings wallet. */
export async function getWalletActivity(
  userId: string,
  opts: { filter?: "all" | "in" | "out"; page?: number } = {},
) {
  const page = Math.max(1, opts.page ?? 1);
  const where: Prisma.LedgerEntryWhereInput = { userId, account: "SAVINGS" };
  if (opts.filter === "in") where.direction = "CREDIT";
  if (opts.filter === "out") where.direction = "DEBIT";
  const [total, rows] = await Promise.all([
    db.ledgerEntry.count({ where }),
    db.ledgerEntry.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { wallet: { select: { name: true } } },
    }),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}
