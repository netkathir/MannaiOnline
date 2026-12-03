"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/store/auth-context";
import { useCart } from "@/components/store/cart-context";
import { ProductCard } from "@/components/store/product-card";
import { ProductThumb } from "@/components/shared/product-thumb";
import { useCollection } from "@/hooks/use-collection";
import { useSelectedPincode } from "@/hooks/use-selected-pincode";
import { isAvailableAt } from "@/lib/frontend-services/pincodes";
import { usePersistedJson } from "@/hooks/use-persisted-json";
import { inr } from "@/lib/frontend-services/calc";
import { COLLECTIONS, RECENT_KEY } from "@/lib/frontend-services/collections";
import {
  resolveGalleryIndexes,
  resolveProductImage,
} from "@/lib/product-images";
import { quoteLinkFor } from "@/lib/quote-link";

const NO_RECENT: string[] = [];

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = use(params);
  const router = useRouter();
  const { items: products } = useCollection(COLLECTIONS.products);
  const { items: categories } = useCollection(COLLECTIONS.categories);
  const { add, maxPerOrder } = useCart();
  const { customer } = useAuth();
  const [recent, updateRecent] = usePersistedJson<string[]>(
    RECENT_KEY,
    NO_RECENT,
  );
  const [pincode] = useSelectedPincode();
  const [qty, setQty] = useState(1);
  const [shot, setShot] = useState(0);
  const [tab, setTab] = useState<"description" | "specs">("description");

  const product = products.find((p) => p.id === productId);

  useEffect(() => {
    if (product)
      updateRecent((cur) =>
        [product.id, ...cur.filter((x) => x !== product.id)].slice(0, 8),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  if (!product || product.status !== "Active") {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Product not found</h1>
        <p className="mt-2 text-slate-500">
          It may have been removed or is no longer available.
        </p>
        <Link
          href="/store/products"
          className="bg-primary mt-5 inline-block rounded-md px-5 py-2.5 text-sm font-bold text-white"
        >
          Browse products
        </Link>
      </div>
    );
  }

  const available = Math.max(0, product.stock - product.reserved);
  const cat = categories.find((c) => c.id === product.categoryId);
  const deliverable = isAvailableAt(product, pincode);
  const related = products
    .filter(
      (p) =>
        p.status === "Active" &&
        isAvailableAt(p, pincode) &&
        p.id !== product.id &&
        p.categoryId === product.categoryId,
    )
    .slice(0, 4);
  const seen = recent
    .filter((id) => id !== product.id)
    .map((id) => products.find((p) => p.id === id))
    .filter((p) => p !== undefined && isAvailableAt(p, pincode))
    .map((p) => p!)
    .slice(0, 4);
  const shots = resolveGalleryIndexes(product);

  function addToCart(goCheckout: boolean) {
    const r = add(product!.id, qty);
    if (!r.ok) return toast.error(r.message);
    toast.success(r.message);
    if (goCheckout) router.push("/store/checkout");
  }

  return (
    <div className="mx-auto max-w-7xl px-3 py-4 sm:px-4 sm:py-5">
      <nav
        aria-label="Breadcrumb"
        className="mb-3 truncate text-xs text-slate-500"
      >
        <Link href="/store" className="hover:underline">
          Home
        </Link>{" "}
        /{" "}
        <Link href="/store/products" className="hover:underline">
          Products
        </Link>
        {cat ? (
          <>
            {" "}
            /{" "}
            <Link
              href={`/store/categories/${cat.id}`}
              className="hover:underline"
            >
              {cat.name}
            </Link>
          </>
        ) : null}{" "}
        / <span className="text-slate-800">{product.name}</span>
      </nav>

      <div className="grid items-start gap-4 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-8">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <ul className="order-2 grid grid-cols-4 gap-2 sm:order-1 sm:flex sm:w-16 sm:shrink-0 sm:flex-col">
            {shots.map((i) => (
              <li key={i}>
                <button
                  onClick={() => setShot(i)}
                  aria-label={`Show image ${i + 1}`}
                  aria-current={shot === i}
                  className={`block w-full overflow-hidden rounded border ${shot === i ? "border-primary" : "border-slate-200"}`}
                >
                  <ProductThumb
                    seed={product.categoryId}
                    imageUrl={resolveProductImage(product, i)}
                    variant={i}
                    alt=""
                    className="aspect-square w-full object-contain"
                  />
                </button>
              </li>
            ))}
          </ul>
          <div className="order-1 mx-auto w-full max-w-[420px] min-w-0 flex-1 overflow-hidden rounded border border-slate-200 bg-white sm:order-2">
            <ProductThumb
              seed={product.categoryId}
              imageUrl={resolveProductImage(product, shot)}
              variant={shot}
              alt={`${product.name}, view ${shot + 1}`}
              className="aspect-[4/3] w-full object-contain"
            />
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold tracking-wide text-emerald-700 uppercase">
            {cat ? <span>{cat.name}</span> : null}
            {cat ? <span aria-hidden="true">·</span> : null}
            <span>{product.brand}</span>
            <span className="font-normal tracking-normal text-slate-500 normal-case">
              SKU {product.sku}
            </span>
          </div>
          <h1 className="text-xl leading-tight font-bold text-slate-900 sm:text-2xl">
            {product.name}
          </h1>

          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <span className="text-2xl font-bold text-slate-900">
              {inr(product.price)}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            GST and delivery charges are added at checkout.
          </p>
          <p
            className={`text-sm font-semibold ${available === 0 ? "text-rose-600" : available <= 10 ? "text-orange-600" : "text-emerald-600"}`}
            role="status"
          >
            {available === 0
              ? "Currently unavailable"
              : available <= 10
                ? `Only ${available} left in stock`
                : "In stock"}
          </p>

          {!deliverable ? (
            <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">
              Not available at PIN code {pincode}. Choose another delivery location to buy this product.
            </p>
          ) : available > 0 ? (
            <div className="grid grid-cols-[auto_1fr_1fr] items-center gap-2 sm:flex">
              <div
                className="flex h-10 items-center rounded-md border border-slate-300"
                role="group"
                aria-label="Quantity"
              >
                <button
                  aria-label="Decrease quantity"
                  className="px-2.5 py-2 disabled:opacity-40"
                  disabled={qty <= 1}
                  onClick={() => setQty((q) => q - 1)}
                >
                  <Minus className="size-4" />
                </button>
                <span
                  className="w-7 text-center text-sm font-semibold"
                  aria-live="polite"
                >
                  {qty}
                </span>
                <button
                  aria-label="Increase quantity"
                  className="px-2.5 py-2 disabled:opacity-40"
                  disabled={qty >= Math.min(available, maxPerOrder)}
                  onClick={() => setQty((q) => q + 1)}
                >
                  <Plus className="size-4" />
                </button>
              </div>
              <button
                onClick={() => addToCart(false)}
                className="bg-primary hover:bg-primary-hover flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-bold text-white sm:px-4 sm:text-sm"
              >
                <ShoppingCart className="size-4 shrink-0" /> Add to Cart
              </button>
              <button
                onClick={() => addToCart(true)}
                className="bg-navy h-10 rounded-md px-3 text-xs font-bold text-white hover:opacity-90 sm:px-5 sm:text-sm"
              >
                Buy now
              </button>
            </div>
          ) : (
            <Link
              href={quoteLinkFor(product, Boolean(customer))}
              aria-label={`Request a quote for ${product.name}`}
              className="bg-primary hover:bg-primary-hover inline-flex h-10 items-center justify-center rounded-md px-5 text-sm font-bold text-white"
            >
              Request a quote
            </Link>
          )}
          <section className="mt-1 border-t border-slate-200">
            <div
              role="tablist"
              aria-label="Product information"
              className="flex gap-5 border-b border-slate-200"
            >
              {(
                [
                  ["description", "Description"],
                  ["specs", "Specifications"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={`-mb-px border-b-2 py-2 text-sm font-semibold ${tab === key ? "border-primary text-primary-dark" : "border-transparent text-slate-500"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="py-3 text-sm leading-relaxed">
              {tab === "description" ? <p>{product.description}</p> : null}
              {tab === "specs" ? (
                <dl className="divide-y divide-slate-100">
                  <div className="grid grid-cols-3 gap-3 py-2">
                    <dt className="text-slate-500">Weight</dt>
                    <dd className="col-span-2">{product.weightGrams} g</dd>
                  </div>
                  <div className="grid grid-cols-3 gap-3 py-2">
                    <dt className="text-slate-500">Dimensions</dt>
                    <dd className="col-span-2">{product.dimensions || "-"}</dd>
                  </div>
                  {Object.entries(product.specifications).map(
                    ([key, value]) => (
                      <div key={key} className="grid grid-cols-3 gap-3 py-2">
                        <dt className="text-slate-500">{key}</dt>
                        <dd className="col-span-2">{value}</dd>
                      </div>
                    ),
                  )}
                </dl>
              ) : null}
            </div>
          </section>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-7">
          <h2 className="mb-3 text-lg font-bold">Related products</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ) : null}
      {seen.length > 0 ? (
        <section className="mt-7">
          <h2 className="mb-3 text-lg font-bold">Recently viewed</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
            {seen.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
