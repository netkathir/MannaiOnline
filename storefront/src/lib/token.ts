import { createHash, randomBytes } from "node:crypto";

/** Random single-use tokens. Only the SHA-256 hash is stored. */
export function hashToken(plaintext: string): string {
  return createHash("sha256").update(plaintext, "utf8").digest("hex");
}

export function issueToken(): { plaintext: string; tokenHash: string } {
  const plaintext = randomBytes(32).toString("base64url");
  return { plaintext, tokenHash: hashToken(plaintext) };
}
