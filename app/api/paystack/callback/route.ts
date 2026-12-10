import { NextResponse, type NextRequest } from "next/server";
import { isPaystackMock } from "@/lib/env";
import { getCurrentUser } from "@/server/auth/session";
import { verifyPayment } from "@/server/providers/paystack";
import { runCycleForIncome } from "@/server/services/cycle.service";
import { recordIncome } from "@/server/services/income.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Where Paystack's hosted checkout sends the browser after payment.
 * We verify the payment server-to-server (never trust the query string) and
 * credit it. The webhook may deliver the same payment too — `providerRef`
 * is unique, so whichever arrives second is a harmless no-op.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const reference = searchParams.get("reference") ?? searchParams.get("trxref");
  const user = await getCurrentUser();

  if (!user) return NextResponse.redirect(`${origin}/login`);
  if (!reference) return NextResponse.redirect(`${origin}/simulate?error=missing_reference`);

  try {
    let amountKobo: number;

    if (isPaystackMock()) {
      // Mock mode has no Paystack to ask; accept our own bounce, same user only.
      if (searchParams.get("mock_user") !== user.id) throw new Error("mock user mismatch");
      amountKobo = Number(searchParams.get("mock_amount"));
    } else {
      const payment = await verifyPayment(reference);
      if (!payment.paid) return NextResponse.redirect(`${origin}/simulate?error=payment_not_completed`);
      if (payment.userId && payment.userId !== user.id) throw new Error("payment belongs to another user");
      amountKobo = payment.amountKobo;
    }

    const { event } = await recordIncome({
      userId: user.id,
      amountKobo,
      source: "PAYSTACK",
      providerRef: reference,
      note: "Salary received via Paystack",
    });
    await runCycleForIncome(event.id);
    return NextResponse.redirect(`${origin}/dashboard?received=1`);
  } catch (e) {
    console.error("[paystack callback]", e);
    return NextResponse.redirect(`${origin}/simulate?error=verification_failed`);
  }
}
