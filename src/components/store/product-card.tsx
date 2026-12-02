"use client";

import Link from "next/link";
import { memo } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/store/auth-context";
import { useCart } from "@/components/store/cart-context";
import { ProductThumb } from "@/components/shared/product-thumb";
import { resolveProductImage } from "@/lib/product-images";
import { useCollection } from "@/hooks/use-collection";
import { inr } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import { quoteLinkFor } from "@/lib/quote-link";
import type { Product } from "@/types/commerce";

function ProductCardBase({
  product: p,
  showBrand = false,
}: {
  product: Product;
  showBrand?: boolean;
}) {
  const { add, items } = useCart();
  const { customer } = useAuth();
  const router = useRouter();
  const { items: categories } = useCollection(COLLECTIONS.categories);
  const available = Math.max(0, p.stock - p.reserved);
  const inCart = items.find((i) => i.product.id === p.id)?.qty ?? 0;
  const catName = categories.find((c) => c.id === p.categoryId)?.name ?? "";
  const detailHref = `/store/products/${p.id}`;
  const quoteHref = quoteLinkFor(p, Boolean(customer));

  function onAdd() {
    const r = add(p.id);
    if (r.ok)
      toast.success(r.message, {
        action: {
          label: "View cart",
          onClick: () => router.push("/store/cart"),
        },
      });
    else toast.error(r.message);
  }

  return (
    <article className="group flex h-full w-full min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:border-emerald-200 hover:shadow-md">
      <Link
        href={detailHref}
        className="focus-visible:ring-primary/40 relative block w-full shrink-0 overflow-hidden bg-slate-50 focus-visible:ring-2 focus-visible:outline-none"
        aria-label={p.name}
      >
        <ProductThumb
          seed={p.categoryId}
          imageUrl={resolveProductImage(p)}
          alt={p.name}
          className="h-28 w-full sm:h-32 lg:h-36"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5 p-2.5">
        <p className="text-primary-dark min-w-0 truncate text-[10px] leading-4 font-semibold tracking-wide uppercase">
          {catName}
        </p>

        <Link
          href={detailHref}
          title={p.name}
          className="hover:text-primary-dark line-clamp-2 min-h-[2.1rem] text-[12px] leading-[1.05rem] font-semibold text-slate-900 hover:underline sm:text-[13px]"
        >
          {p.name}
        </Link>

        {showBrand ? (
          <p className="truncate text-[10px] leading-4 text-slate-400">
            {p.brand}
          </p>
        ) : null}

        <p className="text-sm leading-5 font-bold text-slate-900 sm:text-base">
          {inr(p.price)}
        </p>

        {/* The line keeps its height when empty so buttons stay aligned across cards. */}
        <p className="min-h-4 text-[10px] leading-4 font-medium text-orange-600">
          {available > 0 && available <= 10
            ? `Only ${available} left in stock`
            : null}
        </p>

        <div className="mt-auto flex items-center gap-1.5 pt-1.5">
          {available === 0 ? (
            <Link
              href={quoteHref}
              aria-label={`Request a quote for ${p.name}`}
              className="bg-primary hover:bg-primary-hover focus-visible:ring-primary/40 flex min-h-8 flex-1 items-center justify-center rounded-md px-1 text-[10px] font-bold text-white focus-visible:ring-2 focus-visible:outline-none sm:text-[11px]"
            >
              Request a quote
            </Link>
          ) : (
            <button
              type="button"
              onClick={onAdd}
              className="bg-primary hover:bg-primary-hover focus-visible:ring-primary/40 flex min-h-8 min-w-0 flex-1 items-center justify-center gap-1 rounded-md px-1 text-[10px] font-bold text-white focus-visible:ring-2 focus-visible:outline-none sm:text-[11px]"
            >
              <ShoppingCart
                className="size-3 shrink-0 sm:size-3.5"
                aria-hidden="true"
              />
              <span className="min-w-0 truncate">
                {inCart > 0 ? `Add more (${inCart})` : "Add to Cart"}
              </span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

/** Cards sit in grids of up to 12; skip re-rendering them when only filters/sort state changes. */
export const ProductCard = memo(ProductCardBase);
