import { describe, expect, it } from "vitest";

import {
  DEMO_PRODUCT_IMAGES,
  getProductImagesForDisplay,
  USE_DEMO_PRODUCT_IMAGES,
} from "@/lib/product-images";

describe("getProductImagesForDisplay", () => {
  it("uses saved product images before demo images", () => {
    expect(getProductImagesForDisplay("PROD-001", [" /uploads/custom.webp ", "/uploads/second.webp"])).toEqual([
      "/uploads/custom.webp",
      "/uploads/second.webp",
    ]);
  });

  it("uses mapped demo images when no saved images exist", () => {
    const expected = USE_DEMO_PRODUCT_IMAGES ? DEMO_PRODUCT_IMAGES["PROD-001"] : [];
    expect(getProductImagesForDisplay("PROD-001", [])).toEqual(expected);
  });

  it("returns no image for products without saved or mapped images", () => {
    expect(getProductImagesForDisplay("new-product", [])).toEqual([]);
  });
});
