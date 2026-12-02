/**
 * Registration email verification (frontend simulation).
 *
 * FSD portal module 1: "Register customer accounts with email verification".
 * A 6-digit code is issued per email address and expires after 10 minutes. No
 * email can leave the browser, so the verification screen shows the code and
 * says so; a real backend replaces this with an emailed code.
 */

export const VERIFICATION_KEY = "mannaionline.v1.email-verification";
export const VERIFICATION_TTL_MS = 10 * 60 * 1000;

export interface VerificationEntry {
  code: string;
  expiresAt: number;
}

export type VerificationStore = Record<string, VerificationEntry>;

export const EMPTY_VERIFICATION_STORE: VerificationStore = {};

export const verificationKey = (email: string) => email.trim().toLowerCase();

export function newVerificationEntry(now = Date.now()): VerificationEntry {
  return { code: String(Math.floor(100000 + Math.random() * 900000)), expiresAt: now + VERIFICATION_TTL_MS };
}

export type CodeCheck = "ok" | "wrong" | "expired" | "none";

export function checkVerificationCode(store: VerificationStore, email: string, code: string, now = Date.now()): CodeCheck {
  const entry = store[verificationKey(email)];
  if (!entry) return "none";
  if (now > entry.expiresAt) return "expired";
  return entry.code === code.trim() ? "ok" : "wrong";
}
