import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/server/auth/session";
import { getProvider } from "@/server/providers";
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
  if (!reference) return NextResponse.redirect(`${origin}/account?error=missing_reference`);

  try {
    const provider = getProvider();
    if (!provider.checkout) return NextResponse.redirect(`${origin}/account?error=verification_failed`);
    let amountKobo: number;

    if (provider.id === "mock") {
      // Mock mode has no Paystack to ask; accept our own bounce, same user only.
      if (searchParams.get("mock_user") !== user.id) throw new Error("mock user mismatch");
      amountKobo = Number(searchParams.get("mock_amount"));
    } else {
      const payment = await provider.checkout.verify(reference);
      if (!payment.paid) return NextResponse.redirect(`${origin}/account?error=payment_not_completed`);
      if (payment.userId && payment.userId !== user.id) throw new Error("payment belongs to another user");
      amountKobo = payment.amountKobo;
    }

    const { event } = await recordIncome({
      userId: user.id,
      amountKobo,
      source: provider.id === "paystack" ? "PAYSTACK" : "SIMULATED",
      providerRef: reference,
      note: `Salary received via ${provider.label} checkout`,
    });
    await runCycleForIncome(event.id);
    return NextResponse.redirect(`${origin}/dashboard?received=1`);
  } catch (e) {
    console.error("[paystack callback]", e);
    return NextResponse.redirect(`${origin}/account?error=verification_failed`);
  }
}
