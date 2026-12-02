import "server-only";

import type { ZodType } from "zod";

import { AppError, type ActionResult, type FieldError } from "@/lib/errors";

function zodFieldErrors(issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>): FieldError[] {
  return issues.map((i) => ({ field: i.path.map(String).join("."), message: i.message }));
}

/** Validates raw input, runs the handler and maps thrown AppErrors to a result. */
export async function runAction<T, I>(
  schema: ZodType<I>,
  raw: unknown,
  handler: (input: I) => Promise<T>,
): Promise<ActionResult<T>> {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please correct the highlighted fields.",
      fieldErrors: zodFieldErrors(parsed.error.issues),
    };
  }
  try {
    return { ok: true, data: await handler(parsed.data) };
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false, message: error.message, fieldErrors: error.fieldErrors };
    }
    console.error("Unhandled action error", error);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
}
