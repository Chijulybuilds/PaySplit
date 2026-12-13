import { NextResponse, type NextRequest } from "next/server";
import { buildStatementCsv } from "@/lib/statement";
import { getCurrentUser } from "@/server/auth/session";
import { getStatementRows } from "@/server/db/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseDay(value: string | null, endOfDay = false): Date | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const d = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

/** CSV statement of the signed-in user's main balance. `?from=YYYY-MM-DD&to=YYYY-MM-DD` optional. */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorised" }, { status: 401 });

  const { searchParams } = request.nextUrl;
  const rows = await getStatementRows(user.id, {
    from: parseDay(searchParams.get("from")),
    to: parseDay(searchParams.get("to"), true),
  });

  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(buildStatementCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="paysplit-statement-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
