import { DEFAULT_SETTINGS, MOCK_ADMIN_USERS, MOCK_BRANCHES, MOCK_ROLES } from "@/data/mock-admin";
import { MOCK_BANNERS, MOCK_CAMPAIGNS_SEED, MOCK_PROMOS } from "@/data/mock-campaigns";
import { MOCK_CATEGORIES } from "@/data/mock-categories";
import { MOCK_CUSTOMERS } from "@/data/mock-customers";
import {
  MOCK_PROJECT_REQUESTS,
  MOCK_QUOTATIONS,
  MOCK_RESEARCH,
  MOCK_SUPPORT,
  MOCK_TRAINING_PROGRAMS,
  MOCK_TRAINING_REGISTRATIONS,
} from "@/data/mock-enquiries";
import {
  MOCK_INVOICES,
  MOCK_MOVEMENTS,
  MOCK_ORDERS,
  MOCK_PURCHASES,
  MOCK_REFUNDS,
  MOCK_REVIEWS,
} from "@/data/mock-orders";
import { MOCK_PRODUCTS } from "@/data/mock-products";
import { MOCK_VENDORS } from "@/data/mock-vendors";
import type { Banner, Campaign, CustomerNotification, InvoiceEmail, ServicePincode, StoreSettings } from "@/types/commerce";

/**
 * Frontend-only persistence. Every "table" is a JSON array in localStorage that
 * falls back to its seed data. The admin console and the storefront both read
 * these keys, so a change made in one is visible in the other.
 *
 * Phase 2 replaces `readCollection`/`writeCollection` (and the hooks built on
 * them) with API calls; components only see the typed collections.
 */

/** Same event `usePersistedJson` listens to, so hooks refresh after a write. */
export const STORAGE_EVENT = "erp:local-storage";
// Bumped with the MannaiOnline rebrand so browsers load the new catalogue seed
// instead of robotics data cached under the old key prefix.
const PREFIX = "mannaionline.v1.";

export interface CollectionDef<T> {
  readonly key: string;
  readonly seed: T[];
}

const def = <T>(name: string, seed: T[]): CollectionDef<T> => ({ key: PREFIX + name, seed });

export const COLLECTIONS = {
  products: def("products", MOCK_PRODUCTS),
  categories: def("categories", MOCK_CATEGORIES),
  vendors: def("vendors", MOCK_VENDORS),
  customers: def("customers", MOCK_CUSTOMERS),
  orders: def("orders", MOCK_ORDERS),
  movements: def("movements", MOCK_MOVEMENTS),
  purchases: def("purchases-v2", MOCK_PURCHASES.filter((po) => po.status === "Received")),
  campaigns: def<Campaign>("campaigns-v3", MOCK_CAMPAIGNS_SEED),
  banners: def<Banner>("banners", MOCK_BANNERS),
  promos: def("promos-v2", MOCK_PROMOS),
  refunds: def("refunds", MOCK_REFUNDS),
  invoices: def("invoices", MOCK_INVOICES),
  invoiceEmails: def<InvoiceEmail>("invoice-emails", []),
  notifications: def<CustomerNotification>("notifications", []),
  reviews: def("reviews", MOCK_REVIEWS),
  trainingPrograms: def("training-programs-v2", MOCK_TRAINING_PROGRAMS),
  trainingRegistrations: def("training-registrations", MOCK_TRAINING_REGISTRATIONS),
  projectRequests: def("project-requests", MOCK_PROJECT_REQUESTS),
  quotations: def("quotations", MOCK_QUOTATIONS),
  research: def("research", MOCK_RESEARCH),
  support: def("support", MOCK_SUPPORT),
  branches: def("branches", MOCK_BRANCHES),
  pincodes: def<ServicePincode>("pincodes", []),
  adminUsers: def("admin-users", MOCK_ADMIN_USERS),
  roles: def("roles", MOCK_ROLES),
} as const;

export const SETTINGS_KEY = PREFIX + "settings";
export const SETTINGS_FALLBACK: StoreSettings = DEFAULT_SETTINGS;

export const CART_KEY = PREFIX + "cart";
export const RECENT_KEY = PREFIX + "recent";
export const CUSTOMER_SESSION_KEY = PREFIX + "customer-session";
export const ADMIN_SESSION_KEY = PREFIX + "admin-session";
export const PINCODE_KEY = PREFIX + "selected-pincode";
export const CHECKOUT_PREFS_KEY = PREFIX + "checkout-prefs";

function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as T);
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota or privacy-mode failures: the in-memory UI still works for the session.
  }
  window.dispatchEvent(new Event(STORAGE_EVENT));
}

export function readCollection<T>(collection: CollectionDef<T>): T[] {
  return readJson<T[]>(collection.key) ?? collection.seed;
}

export function writeCollection<T>(collection: CollectionDef<T>, items: T[]): void {
  writeJson(collection.key, items);
}

export function readSettings(): StoreSettings {
  return { ...DEFAULT_SETTINGS, ...(readJson<Partial<StoreSettings>>(SETTINGS_KEY) ?? {}) };
}

export function writeSettings(settings: StoreSettings): void {
  writeJson(SETTINGS_KEY, settings);
}

/** Resets every mock collection to its seed data (used by Settings > Reset demo data). */
export function resetMockData(): void {
  if (typeof window === "undefined") return;
  try {
    Object.keys(window.localStorage)
      .filter((k) => k.startsWith(PREFIX) && k !== ADMIN_SESSION_KEY && k !== CUSTOMER_SESSION_KEY)
      .forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(STORAGE_EVENT));
}

export function nextId(prefix: string, existing: readonly { id: string }[], start = 1): string {
  const max = existing.reduce((m, item) => {
    const n = Number.parseInt(item.id.replace(/\D+/g, ""), 10);
    return Number.isFinite(n) && n > m ? n : m;
  }, start - 1);
  return `${prefix}${String(max + 1).padStart(3, "0")}`;
}

export const nowIso = () => new Date().toISOString();
