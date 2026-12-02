import { describe, expect, it } from "vitest";

import { recordStockEntry } from "./actions";
import { COLLECTIONS, readCollection } from "./collections";

const product = () => readCollection(COLLECTIONS.products)[0]!;
const entry = (type: "Stock In" | "Stock Out", quantity: number) =>
  recordStockEntry({ productId: product().id, type, quantity, reference: "", note: "Test" });

describe("recordStockEntry", () => {
  it("adds and removes stock and logs each movement", () => {
    const start = product().stock;

    expect(entry("Stock In", 5).ok).toBe(true);
    expect(product().stock).toBe(start + 5);
    expect(entry("Stock Out", 2).ok).toBe(true);
    expect(product().stock).toBe(start + 3);
    expect(readCollection(COLLECTIONS.movements)[0]).toMatchObject({
      type: "Stock Out",
      quantity: -2,
      balanceAfter: start + 3,
    });
  });

  it("refuses to take out reserved or missing units", () => {
    const { stock, reserved } = product();

    expect(entry("Stock Out", stock - reserved + 1).ok).toBe(false);
    expect(entry("Stock In", 0).ok).toBe(false);
    expect(product().stock).toBe(stock);
  });
});
