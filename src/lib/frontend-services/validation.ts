/**
 * Shared customer/admin input rules. These are intentionally dependency-free so
 * they can be reused by React forms, Zod schemas and service-layer checks.
 */

export const MOBILE_DIGIT_COUNT = 10;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Indian GSTIN: 2-digit state code, 10-character PAN, entity code, `Z`, check character. */
export const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/;

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

/** Keeps only mobile digits and prevents pasting more than 10 characters. */
export function sanitizeMobileNumber(value: string): string {
  return digitsOnly(value).slice(0, MOBILE_DIGIT_COUNT);
}

export function isValidMobileNumber(value: string): boolean {
  return new RegExp(`^\\d{${MOBILE_DIGIT_COUNT}}$`).test(value);
}

/** GSTINs are case-insensitive while typing but stored/displayed in uppercase. */
export function normalizeGstin(value: string): string {
  return value.trim().toUpperCase();
}

export function isValidGstin(value: string): boolean {
  return GSTIN_PATTERN.test(normalizeGstin(value));
}
