import type {
  Campaign,
  Category,
  Customer,
  Order,
  Product,
  ProjectRequest,
  QuotationRequest,
  ResearchEnquiry,
  // StockMovement, // used only by the disabled InventoryService
  SupportEnquiry,
} from "@/types/commerce";

import { COLLECTIONS, readCollection } from "./collections";

/**
 * Frontend-only service layer. Each method mirrors the API call it will become
 * in Phase 2 (hence the async signatures) but reads mock data only.
 */

const resolve = <T>(value: T): Promise<T> => Promise.resolve(value);

const matches = (p: Product, q: string): boolean => {
  const hay = `${p.name} ${p.sku} ${p.brand} ${p.description} ${p.tags.join(" ")}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => hay.includes(term));
};

export const ProductService = {
  getProducts: (): Promise<Product[]> => resolve(readCollection(COLLECTIONS.products)),
  getProductById: (id: string): Promise<Product | null> =>
    resolve(readCollection(COLLECTIONS.products).find((p) => p.id === id) ?? null),
  searchProducts: (query: string): Promise<Product[]> =>
    resolve(readCollection(COLLECTIONS.products).filter((p) => matches(p, query))),
  getProductsByCategory: (categoryId: string): Promise<Product[]> => {
    const cats = readCollection(COLLECTIONS.categories);
    const ids = new Set([categoryId, ...cats.filter((c) => c.parentId === categoryId).map((c) => c.id)]);
    return resolve(readCollection(COLLECTIONS.products).filter((p) => ids.has(p.categoryId)));
  },
  getCategories: (): Promise<Category[]> => resolve(readCollection(COLLECTIONS.categories)),
};

export const CustomerService = {
  getCustomers: (): Promise<Customer[]> => resolve(readCollection(COLLECTIONS.customers)),
  getCustomerById: (id: string): Promise<Customer | null> =>
    resolve(readCollection(COLLECTIONS.customers).find((c) => c.id === id) ?? null),
};

export const OrderService = {
  getOrders: (): Promise<Order[]> => resolve(readCollection(COLLECTIONS.orders)),
  getOrderById: (id: string): Promise<Order | null> =>
    resolve(readCollection(COLLECTIONS.orders).find((o) => o.id === id) ?? null),
  getOrdersByCustomer: (customerId: string): Promise<Order[]> =>
    resolve(readCollection(COLLECTIONS.orders).filter((o) => o.customerId === customerId)),
};

// DISABLED: this application has no separate Inventory module.
// export const InventoryService = {
  // getInventory: (): Promise<Product[]> => resolve(readCollection(COLLECTIONS.products)),
  // getStockByProduct: (productId: string): Promise<number> =>
    // resolve(readCollection(COLLECTIONS.products).find((p) => p.id === productId)?.stock ?? 0),
  // getMovements: (productId?: string): Promise<StockMovement[]> =>
    // resolve(
      // readCollection(COLLECTIONS.movements).filter((m) => !productId || m.productId === productId),
    // ),
// };

export const CampaignService = {
  getCampaigns: (): Promise<Campaign[]> => resolve(readCollection(COLLECTIONS.campaigns)),
};

export const EnquiryService = {
  getProjectRequests: (): Promise<ProjectRequest[]> => resolve(readCollection(COLLECTIONS.projectRequests)),
  getQuotationRequests: (): Promise<QuotationRequest[]> => resolve(readCollection(COLLECTIONS.quotations)),
  getResearchEnquiries: (): Promise<ResearchEnquiry[]> => resolve(readCollection(COLLECTIONS.research)),
  getSupportEnquiries: (): Promise<SupportEnquiry[]> => resolve(readCollection(COLLECTIONS.support)),
};

/** Synchronous text search used by the live suggestion dropdown. */
export function searchProductsSync(products: readonly Product[], query: string, limit = 6): Product[] {
  const q = query.trim();
  if (q.length < 2) return [];
  return products.filter((p) => p.status === "Active" && matches(p, q)).slice(0, limit);
}

export { matches as productMatches };
