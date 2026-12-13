import { db } from "@/server/db/prisma";
import { getProvider } from "@/server/providers";
import { runPendingCycles } from "./cycle.service";
import {
  applyTransferResult,
  executeTransfer,
  MAX_TRANSFER_ATTEMPTS,
  reverseTransfer,
} from "./payout.service";

/**
 * The scheduled job (Vercel Cron) and the "Run cycle now" button both call
 * this. It is safe to run as often as you like.
 *
 *  1. split income that has been waiting (e.g. it arrived before a rule existed)
 *  2. re-check transfers the provider hasn't confirmed (in case a webhook was missed)
 *  3. retry failed transfers; after MAX attempts, refund them to the wallet
 */
export async function sweep(userId?: string) {
  const scope = userId ? { userId } : {};
  const summary = { cyclesRun: 0, transfersSynced: 0, transfersRetried: 0, transfersRefunded: 0 };

  const cycles = await runPendingCycles(userId);
  summary.cyclesRun = cycles.filter((c) => c.outcome.status === "RAN").length;

  const stale = await db.transfer.findMany({
    where: {
      ...scope,
      status: "PENDING",
      providerRef: { not: null },
      updatedAt: { lt: new Date(Date.now() - 60_000) },
    },
    take: 50,
  });
  const provider = getProvider();
  for (const t of stale) {
    try {
      const current = t.providerRef ? await provider.lookupTransfer(t.providerRef) : null;
      if (!current) continue;
      await applyTransferResult(t.id, current);
      summary.transfersSynced++;
    } catch (e) {
      console.error("[sweep] verify failed", t.id, e);
    }
  }

  const failed = await db.transfer.findMany({ where: { ...scope, status: "FAILED" }, take: 50 });
  for (const t of failed) {
    if (t.attempts >= MAX_TRANSFER_ATTEMPTS) {
      // Never refund money that may have actually gone out: ask the provider first.
      try {
        const last = t.providerRef ? await provider.lookupTransfer(t.providerRef) : null;
        if (last && (last.status === "success" || last.status === "pending")) {
          await applyTransferResult(t.id, last);
          continue;
        }
      } catch (e) {
        console.error("[sweep] could not confirm before refund; skipping", t.id, e);
        continue;
      }
      await reverseTransfer(t.userId, t.id).catch((e) => console.error("[sweep] refund failed", t.id, e));
      summary.transfersRefunded++;
    } else {
      await executeTransfer(t.id);
      summary.transfersRetried++;
    }
  }

  return summary;
}
