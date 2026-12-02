import "server-only";

import { cookies } from "next/headers";

import { env, isProduction } from "@/config/env";
import {
  createSessionToken,
  verifySessionToken,
  type SessionClaims,
} from "@/lib/session-token";

/** Distinct from the admin cookie name and secret: a customer cookie is never a staff cookie. */
export const SESSION_COOKIE_NAME = "tc_session";

const baseCookie = {
  name: SESSION_COOKIE_NAME,
  httpOnly: true,
  sameSite: "lax",
  secure: isProduction,
  path: "/",
} as const;

export async function setSessionCookie(claims: SessionClaims): Promise<void> {
  (await cookies()).set({
    ...baseCookie,
    value: createSessionToken(claims, env.CUSTOMER_AUTH_SECRET, env.SESSION_MAX_AGE_SECONDS),
    maxAge: env.SESSION_MAX_AGE_SECONDS,
  });
}

export async function readSessionClaims(): Promise<SessionClaims | null> {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  return token ? verifySessionToken(token, env.CUSTOMER_AUTH_SECRET) : null;
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).set({ ...baseCookie, value: "", maxAge: 0 });
}
