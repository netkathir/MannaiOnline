/** Display form of an Indian mobile number: "+91 98400 12345". Other values are returned unchanged. */
export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  const local = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return local.length === 10 ? `+91 ${local.slice(0, 5)} ${local.slice(5)}` : value.trim();
}
