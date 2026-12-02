"use server";

import { headers } from "next/headers";

import { runAction } from "@/lib/action";
import type { ActionResult } from "@/lib/errors";
import { clearSessionCookie, setSessionCookie } from "@/lib/session";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  tokenSchema,
} from "@/lib/validation";
import { authService } from "@/services/auth-service";

export async function registerAction(raw: unknown): Promise<ActionResult> {
  return runAction(registerSchema, raw, (input) => authService.register(input));
}

export async function loginAction(raw: unknown): Promise<ActionResult> {
  return runAction(loginSchema, raw, async (input) => {
    const claims = await authService.login(input.email, input.password);
    await setSessionCookie(claims);
  });
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
}

export async function forgotPasswordAction(raw: unknown): Promise<ActionResult> {
  const requestedIp = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  return runAction(forgotPasswordSchema, raw, (input) =>
    authService.requestPasswordReset(input.email, requestedIp),
  );
}

export async function resetPasswordAction(raw: unknown): Promise<ActionResult> {
  return runAction(resetPasswordSchema, raw, (input) =>
    authService.resetPassword(input.token, input.password),
  );
}

export async function verifyEmailAction(raw: unknown): Promise<ActionResult> {
  return runAction(tokenSchema, raw, (input) => authService.verifyEmail(input.token));
}
