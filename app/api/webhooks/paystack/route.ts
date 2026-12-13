import { NextResponse, type NextRequest } from "next/server";
import { serverEnv } from "@/lib/env";
import { db } from "@/server/db/prisma";
import { verifySignature } from "@/server/providers/paystack/webhook";
import { runCycleForIncome } from "@/server/services/cycle.service";
import { isUniqueViolation, recordIncome } from "@/server/services/income.service";
import { applyTransferResult } from "@/server/services/payout.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface PaystackEvent {
  event: string;
  data: {
    id?: number;
    reference?: string;
    amount?: number;
    status?: string;
    reason?: string;
    transfer_code?: string;
    metadata?: { userId?: string } | null;
  };
}

/**
 * Paystack webhook receiver.
 *  1. verify the HMAC-SHA512 signature over the RAW body
 *  2. record the delivery in WebhookEvent (unique key = idempotency)
 *  3. act on it: money in (charge.success) or transfer status updates
 * Responds 200 for anything it has already processed so Paystack stops retrying.
 */
export async function POST(request: NextRequest) {
  const secret = serverEnv().PAYSTACK_SECRET_KEY;
  if (!secret) return NextResponse.json({ error: "webhook not configured" }, { status: 503 });

  const rawBody = await request.text();
  if (!verifySignature(rawBody, request.headers.get("x-paystack-signature"), secret)) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let payload: PaystackEvent;
  try {
    payload = JSON.parse(rawBody) as PaystackEvent;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const providerKey = `${payload.event}:${payload.data.reference ?? payload.data.id ?? "unknown"}`;

  try {
    await db.webhookEvent.create({
      data: { providerKey, event: payload.event, payload: payload as object },
    });
  } catch (e) {
    if (!isUniqueViolation(e)) throw e;
    const existing = await db.webhookEvent.findUnique({ where: { providerKey } });
    if (existing?.processedAt) return NextResponse.json({ received: true, duplicate: true });
    // seen but never finished processing: fall through and try again
  }

  try {
    await handleEvent(payload);
    await db.webhookEvent.update({ where: { providerKey }, data: { processedAt: new Date() } });
    return NextResponse.json({ received: true });
  } catch (e) {
    console.error("[webhook] processing failed", providerKey, e);
    // 500 makes Paystack retry later
    return NextResponse.json({ error: "processing failed" }, { status: 500 });
  }
}

async function handleEvent({ event, data }: PaystackEvent) {
  switch (event) {
    case "charge.success": {
      const userId = data.metadata?.userId;
      if (!userId || !data.reference || !data.amount) return;
      const user = await db.user.findUnique({ where: { id: userId } });
      if (!user) return;

      const { event: income } = await recordIncome({
        userId,
        amountKobo: data.amount,
        source: "PAYSTACK",
        providerRef: data.reference,
        note: "Salary received via Paystack",
      });
      await runCycleForIncome(income.id);
      return;
    }

    case "transfer.success":
    case "transfer.failed":
    case "transfer.reversed": {
      if (!data.reference) return;
      // Paystack echoes the per-attempt reference we sent; stale attempts match nothing and are ignored.
      const transfer = await db.transfer.findUnique({ where: { providerRef: data.reference } });
      if (!transfer) return;

      await applyTransferResult(transfer.id, {
        status:
          event === "transfer.success" ? "success" : event === "transfer.failed" ? "failed" : "reversed",
        transferCode: data.transfer_code ?? null,
        reason: data.reason,
      });
      return;
    }

    default:
      return; // ignore events we don't use
  }
}
