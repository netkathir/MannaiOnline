import { describe, expect, it } from "vitest";

import { cancelOrder, placeOrder, processRefund } from "./actions";
import { COLLECTIONS, readCollection, writeCollection } from "./collections";

describe("cancelling an order", () => {
  it("voids the invoice and shows Refunded only once the refund is processed", () => {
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
    const { id } = placed.data;
    const payment = () => readCollection(COLLECTIONS.orders).find((o) => o.id === id)?.paymentStatus;

    expect(cancelOrder(id, "Test").ok).toBe(true);
    expect(payment()).toBe("Paid");
    expect(readCollection(COLLECTIONS.invoices).find((i) => i.orderId === id)?.status).toBe("Void");

    const refund = readCollection(COLLECTIONS.refunds).find((r) => r.orderId === id)!;
    expect(processRefund(refund.id).ok).toBe(true);
    expect(payment()).toBe("Refunded");
    expect(processRefund(refund.id).ok).toBe(false);
  });
});
