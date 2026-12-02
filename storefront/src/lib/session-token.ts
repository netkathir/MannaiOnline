import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signed customer session token (HMAC-SHA256 with a fixed algorithm, not a JWT).
 * It holds only the account public id, a token version and an expiry; account
 * status is re-read from the database on every request, so deactivation and
 * password changes take effect immediately.
 */

export interface SessionClaims {
  readonly accountPublicId: string;
  readonly tokenVersion: number;
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createSessionToken(
  claims: SessionClaims,
  secret: string,
  maxAgeSeconds: number,
  now = new Date(),
): string {
  const payload = Buffer.from(
    JSON.stringify({
      u: claims.accountPublicId,
      v: claims.tokenVersion,
      e: now.getTime() + maxAgeSeconds * 1000,
    }),
  ).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

export function verifySessionToken(
  token: string,
  secret: string,
  now = new Date(),
): SessionClaims | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, signature] = parts as [string, string];

  const expected = Buffer.from(sign(payload, secret));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;

  try {
    const data: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof data !== "object" || data === null) return null;
    const { u, v, e } = data as Record<string, unknown>;
    if (typeof u !== "string" || typeof v !== "number" || typeof e !== "number") return null;
    if (e <= now.getTime()) return null;
    return { accountPublicId: u, tokenVersion: v };
  } catch {
    return null;
  }
}
