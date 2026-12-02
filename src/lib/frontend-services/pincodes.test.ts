import { describe, expect, it } from "vitest";

import { placeOrder } from "./actions";
import { COLLECTIONS, readCollection, writeCollection } from "./collections";
import { NOT_SERVICEABLE_MESSAGE, isServiceablePincode } from "./pincodes";

const area = (pincode: string, status: "Active" | "Inactive") => ({ id: "PIN-001", pincode, area: "", status, createdAt: "" });

function order() {
  const customer = readCollection(COLLECTIONS.customers)[0]!;
  const address = customer.addresses[0]!;
  return {
    pincode: address.pincode,
    place: () =>
      placeOrder({
        customerId: customer.id,
        lines: [{ productId: readCollection(COLLECTIONS.products)[1]!.id, qty: 1 }],
        shippingAddress: address,
        billingAddress: address,
        paymentMethod: "UPI",
        promoCode: "",
        discount: 0,
      }),
  };
}

describe("serviceable pincodes", () => {
  it("accepts only a configured, active pincode", () => {
    expect(isServiceablePincode("600001", [])).toBe(false);
    expect(isServiceablePincode("600001", [area("600001", "Inactive")])).toBe(false);
    expect(isServiceablePincode(" 600001 ", [area("600001", "Active")])).toBe(true);
  });

  it("blocks orders to an unconfigured or inactive delivery pincode", () => {
    const { pincode, place } = order();
    const refused = { ok: false, message: NOT_SERVICEABLE_MESSAGE };

    expect(place()).toEqual(refused);
    writeCollection(COLLECTIONS.pincodes, [area(pincode, "Inactive")]);
    expect(place()).toEqual(refused);
    writeCollection(COLLECTIONS.pincodes, [area(pincode, "Active")]);
    expect(place().ok).toBe(true);
  });
});
