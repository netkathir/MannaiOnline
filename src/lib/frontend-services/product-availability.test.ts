import { describe, expect, it } from "vitest";

import { formatPhone } from "@/lib/phone-format";

import { isAvailableAt } from "./pincodes";

describe("product PIN code availability", () => {
  it("does not restrict unmapped products or an unchosen PIN code", () => {
    expect(isAvailableAt({}, "600001")).toBe(true);
    expect(isAvailableAt({ pincodes: [] }, "600001")).toBe(true);
    expect(isAvailableAt({ pincodes: ["600001"] }, "")).toBe(true);
  });

  it("limits a mapped product to its PIN codes", () => {
    expect(isAvailableAt({ pincodes: ["600001"] }, " 600001 ")).toBe(true);
    expect(isAvailableAt({ pincodes: ["600001"] }, "600002")).toBe(false);
  });
});

describe("support phone formatting", () => {
  it("shows Indian mobile numbers with the country code and spacing", () => {
    expect(formatPhone("9840012345")).toBe("+91 98400 12345");
    expect(formatPhone("+919840012345")).toBe("+91 98400 12345");
    expect(formatPhone("")).toBe("");
  });
});
