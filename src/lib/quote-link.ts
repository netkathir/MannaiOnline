import type { Product } from "@/types/commerce";

/** Builds the quote URL from the actual product record, never a hard-coded name. */
export function quoteUrl(product: Pick<Product, "id" | "name">): string {
  const params = new URLSearchParams({
    productId: product.id,
    product: product.name,
  });
  return `/store/quote?${params.toString()}`;
}

/** Guests sign in first, then return to the same pre-filled quote form. */
export function quoteLinkFor(
  product: Pick<Product, "id" | "name">,
  signedIn: boolean,
): string {
  const target = quoteUrl(product);
  return signedIn ? target : `/store/login?next=${encodeURIComponent(target)}`;
}
