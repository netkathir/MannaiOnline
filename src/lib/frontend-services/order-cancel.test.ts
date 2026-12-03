import { beforeEach, describe, expect, it } from "vitest";

import { cancelOrder, placeOrder, setOrderStatus } from "./actions";
import { canCancelOrder } from "./calc";
import { COLLECTIONS, readCollection, readSettings, writeCollection, writeSettings } from "./collections";
import type { PaymentGateway } from "./payment-gateway";
import { checkRefundStatus, initiateRefund, normalizeRefund, reconcileRefund, submitRefund } from "./refunds";

function place(): string {
  const customer = readCollection(COLLECTIONS.customers)[0]!;
  const address = customer.addresses[0]!;
  writeCollection(COLLECTIONS.pincodes, [{ id: "PIN-001", pincode: address.pincode, area: "", status: "Active", createdAt: "" }]);
  const placed = placeOrder({
    customerId: customer.id,
    lines: [{ productId: readCollection(COLLECTIONS.products)[1]!.id, qty: 1 }],
    shippingAddress: address,
    billingAddress: address,
    paymentMethod: "UPI",
    promoCode: "",
    discount: 0,
  });
  if (!placed.ok) throw new Error(placed.message);
  return placed.data.id;
}

const order = (id: string) => readCollection(COLLECTIONS.orders).find((o) => o.id === id)!;
const refund = (orderId: string) => readCollection(COLLECTIONS.refunds).find((r) => r.orderId === orderId)!;
const down: PaymentGateway = {
  submitRefund: () => {
    throw new Error("offline");
  },
  fetchRefund: () => {
    throw new Error("offline");
  },
};

beforeEach(() => window.localStorage.clear());

describe("cancellation rules", () => {
  it("applies the configured window from the order time", () => {
    const placed = { orderStatus: "Order Received" as const, createdAt: "2026-01-01T00:00:00.000Z" };
    const at = (hours: number) => Date.parse(placed.createdAt) + hours * 3_600_000;
    expect(canCancelOrder(placed, 2, at(2))).toBe(true);
    expect(canCancelOrder(placed, 2, at(2) + 1)).toBe(false);
    expect(canCancelOrder(placed, 0, at(0))).toBe(false);
    expect(canCancelOrder({ ...placed, createdAt: "" }, 2)).toBe(false);
  });

  it("rejects a late request using the stored setting", () => {
    const id = place();
    writeCollection(
      COLLECTIONS.orders,
      readCollection(COLLECTIONS.orders).map((o) => (o.id === id ? { ...o, createdAt: new Date(Date.now() - 3 * 3_600_000).toISOString() } : o)),
    );
    writeSettings({ ...readSettings(), cancellationWindowHours: 2 });
    expect(cancelOrder(id, "").ok).toBe(false);
    writeSettings({ ...readSettings(), cancellationWindowHours: 4 });
    expect(cancelOrder(id, "").ok).toBe(true);
  });

  it("rejects packed orders and other customers' orders", () => {
    const id = place();
    expect(cancelOrder(id, "", "someone-else").ok).toBe(false);
    expect(setOrderStatus(id, "Packing").ok).toBe(true);
    expect(cancelOrder(id, "", order(id).customerId).ok).toBe(false);
    expect(setOrderStatus(id, "Cancelled").ok).toBe(false);
    expect(order(id).orderStatus).toBe("Packing");
    expect(initiateRefund(id, "Admin").ok).toBe(false);
  });
});

describe("refunds", () => {
  it("goes Initiated, Processing, Completed and only then marks the payment Refunded", () => {
    const id = place();
    expect(cancelOrder(id, "Test").ok).toBe(true);
    expect(readCollection(COLLECTIONS.invoices).find((i) => i.orderId === id)?.status).toBe("Void");
    const refundId = refund(id).id;
    expect(refund(id).status).toBe("Initiated");
    expect(initiateRefund(id, "Admin").ok).toBe(false);

    expect(submitRefund(refundId, "Admin").ok).toBe(true);
    expect(refund(id).status).toBe("Processing");
    expect(order(id).paymentStatus).toBe("Paid");
    expect(submitRefund(refundId, "Admin").ok).toBe(false);
    expect(checkRefundStatus(refundId, "Admin", down).ok).toBe(false);
    expect(refund(id).status).toBe("Processing");

    expect(checkRefundStatus(refundId, "Admin").ok).toBe(true);
    expect(refund(id)).toMatchObject({ status: "Completed", attempts: 1 });
    expect(refund(id).history?.map((e) => e.status)).toEqual(["Initiated", "Processing", "Completed"]);
    expect(order(id).paymentStatus).toBe("Refunded");
    expect(submitRefund(refundId, "Admin").ok).toBe(false);
    expect(reconcileRefund(refundId, "Failed", "x", "Admin").ok).toBe(false);
  });

  it("records a failure, then allows retry and manual reconciliation", () => {
    const id = place();
    cancelOrder(id, "Test");
    const refundId = refund(id).id;
    expect(submitRefund(refundId, "Admin", down).ok).toBe(false);
    expect(refund(id).status).toBe("Failed");
    expect(order(id).paymentStatus).toBe("Paid");
    expect(submitRefund(refundId, "Admin").ok).toBe(true);
    expect(refund(id).attempts).toBe(2);
    expect(reconcileRefund(refundId, "Completed", " ", "Admin").ok).toBe(false);
    expect(reconcileRefund(refundId, "Completed", "UTR123", "Admin").ok).toBe(true);
    expect(order(id).paymentStatus).toBe("Refunded");
  });

  it("reads refunds saved with the old status names", () => {
    expect(normalizeRefund({ status: "Processed" } as never).status).toBe("Completed");
    expect(normalizeRefund({ status: "Pending" } as never).status).toBe("Initiated");
  });
});
