import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/db/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Liveness check. Add `?deep=1` to also verify the database connection. */
export async function GET(request: NextRequest) {
  const body: Record<string, unknown> = { status: "ok", time: new Date().toISOString() };

  if (request.nextUrl.searchParams.get("deep") === "1") {
    try {
      await db.$queryRaw`select 1`;
      body.database = "ok";
    } catch (error) {
      console.error("[health] database connectivity check failed", error);
      body.database = "unreachable";
      return NextResponse.json({ ...body, status: "degraded" }, { status: 503 });
    }
  }
  return NextResponse.json(body);
}
