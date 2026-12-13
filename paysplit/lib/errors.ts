import { ZodError } from "zod";

/** Errors safe to show to the end user. Anything else is logged and masked. */
export class AppError extends Error {
  constructor(
    message: string,
    public readonly code: string = "APP_ERROR",
    public readonly status: number = 400,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function toUserMessage(error: unknown): string {
  if (error instanceof AppError) return error.message;
  // Validation errors from Zod are written for people: show the first one.
  if (error instanceof ZodError) return error.issues[0]?.message ?? "Check the form and try again.";
  console.error("[unexpected]", error);
  return "Something went wrong. Please try again.";
}

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export function ok<T>(data: T): ActionResult<T>;
export function ok(): ActionResult<undefined>;
export function ok<T>(data?: T): ActionResult<T | undefined> {
  return { ok: true, data };
}

export function fail(error: unknown): { ok: false; error: string } {
  return { ok: false, error: toUserMessage(error) };
}
