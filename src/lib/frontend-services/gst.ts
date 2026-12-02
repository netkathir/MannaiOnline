import type { StoreSettings } from "@/types/commerce";

/**
 * GST rules (Global Parameters GP-03, one configured GST rate):
 * - GST is calculated only when "Enable GST" is on (GP-GST-01).
 * - Supplier and customer delivery state the same: CGST + SGST, half the rate each.
 * - Different states: IGST at the full rate.
 * - The type is decided from the supplier/store state and the delivery state (GP-GST-05).
 *
 * The supplier state comes from the first two digits of the organization GSTIN
 * (the standard GST state code). If either state cannot be determined, the sale
 * is treated as intra-state (CGST + SGST), because the documents do not define a
 * fallback.
 */

const GST_STATE_CODES: Record<string, string> = {
  "01": "jammu and kashmir",
  "02": "himachal pradesh",
  "03": "punjab",
  "04": "chandigarh",
  "05": "uttarakhand",
  "06": "haryana",
  "07": "delhi",
  "08": "rajasthan",
  "09": "uttar pradesh",
  "10": "bihar",
  "11": "sikkim",
  "12": "arunachal pradesh",
  "13": "nagaland",
  "14": "manipur",
  "15": "mizoram",
  "16": "tripura",
  "17": "meghalaya",
  "18": "assam",
  "19": "west bengal",
  "20": "jharkhand",
  "21": "odisha",
  "22": "chhattisgarh",
  "23": "madhya pradesh",
  "24": "gujarat",
  "26": "dadra and nagar haveli and daman and diu",
  "27": "maharashtra",
  "29": "karnataka",
  "30": "goa",
  "31": "lakshadweep",
  "32": "kerala",
  "33": "tamil nadu",
  "34": "puducherry",
  "35": "andaman and nicobar islands",
  "36": "telangana",
  "37": "andhra pradesh",
  "38": "ladakh",
};

const ALIASES: Record<string, string> = {
  orissa: "odisha",
  "new delhi": "delhi",
  pondicherry: "puducherry",
  uttaranchal: "uttarakhand",
  "j&k": "jammu and kashmir",
};

export function normalizeState(raw: string | undefined): string {
  const name = (raw ?? "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim();
  return ALIASES[name] ?? name;
}

function supplierState(settings: StoreSettings): string {
  const code = (settings.organizationGstin ?? "").trim().slice(0, 2);
  return GST_STATE_CODES[code] ?? "";
}

export interface GstBreakdown {
  type: "None" | "CGST+SGST" | "IGST";
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}

const NO_GST: GstBreakdown = { type: "None", cgst: 0, sgst: 0, igst: 0, total: 0 };

export function calcGst(taxable: number, settings: StoreSettings, deliveryState?: string): GstBreakdown {
  if (!settings.gstEnabled || taxable <= 0) return NO_GST;
  // One configured GST rate. The same amount is shown as IGST for inter-state sales,
  // or split equally into CGST and SGST for intra-state sales.
  const total = Math.round(taxable * ((settings.gstPercent ?? 0) / 100));
  const supplier = supplierState(settings);
  const customer = normalizeState(deliveryState);
  if (supplier && customer && supplier !== customer) {
    return { type: "IGST", cgst: 0, sgst: 0, igst: total, total };
  }
  const cgst = Math.round(total / 2);
  return { type: "CGST+SGST", cgst, sgst: total - cgst, igst: 0, total };
}
