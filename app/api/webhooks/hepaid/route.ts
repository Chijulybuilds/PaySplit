import { NextResponse, type NextRequest } from "next/server";
import { serverEnv } from "@/lib/env";
import { db } from "@/server/db/prisma";
import { mapTransferStatus } from "@/server/providers/hepaid";
import { verifyHePaidSignature } from "@/server/providers/hepaid/webhook";
import { creditDedicatedAccount } from "@/server/services/deposit.service";
import { isUniqueViolation } from "@/server/services/income.service";
import { applyTransferResult } from "@/server/services/payout.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface HePaidEvent {
  id: string;
  type: string;
  createdAt?: string;
  mode?: string;
  data: Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
}

/**
 * HePaid webhook receiver.
 *  1. verify `HePaid-Signature` (HMAC-SHA256 over `${t}.${rawBody}`, 5 min tolerance)
 *  2. record the delivery in WebhookEvent, keyed by the event id (idempotency)
 *  3. act on it: money into a dedicated account, or a transfer outcome
 * HePaid retries non-2xx responses for ~10 minutes, so anything that fails
 * to process returns 500 and anything already processed returns 200.
 */
export async function POST(request: NextRequest) {
  const secret = serverEnv().HEPAID_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "webhook not configured" }, { status: 503 });

  const rawBody = await request.text();
  if (!verifyHePaidSignature(rawBody, request.headers.get("hepaid-signature"), secret)) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let payload: HePaidEvent;
  try {
    payload = JSON.parse(rawBody) as HePaidEvent;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  // The console's "Send test" button fires a ping.
  if (payload.type === "ping") return NextResponse.json({ received: true });

  const eventId = request.headers.get("hepaid-event-id") ?? payload.id;
  if (!eventId) return NextResponse.json({ error: "missing event id" }, { status: 400 });
  const providerKey = `hepaid:${eventId}`;

  try {
    await db.webhookEvent.create({
      data: { providerKey, event: payload.type, payload: payload as object },
    });
  } catch (e) {
    if (!isUniqueViolation(e)) throw e;
    const existing = await db.webhookEvent.findUnique({ where: { providerKey } });
    if (existing?.processedAt) return NextResponse.json({ received: true, duplicate: true });
    // seen but never finished: fall through and try again
  }

  try {
    await handleEvent(payload);
    await db.webhookEvent.update({ where: { providerKey }, data: { processedAt: new Date() } });
    return NextResponse.json({ received: true });
  } catch (e) {
    console.error("[hepaid webhook] processing failed", providerKey, e);
    return NextResponse.json({ error: "processing failed" }, { status: 500 });
  }
}

async function handleEvent({ type, data }: HePaidEvent) {
  switch (type) {
    case "virtual_account.credited": {
      const tx = data.transaction;
      const reference: string | undefined = data.virtualAccount?.reference;
      if (!tx?.id || !reference) return;
      if (tx.currency && tx.currency !== "NGN") return;

      const user = await db.user.findUnique({ where: { virtualAccountRef: reference } });
      if (!user) {
        console.warn("[hepaid webhook] credit for unknown virtual account", reference);
        return; // acknowledge: retrying can't create the user
      }

      const amountKobo = Number(tx.amountPaid) > 0 ? Number(tx.amountPaid) : Number(tx.amount);
      await creditDedicatedAccount({
        userId: user.id,
        amountKobo,
        source: "HEPAID",
        providerRef: `hepaid:${tx.id}`, // unique per credit: replays are no-ops
        senderName: tx.sender?.accountName ? String(tx.sender.accountName) : undefined,
      });
      return;
    }

    case "transfer.succeeded":
    case "transfer.failed":
    case "transfer.reversed": {
      if (!data.reference) return;
      // We send `<reference>_a<n>` per attempt; events for stale attempts match nothing.
      const transfer = await db.transfer.findUnique({ where: { providerRef: String(data.reference) } });
      if (!transfer) return;

      await applyTransferResult(transfer.id, {
        status: mapTransferStatus(String(data.status ?? "")),
        transferCode: data.id ? String(data.id) : null,
        reason: data.failureReason ?? undefined,
      });
      return;
    }

    default:
      return; // events we don't use are acknowledged
  }
}
