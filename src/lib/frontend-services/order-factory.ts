import type {
  Address,
  Customer,
  Order,
  OrderItem,
  OrderStatus,
  Shipment,
  StoreSettings,
  TimelineEvent,
} from "@/types/commerce";

import { ORDER_FLOW, calcShipping } from "./calc";
import { calcGst } from "./gst";

export const EMPTY_SHIPMENT = (): Shipment => ({
  courier: "",
  awb: "",
  trackingUrl: "",
  expectedDelivery: "",
});

const NOTES: Record<OrderStatus, string> = {
  "Order Received": "Payment verified and order confirmed.",
  Packing: "Items are being picked and packed.",
  Shipment: "Handed over to the courier.",
  Delivered: "Delivered to the customer.",
  Cancelled: "Order cancelled.",
};

const addHours = (iso: string, hours: number) =>
  new Date(new Date(iso).getTime() + hours * 3_600_000).toISOString();

export function buildTimeline(createdAt: string, upTo: OrderStatus): TimelineEvent[] {
  if (upTo === "Cancelled") {
    return [
      { status: "Order Received", at: createdAt, note: NOTES["Order Received"] },
      { status: "Cancelled", at: addHours(createdAt, 3), note: NOTES.Cancelled },
    ];
  }
  const stop = ORDER_FLOW.indexOf(upTo);
  return ORDER_FLOW.slice(0, stop + 1).map((status, i) => ({
    status,
    at: addHours(createdAt, i * 20),
    note: NOTES[status],
  }));
}

export interface BuildOrderInput {
  id: string;
  customer: Pick<Customer, "id" | "name" | "email">;
  items: OrderItem[];
  weights: { weightGrams: number; qty: number }[];
  discount: number;
  promoCode: string;
  settings: StoreSettings;
  shippingAddress: Address;
  billingAddress: Address;
  paymentMethod: string;
  transactionId: string;
  createdAt: string;
  status?: OrderStatus;
}

/** Builds a fully-priced order. Used by seed data and by the storefront checkout. */
export function buildOrder(input: BuildOrderInput): Order {
  const status = input.status ?? "Order Received";
  const subtotal = input.items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const taxable = Math.max(0, subtotal - input.discount);
  const gst = calcGst(taxable, input.settings, input.shippingAddress.state);
  const tax = gst.total;
  const shipping = calcShipping(input.settings, input.weights, taxable);
  const shipment = EMPTY_SHIPMENT();

  if (status === "Shipment" || status === "Delivered") {
    shipment.courier = "DTDC Express";
    shipment.awb = `AWB${(Math.abs(hash(input.id)) % 9_000_000_000) + 1_000_000_000}`;
    shipment.trackingUrl = `https://track.example.com/${shipment.awb}`;
    shipment.expectedDelivery = addHours(input.createdAt, 24 * 5);
  }

  return {
    id: input.id,
    customerId: input.customer.id,
    customerName: input.customer.name,
    customerEmail: input.customer.email,
    items: input.items,
    subtotal,
    discount: input.discount,
    promoCode: input.promoCode,
    tax,
    taxType: gst.type,
    cgst: gst.cgst,
    sgst: gst.sgst,
    igst: gst.igst,
    shipping,
    total: taxable + tax + shipping,
    paymentStatus: status === "Cancelled" ? "Refunded" : "Paid",
    paymentMethod: input.paymentMethod,
    transactionId: input.transactionId,
    orderStatus: status,
    shippingAddress: input.shippingAddress,
    billingAddress: input.billingAddress,
    shipment,
    timeline: buildTimeline(input.createdAt, status),
    cancelReason: status === "Cancelled" ? "Ordered by mistake" : "",
    createdAt: input.createdAt,
  };
}

function hash(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i += 1) h = (h * 31 + value.charCodeAt(i)) | 0;
  return h;
}
