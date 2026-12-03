import { buildOrder } from "@/lib/frontend-services/order-factory";
import type {
  Invoice,
  Order,
  OrderStatus,
  PurchaseOrder,
  Refund,
  Review,
  StockMovement,
} from "@/types/commerce";

import { DEFAULT_SETTINGS } from "./mock-admin";

// Client format: SOYY-0001 / INVYY-0001 (YY = current year, sequence per calendar year).
const YY = String(new Date().getFullYear()).slice(-2);
const seq = (n: number) => String(n).padStart(4, "0");
import { MOCK_CUSTOMERS } from "./mock-customers";
import { MOCK_PRODUCTS } from "./mock-products";

/** Fixed reference "now" so server and client render identical seed data. */
const BASE = new Date("2026-11-18T12:00:00.000Z").getTime();
const daysAgo = (d: number) => new Date(BASE - d * 86_400_000).toISOString();

/** Seed-only indexed lookup that fails loudly if a spec points at nothing. */
function at<T>(list: readonly T[], index: number): T {
  const value = list[index];
  if (value === undefined) throw new Error(`Seed data error: no item at index ${index}`);
  return value;
}

type Spec = {
  customer: number;
  items: [productIndex: number, qty: number][];
  status: OrderStatus;
  days: number;
  promo?: [code: string, discount: number];
  method?: string;
};

const SPECS: Spec[] = [
  { customer: 0, items: [[0, 1], [20, 1]], status: "Delivered", days: 41, method: "UPI" },
  { customer: 1, items: [[5, 1]], status: "Delivered", days: 38, method: "Credit Card" },
  { customer: 2, items: [[22, 1]], status: "Delivered", days: 30, promo: ["WELCOME10", 3299], method: "UPI" },
  { customer: 3, items: [[10, 2], [17, 1]], status: "Delivered", days: 26, method: "Net Banking" },
  { customer: 4, items: [[8, 1]], status: "Delivered", days: 21, method: "Credit Card" },
  { customer: 0, items: [[12, 1], [14, 1]], status: "Shipment", days: 6, method: "UPI" },
  { customer: 5, items: [[3, 1]], status: "Shipment", days: 5, method: "Debit Card" },
  { customer: 1, items: [[27, 1], [30, 2]], status: "Packing", days: 3, method: "UPI" },
  { customer: 7, items: [[31, 4], [32, 4]], status: "Packing", days: 2, promo: ["HOME15", 11088], method: "Net Banking" },
  { customer: 2, items: [[6, 1]], status: "Order Received", days: 1, method: "UPI" },
  { customer: 0, items: [[18, 1], [19, 1]], status: "Order Received", days: 0, method: "Credit Card" },
  { customer: 3, items: [[23, 1]], status: "Order Received", days: 0, method: "UPI" },
  { customer: 4, items: [[21, 1]], status: "Cancelled", days: 9, method: "Credit Card" },
  { customer: 5, items: [[13, 1]], status: "Delivered", days: 15, method: "UPI" },
];

export const MOCK_ORDERS: Order[] = SPECS.map((spec, i) => {
  const customer = at(MOCK_CUSTOMERS, spec.customer);
  const address = at(customer.addresses, 0);
  const items = spec.items.map(([pi, qty]) => {
    const p = at(MOCK_PRODUCTS, pi);
    return { productId: p.id, name: p.name, sku: p.sku, price: p.price, qty };
  });
  const weights = spec.items.map(([pi, qty]) => ({ weightGrams: at(MOCK_PRODUCTS, pi).weightGrams, qty }));
  return buildOrder({
    id: `SO${YY}-${seq(i + 1)}`,
    customer,
    items,
    weights,
    discount: spec.promo?.[1] ?? 0,
    promoCode: spec.promo?.[0] ?? "",
    settings: DEFAULT_SETTINGS,
    shippingAddress: address,
    billingAddress: address,
    paymentMethod: spec.method ?? "UPI",
    transactionId: `pay_Rzp${(7_420_000 + i * 913).toString(36).toUpperCase()}${i}X`,
    createdAt: daysAgo(spec.days),
    status: spec.status,
  });
});

export const MOCK_INVOICES: Invoice[] = MOCK_ORDERS.filter(
  (o) => o.paymentStatus === "Paid" && o.orderStatus !== "Cancelled",
).map((o, i) => ({
  id: `INV-${i + 1}`,
  number: `INV${YY}-${seq(i + 1)}`,
  orderId: o.id,
  customerName: o.customerName,
  amount: o.total,
  tax: o.tax,
  status: "Paid" as const,
  issuedAt: o.timeline[1]?.at ?? o.createdAt,
}));

export const MOCK_REFUNDS: Refund[] = [
  {
    id: "REF-001",
    orderId: `SO${YY}-${seq(13)}`,
    customerName: at(MOCK_ORDERS, 12).customerName,
    amount: at(MOCK_ORDERS, 12).total,
    reason: "Cancelled before packing",
    status: "Completed",
    requestedAt: daysAgo(9),
    note: "Refunded to the original payment method (processed externally).",
  },
  {
    id: "REF-002",
    orderId: `SO${YY}-${seq(3)}`,
    customerName: at(MOCK_ORDERS, 2).customerName,
    amount: 1500,
    reason: "Goodwill gesture - minor scratch on sofa leg",
    status: "Initiated",
    requestedAt: daysAgo(4),
    note: "",
  },
];

export const MOCK_MOVEMENTS: StockMovement[] = MOCK_PRODUCTS.map((p, i) => ({
  id: `MOV-${String(i + 1).padStart(4, "0")}`,
  productId: p.id,
  type: "Opening" as const,
  quantity: p.stock,
  balanceAfter: p.stock,
  reference: "Opening balance",
  note: "Initial stock load",
  createdAt: daysAgo(60),
}));

export const MOCK_PURCHASES: PurchaseOrder[] = [
  {
    id: "PO-2001",
    vendorId: "VEN-001",
    lines: [
      { productId: "PROD-001", quantity: 10, unitCost: 26400 },
      { productId: "PROD-002", quantity: 12, unitCost: 13800 },
    ],
    total: 10 * 26400 + 12 * 13800,
    status: "Received",
    notes: "Quarterly refrigerator restock",
    orderedAt: daysAgo(35),
    receivedAt: daysAgo(30),
  },
  {
    id: "PO-2002",
    vendorId: "VEN-004",
    lines: [{ productId: "PROD-011", quantity: 50, unitCost: 2900 }],
    total: 50 * 2900,
    status: "Ordered",
    notes: "BLDC fan restock ahead of summer",
    orderedAt: daysAgo(4),
    receivedAt: "",
  },
  {
    id: "PO-2003",
    vendorId: "VEN-006",
    lines: [
      { productId: "PROD-023", quantity: 4, unitCost: 27400 },
      { productId: "PROD-033", quantity: 10, unitCost: 7700 },
    ],
    total: 4 * 27400 + 10 * 7700,
    status: "Draft",
    notes: "",
    orderedAt: daysAgo(1),
    receivedAt: "",
  },
];

const rv = (n: number, productId: string, author: string, rating: number, title: string, body: string): Review => ({
  id: `REV-${n}`,
  productId,
  author,
  rating,
  title,
  body,
  createdAt: daysAgo(n * 7),
});

export const MOCK_REVIEWS: Review[] = [
  rv(1, "PROD-001", "Karthik S.", 5, "Spacious and silent", "Cools quickly, very quiet at night and the installation team was on time."),
  rv(2, "PROD-001", "Neha P.", 4, "Good value", "Lots of space for a family of four. Wish the freezer had one more shelf."),
  rv(3, "PROD-006", "Rafi M.", 5, "Stunning picture", "The 4K picture is excellent and the sound is better than expected."),
  rv(4, "PROD-023", "Priya R.", 5, "Beautiful sofa", "The velvet is soft and the colour is exactly as shown. Delivered and assembled free."),
  rv(5, "PROD-011", "Arun K.", 4, "Saves power", "Noticeably lower electricity bill and the remote is handy."),
];
