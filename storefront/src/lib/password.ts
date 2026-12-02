import "server-only";

import { hash, verify } from "@node-rs/argon2";

/** Argon2id with OWASP parameters (m=19 MiB, t=2, p=1); algorithm 2 is Argon2id. */
const OPTIONS = { algorithm: 2, memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const;

export async function hashPassword(plain: string): Promise<string> {
  return hash(plain, OPTIONS);
}

/** A malformed stored hash fails the check instead of throwing. */
export async function verifyPassword(stored: string, plain: string): Promise<boolean> {
  if (!stored || !plain) return false;
  try {
    return await verify(stored, plain, OPTIONS);
  } catch {
    return false;
  }
}
