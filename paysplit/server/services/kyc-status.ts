import { db } from "@/server/db/prisma";

export async function isVerified(userId: string): Promise<boolean> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { kycStatus: true } });
  return user?.kycStatus === "VERIFIED";
}
