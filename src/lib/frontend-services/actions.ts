import type {
  Address,
  Invoice,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  PurchaseOrder,
  Refund,
  StockMovement,
} from "@/types/commerce";

import { buildInvoiceEmail } from "./invoice-email";
import {
  canCancelOrder,
  evaluatePromo,
  inr,
  itemsSubtotal,
  nextOrderStatus,
  orderStatusLabel,
  sellingPrice,
  weightedAverageCost,
} from "./calc";
import {
  COLLECTIONS,
  nextId,
  nowIso,
  readCollection,
  readSettings,
  writeCollection,
} from "./collections";
import { notifyCustomer } from "./notify";
import { NOT_SERVICEABLE_MESSAGE, isServiceablePincode } from "./pincodes";
import { buildOrder } from "./order-factory";

/**
 * Cross-collection operations that, in Phase 2, become server transactions.
 * They are plain functions over the mock store so any page can call them.
 */

export type ActionResult<T = undefined> =
  { ok: true; data: T; message: string } | { ok: false; message: string };

/** Details captured when an administrator advances an order. */
export interface OrderStatusDetails {
  courier?: string;
  awb?: string;
  note?: string;
}

const fail = (message: string): { ok: false; message: string } => ({
  ok: false,
  message,
});

function addMovement(
  movements: StockMovement[],
  draft: Omit<StockMovement, "id" | "createdAt">,
): StockMovement[] {
  const entry: StockMovement = {
    ...draft,
    id: nextId("MOV-", movements),
    createdAt: nowIso(),
  };
  return [entry, ...movements];
}

export interface PlaceOrderInput {
  customerId: string;
  lines: { productId: string; qty: number }[];
  shippingAddress: Address;
  billingAddress: Address;
  paymentMethod: string;
  promoCode: string;
  discount: number;
}

export function placeOrder(input: PlaceOrderInput): ActionResult<Order> {
  const customers = readCollection(COLLECTIONS.customers);
  const customer = customers.find((c) => c.id === input.customerId);
  if (!customer)
    return fail("Customer account not found. Please sign in again.");
  if (!isServiceablePincode(input.shippingAddress.pincode, readCollection(COLLECTIONS.pincodes)))
    return fail(NOT_SERVICEABLE_MESSAGE);

  const products = readCollection(COLLECTIONS.products);
  const items: OrderItem[] = [];
  const weights: { weightGrams: number; qty: number }[] = [];
  for (const line of input.lines) {
    const p = products.find((x) => x.id === line.productId);
    if (!p) return fail("A product in your cart is no longer available.");
    const available = p.stock - p.reserved;
    if (line.qty > available) {
      return fail(
        `Only ${Math.max(0, available)} unit(s) of ${p.name} are available.`,
      );
    }
    items.push({
      productId: p.id,
      name: p.name,
      sku: p.sku,
      price: p.price,
      qty: line.qty,
    });
    weights.push({ weightGrams: p.weightGrams, qty: line.qty });
  }
  if (items.length === 0) return fail("Your cart is empty.");

  // Re-validate the promo code before the order is finalised; the discount is
  // recomputed here rather than trusted from the caller.
  let discount = input.discount;
  if (input.promoCode) {
    const check = evaluatePromo(
      input.promoCode,
      itemsSubtotal(items),
      readCollection(COLLECTIONS.promos),
    );
    if (!check.ok) return fail(check.message);
    discount = check.discount;
  }

  const orders = readCollection(COLLECTIONS.orders);
  const settings = readSettings();
  // GP-GEN-04: no more than the configured quantity of a single product per order.
  if (settings.maxOrderQuantity > 0) {
    const over = items.find((i) => i.qty > settings.maxOrderQuantity);
    if (over)
      return fail(
        `You can buy at most ${settings.maxOrderQuantity} of "${over.name}" in one order.`,
      );
  }
  // GP-07: SOYY-0001, calendar-year sequence that restarts every January from the configured start.
  const yy = String(new Date().getFullYear()).slice(-2);
  const orderPattern = new RegExp(`^SO${yy}-(\\d+)$`);
  const usedOrderNumbers = orders.map((o) =>
    Number(orderPattern.exec(o.id)?.[1] ?? 0),
  );
  const orderSeq = usedOrderNumbers.some((n) => n > 0)
    ? Math.max(...usedOrderNumbers) + 1
    : Math.max(1, settings.orderStartSequence || 1);
  const order = buildOrder({
    id: `SO${yy}-${String(orderSeq).padStart(4, "0")}`,
    customer,
    items,
    weights,
    discount,
    promoCode: input.promoCode,
    settings,
    shippingAddress: input.shippingAddress,
    billingAddress: input.billingAddress,
    paymentMethod: input.paymentMethod,
    transactionId: `pay_SIM${Date.now().toString(36).toUpperCase()}`,
    createdAt: nowIso(),
  });

  let movements = readCollection(COLLECTIONS.movements);
  const nextProducts = products.map((p) => {
    const item = items.find((i) => i.productId === p.id);
    if (!item) return p;
    const stock = p.stock - item.qty;
    movements = addMovement(movements, {
      productId: p.id,
      type: "Sale",
      quantity: -item.qty,
      balanceAfter: stock,
      reference: order.id,
      note: `Sold to ${customer.name}`,
    });
    return { ...p, stock, updatedAt: nowIso() };
  });

  writeCollection(COLLECTIONS.products, nextProducts);
  writeCollection(COLLECTIONS.movements, movements);
  writeCollection(COLLECTIONS.orders, [order, ...orders]);

  if (input.promoCode) {
    const promos = readCollection(COLLECTIONS.promos);
    writeCollection(
      COLLECTIONS.promos,
      promos.map((p) =>
        p.code.toUpperCase() === input.promoCode.toUpperCase()
          ? { ...p, usedCount: p.usedCount + 1 }
          : p,
      ),
    );
  }
  // Invoice number is issued as soon as payment succeeds.
  generateInvoice(order.id);
  notifyCustomer(order.customerEmail, {
    category: "Order",
    title: `Order ${order.id} confirmed`,
    message: `Your payment was verified and your order for ${inr(order.total)} is confirmed. We will keep you updated as it moves forward.`,
    link: `/store/account/orders/${order.id}`,
  });
  return {
    ok: true,
    data: order,
    message: `Order ${order.id} placed successfully.`,
  };
}

function restock(order: Order) {
  const products = readCollection(COLLECTIONS.products);
  let movements = readCollection(COLLECTIONS.movements);
  const next = products.map((p) => {
    const item = order.items.find((i) => i.productId === p.id);
    if (!item) return p;
    const stock = p.stock + item.qty;
    movements = addMovement(movements, {
      productId: p.id,
      type: "Cancellation",
      quantity: item.qty,
      balanceAfter: stock,
      reference: order.id,
      note: "Stock returned from cancelled order",
    });
    return { ...p, stock, updatedAt: nowIso() };
  });
  writeCollection(COLLECTIONS.products, next);
  writeCollection(COLLECTIONS.movements, movements);
}

export function cancelOrder(
  orderId: string,
  reason: string,
): ActionResult<Order> {
  const orders = readCollection(COLLECTIONS.orders);
  const order = orders.find((o) => o.id === orderId);
  if (!order) return fail("Order not found.");
  if (!canCancelOrder(order)) {
    return fail(
      "This order has already reached Packing and can no longer be cancelled. Refunds after packing are handled externally.",
    );
  }
  const updated: Order = {
    ...order,
    orderStatus: "Cancelled",
    cancelReason: reason || "Cancelled by request",
    timeline: [
      ...order.timeline,
      { status: "Cancelled", at: nowIso(), note: reason || "Order cancelled." },
    ],
  };
  writeCollection(
    COLLECTIONS.orders,
    orders.map((o) => (o.id === orderId ? updated : o)),
  );
  restock(order);
  writeCollection(
    COLLECTIONS.invoices,
    readCollection(COLLECTIONS.invoices).map((i) =>
      i.orderId === order.id ? { ...i, status: "Void" as const } : i,
    ),
  );

  const refunds = readCollection(COLLECTIONS.refunds);
  const refund: Refund = {
    id: nextId("REF-", refunds),
    orderId: order.id,
    customerName: order.customerName,
    amount: order.total,
    reason: "Cancelled before packing",
    status: "Pending",
    requestedAt: nowIso(),
    note: "Auto-created on cancellation. Refund is processed externally via the payment gateway.",
  };
  writeCollection(COLLECTIONS.refunds, [refund, ...refunds]);
  notifyCustomer(order.customerEmail, {
    category: "Order",
    title: `Order ${order.id} cancelled`,
    message: `Your order was cancelled before Packing. A refund of ${inr(order.total)} has been requested and is paid out externally.`,
    link: `/store/account/orders/${order.id}`,
  });
  return {
    ok: true,
    data: updated,
    message: `Order ${order.id} cancelled. A refund request was raised.`,
  };
}

/** Marks a refund as paid out. A cancelled order only then counts as refunded. */
export function processRefund(refundId: string): ActionResult<Refund> {
  const refunds = readCollection(COLLECTIONS.refunds);
  const refund = refunds.find((r) => r.id === refundId);
  if (!refund) return fail("Refund not found.");
  if (refund.status === "Processed")
    return fail("This refund was already processed.");
  const updated: Refund = {
    ...refund,
    status: "Processed",
    note: "Refund issued externally via the payment gateway.",
  };
  writeCollection(
    COLLECTIONS.refunds,
    refunds.map((r) => (r.id === refundId ? updated : r)),
  );
  const orders = readCollection(COLLECTIONS.orders);
  const order = orders.find((o) => o.id === refund.orderId);
  if (order) {
    // A part refund on a live order (e.g. goodwill) leaves its payment as it is.
    if (order.orderStatus === "Cancelled") {
      writeCollection(
        COLLECTIONS.orders,
        orders.map((o) =>
          o.id === order.id ? { ...o, paymentStatus: "Refunded" as const } : o,
        ),
      );
    }
    notifyCustomer(order.customerEmail, {
      category: "Refund",
      title: `Refund for order ${order.id} processed`,
      message: `Your refund of ${inr(refund.amount)} has been issued. It may take a few working days to reach your account.`,
      link: `/store/account/orders/${order.id}`,
    });
  }
  return { ok: true, data: updated, message: `${refund.id} marked as processed.` };
}

/**
 * Advances an order by exactly one workflow step. Every write re-reads the
 * collection, so a second submission (or another open tab) fails instead of
 * skipping a stage or overwriting courier details.
 */
export function setOrderStatus(
  orderId: string,
  status: OrderStatus,
  details: string | OrderStatusDetails = "",
): ActionResult<Order> {
  const input: OrderStatusDetails =
    typeof details === "string" ? { note: details } : details;
  const orders = readCollection(COLLECTIONS.orders);
  const order = orders.find((o) => o.id === orderId);
  if (!order) return fail("Order not found.");
  if (status === "Cancelled") return cancelOrder(orderId, input.note ?? "");
  if (order.orderStatus === "Cancelled" || order.orderStatus === "Delivered") {
    return fail(
      `A ${order.orderStatus.toLowerCase()} order cannot be changed.`,
    );
  }

  const next = nextOrderStatus(order.orderStatus);
  if (!next) return fail("This order has reached its final status.");
  if (next !== status) {
    return fail(
      `Orders move one step at a time: next is "${orderStatusLabel(next)}".`,
    );
  }
  // FSD: an order is confirmed, and processed, only after successful payment verification.
  if (order.paymentStatus !== "Paid") {
    return fail(
      "This order cannot be processed until its payment is verified as paid.",
    );
  }

  const courier =
    input.courier === undefined ? order.shipment.courier : input.courier.trim();
  const awb = input.awb === undefined ? order.shipment.awb : input.awb.trim();
  if (status === "Shipment") {
    if (!courier)
      return fail(
        "Courier Partner is required before moving the order to In Transit.",
      );
    if (!awb)
      return fail(
        "AWB Number is required before moving the order to In Transit.",
      );
  }

  const shipment = { ...order.shipment, courier, awb };
  const timelineNote =
    input.note?.trim() ||
    (status === "Shipment"
      ? `Courier: ${courier}; AWB: ${awb}.`
      : `Order moved to ${orderStatusLabel(status)}.`);
  const updated: Order = {
    ...order,
    orderStatus: status,
    shipment,
    timeline: [...order.timeline, { status, at: nowIso(), note: timelineNote }],
  };
  writeCollection(
    COLLECTIONS.orders,
    orders.map((o) => (o.id === orderId ? updated : o)),
  );
  // Safety net for paid orders that have no invoice yet.
  if (status === "Packing") generateInvoice(orderId);
  const statusMessage: Partial<Record<OrderStatus, string>> = {
    Packing: "Your order is being packed.",
    Shipment: `Your order has been shipped${courier ? ` with ${courier}` : ""}${awb ? ` (AWB ${awb})` : ""}.`,
    Delivered: "Your order has been delivered. Thank you for shopping with us.",
  };
  notifyCustomer(order.customerEmail, {
    category: "Order",
    title: `Order ${order.id}: ${orderStatusLabel(status)}`,
    message:
      statusMessage[status] ?? `Your order is now ${orderStatusLabel(status)}.`,
    link: `/store/account/orders/${order.id}`,
  });
  return {
    ok: true,
    data: updated,
    message: `Order ${order.id} is now ${orderStatusLabel(status)}.`,
  };
}

export function updateShipment(
  orderId: string,
  shipment: Order["shipment"],
): ActionResult {
  const orders = readCollection(COLLECTIONS.orders);
  if (!orders.some((o) => o.id === orderId)) return fail("Order not found.");
  writeCollection(
    COLLECTIONS.orders,
    orders.map((o) => (o.id === orderId ? { ...o, shipment } : o)),
  );
  return { ok: true, data: undefined, message: "Shipment details saved." };
}

export function generateInvoice(orderId: string): ActionResult<Invoice> {
  const orders = readCollection(COLLECTIONS.orders);
  const order = orders.find((o) => o.id === orderId);
  if (!order) return fail("Order not found.");
  if (order.orderStatus === "Cancelled")
    return fail("Invoices are not generated for cancelled orders.");
  const invoices = readCollection(COLLECTIONS.invoices);
  const existing = invoices.find((i) => i.orderId === orderId);
  if (existing)
    return { ok: true, data: existing, message: "Invoice already exists." };
  if (order.paymentStatus !== "Paid")
    return fail(
      "Invoices are generated only for orders whose payment is verified as paid.",
    );
  const settings = readSettings();
  // GP-07: INVYY-0001, calendar-year sequence that restarts every January from the configured start.
  const yy = String(new Date().getFullYear()).slice(-2);
  const pattern = new RegExp(`^INV${yy}-(\\d+)$`);
  const used = invoices.map((i) => Number(pattern.exec(i.number)?.[1] ?? 0));
  const seq = used.some((n) => n > 0)
    ? Math.max(...used) + 1
    : Math.max(1, settings.invoiceStartSequence || 1);
  const invoice: Invoice = {
    id: nextId("INV-", invoices),
    number: `INV${yy}-${String(seq).padStart(4, "0")}`,
    orderId,
    customerName: order.customerName,
    amount: order.total,
    tax: order.tax,
    status: order.paymentStatus === "Paid" ? "Paid" : "Issued",
    issuedAt: nowIso(),
  };
  writeCollection(COLLECTIONS.invoices, [invoice, ...invoices]);

  // GP-INV-02..05: email the invoice to the customer (simulated, recorded in the outbox).
  const outbox = readCollection(COLLECTIONS.invoiceEmails);
  const email = {
    ...buildInvoiceEmail(invoice, order, settings),
    id: nextId("IEM-", outbox),
  };
  writeCollection(COLLECTIONS.invoiceEmails, [email, ...outbox]);
  notifyCustomer(order.customerEmail, {
    category: "Invoice",
    title: `Invoice ${invoice.number} is ready`,
    message: `The invoice for order ${order.id} (${inr(order.total)}) is ready${email.status === "Simulated send" ? " and has been emailed to you" : ""}. You can view it under My Orders.`,
    link: `/store/account/orders/${order.id}`,
  });
  return {
    ok: true,
    data: invoice,
    message:
      email.status === "Not sent"
        ? `Invoice ${invoice.number} generated. Email not sent: ${email.reason}`
        : `Invoice ${invoice.number} generated and emailed to ${email.to} (simulated).`,
  };
}

export function adjustStock(
  productId: string,
  delta: number,
  note: string,
): ActionResult<Product> {
  const products = readCollection(COLLECTIONS.products);
  const product = products.find((p) => p.id === productId);
  if (!product) return fail("Product not found.");
  if (!Number.isInteger(delta) || delta === 0)
    return fail("Enter a non-zero whole number.");
  if (product.stock + delta < 0) return fail("Stock cannot go below zero.");
  const updated = {
    ...product,
    stock: product.stock + delta,
    updatedAt: nowIso(),
  };
  writeCollection(
    COLLECTIONS.products,
    products.map((p) => (p.id === productId ? updated : p)),
  );
  writeCollection(
    COLLECTIONS.movements,
    addMovement(readCollection(COLLECTIONS.movements), {
      productId,
      type: "Adjustment",
      quantity: delta,
      balanceAfter: updated.stock,
      reference: "Manual",
      note: note || "Stock adjustment",
    }),
  );
  return {
    ok: true,
    data: updated,
    message: `Stock for ${product.name} is now ${updated.stock}.`,
  };
}

/** Manual stock entry outside purchases and sales. */
export function recordStockEntry(input: {
  productId: string;
  type: "Stock In" | "Stock Out";
  quantity: number;
  reference: string;
  note: string;
}): ActionResult<Product> {
  const products = readCollection(COLLECTIONS.products);
  const product = products.find((p) => p.id === input.productId);
  if (!product) return fail("Select a product.");
  if (!Number.isInteger(input.quantity) || input.quantity <= 0)
    return fail("Quantity must be a whole number above zero.");
  if (!input.note.trim()) return fail("Enter a reason.");
  const out = input.type === "Stock Out";
  // Units reserved for open orders cannot be taken out.
  const available = Math.max(0, product.stock - product.reserved);
  if (out && input.quantity > available)
    return fail(`Only ${available} unit(s) are available to take out.`);
  const delta = out ? -input.quantity : input.quantity;
  const updated = {
    ...product,
    stock: product.stock + delta,
    updatedAt: nowIso(),
  };
  writeCollection(
    COLLECTIONS.products,
    products.map((p) => (p.id === product.id ? updated : p)),
  );
  writeCollection(
    COLLECTIONS.movements,
    addMovement(readCollection(COLLECTIONS.movements), {
      productId: product.id,
      type: input.type,
      quantity: delta,
      balanceAfter: updated.stock,
      reference: input.reference.trim() || "Manual",
      note: input.note.trim(),
    }),
  );
  return {
    ok: true,
    data: updated,
    message: `${input.type} saved. ${product.name} now has ${updated.stock} in stock.`,
  };
}

/** Receiving a PO adds stock and recalculates the weighted-average cost. */
export function receivePurchase(
  purchaseId: string,
): ActionResult<PurchaseOrder> {
  const purchases = readCollection(COLLECTIONS.purchases);
  const po = purchases.find((p) => p.id === purchaseId);
  if (!po) return fail("Purchase order not found.");
  if (po.status === "Received")
    return fail("This purchase order was already received.");
  if (po.status === "Cancelled")
    return fail("A cancelled purchase order cannot be received.");

  const products = readCollection(COLLECTIONS.products);
  const margin = readSettings().pricingMarginPercent;
  let movements = readCollection(COLLECTIONS.movements);
  const lines = po.lines.map((l) => ({ ...l }));
  const next = products.map((p) => {
    const line = lines.find((l) => l.productId === p.id);
    if (!line) return p;
    const stock = p.stock + line.quantity;
    movements = addMovement(movements, {
      productId: p.id,
      type: "Purchase",
      quantity: line.quantity,
      balanceAfter: stock,
      reference: po.id,
      note: `Received from vendor ${po.vendorId}`,
    });
    const costPrice = weightedAverageCost(
      p.stock,
      p.costPrice,
      line.quantity,
      line.unitCost,
    );
    // FSD module 10: the selling price follows the weighted-average cost and the global margin.
    const price = sellingPrice(costPrice, margin);
    Object.assign(line, {
      oldStock: p.stock,
      oldCost: p.costPrice,
      oldPrice: p.price,
      newStock: stock,
      newCost: costPrice,
      newPrice: price,
    });
    return {
      ...p,
      stock,
      costPrice,
      price,
      mrp: Math.max(p.mrp, price),
      updatedAt: nowIso(),
    };
  });
  const updated: PurchaseOrder = {
    ...po,
    lines,
    status: "Received",
    receivedAt: nowIso(),
  };
  writeCollection(COLLECTIONS.products, next);
  writeCollection(COLLECTIONS.movements, movements);
  writeCollection(
    COLLECTIONS.purchases,
    purchases.map((p) => (p.id === purchaseId ? updated : p)),
  );
  return {
    ok: true,
    data: updated,
    message: `${po.id} received. Stock, average cost and selling price updated.`,
  };
}
