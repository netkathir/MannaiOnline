import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProductThumb } from "@/components/shared/product-thumb";

describe("ProductThumb", () => {
  it("tries the fallback image when the saved image fails to load", () => {
    render(
      <ProductThumb
        seed="PROD-001"
        imageUrl="/uploads/broken-image.jpg"
        fallbackImageUrl="/_next/static/media/double-door-fridge.png"
        alt="Double Door Refrigerator"
      />,
    );

    fireEvent.error(screen.getByRole("img", { name: "Double Door Refrigerator" }));
    expect(screen.getByRole("img", { name: "Double Door Refrigerator" }).getAttribute("src")).toBe(
      "/_next/static/media/double-door-fridge.png",
    );
  });
});
