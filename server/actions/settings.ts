"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AppError, fail, ok, type ActionResult } from "@/lib/errors";
import { nairaToKobo } from "@/lib/money";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/db/prisma";
import { normalisePhone } from "@/server/services/kyc.service";

const settingsSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?234|0)?[789][01]\d{8}$/, "Enter a valid Nigerian mobile number")
    .optional()
    .or(z.literal("")),
  employer: z.string().trim().max(80).optional(),
  salary: z.string().trim().optional(),
  payday: z.coerce.number().int().min(1).max(28).optional(),
  notifyInApp: z.boolean(),
  notifyEmail: z.boolean(),
});

export async function saveSettingsAction(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const v = settingsSchema.parse(input);

    let salaryAmountKobo: number | null = null;
    if (v.salary) {
      const kobo = nairaToKobo(v.salary.replace(/[,\s₦]/g, ""));
      if (kobo == null || kobo <= 0) throw new AppError("Enter your monthly salary as an amount in naira.", "INVALID_SALARY");
      salaryAmountKobo = kobo;
    }

    await db.user.update({
      where: { id: user.id },
      data: {
        name: v.name,
        phone: v.phone ? normalisePhone(v.phone) : null,
        salaryEmployer: v.employer || null,
        salaryAmountKobo,
        paydayDom: v.payday ?? null,
        notifyInApp: v.notifyInApp,
        notifyEmail: v.notifyEmail,
      },
    });
    revalidatePath("/", "layout");
    return ok();
  } catch (e) {
    return fail(e);
  }
}
