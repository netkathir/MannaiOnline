"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useMemo, type ReactNode } from "react";

import { CampaignsSection } from "@/components/store/campaigns-section";
import { CategoryGrid } from "@/components/store/category-grid";
import { Hero } from "@/components/store/hero";
import { ProductCard } from "@/components/store/product-card";
import { TrustStrip } from "@/components/store/trust-strip";
import { useCollection } from "@/hooks/use-collection";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import type { Category, Product } from "@/types/commerce";

const PRODUCT_SECTIONS = [
  { id: "kitchen", title: "Kitchen Appliances", href: "/store/categories/CAT-001" },
  { id: "large", title: "Refrigerators & Washing Machines", href: "/store/categories/CAT-002" },
  { id: "comfort", title: "TVs, ACs & Fans", href: "/store/products" },
  { id: "furniture", title: "Furniture for Every Room", href: "/store/categories/CAT-005" },
] as const;

type ProductSectionId = (typeof PRODUCT_SECTIONS)[number]["id"];

/** "Shop by room" tiles, linking to the furniture & appliance trees. */
const ROOMS = [
  { title: "Living Room", text: "Sofas, armchairs & TVs", image: "/images/catalog/sofa-grey-living.webp", href: "/store/categories/CAT-005" },
  { title: "Kitchen", text: "Cook, store & clean smarter", image: "/images/catalog/kitchen-modern.webp", href: "/store/categories/CAT-001" },
  { title: "Bedroom", text: "Beds, wardrobes & ACs", image: "/images/catalog/bed-king-room.webp", href: "/store/categories/CAT-006" },
  { title: "Laundry & Care", text: "Washers, irons & vacuums", image: "/images/catalog/washer-laundry.webp", href: "/store/categories/CAT-002" },
] as const;

function categoryPath(categoryId: string, categories: ReadonlyMap<string, Category>): string {
  const names: string[] = [];
  const visited = new Set<string>();
  let category = categories.get(categoryId);

  while (category && !visited.has(category.id)) {
    if (category.status !== "Active") return "";
    visited.add(category.id);
    names.push(`${category.name} ${category.slug}`.toLowerCase());
    category = category.parentId ? categories.get(category.parentId) : undefined;
  }

  return names.join(" ");
}

/** Category names (incl. admin-created ones) are matched by keyword, most specific first. */
function sectionForCategoryPath(path: string): ProductSectionId | null {
  if (/\brefrigerat|\bfridge|\bwashing|\bwasher|\blarge/.test(path)) return "large";
  if (/\bkitchen|\bmixer|\bmicrowave|\bchimney|\bstove|\bjuicer|\bpurifier/.test(path)) return "kitchen";
  if (/\bfurnit|\bsofa|\barmchair|\bbed|\bwardrobe|\bdining|\bliving|\bstudy|\bchair|\btable/.test(path)) return "furniture";
  if (/\btv\b|\btelevision|\bentertain|\bcomfort|\bair\b|\bair-|\bfan|\bcooling|\bcare\b/.test(path)) return "comfort";
  return null;
}

function ProductSection({ title, href, products }: { title: string; href: string; products: Product[] }): ReactNode {
  return (
    <section aria-label={title} className="space-y-3">
      <div className="mb-4 flex items-end justify-between">
        <h2 className="text-xl font-bold text-[#0a3d0c] sm:text-2xl">{title}</h2>
        <Link
          href={href}
          className="text-primary-dark flex items-center gap-1 text-sm font-semibold hover:gap-2"
        >
          View all <ArrowRight className="size-4" />
        </Link>
      </div>
      {products.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
          {products.slice(0, 4).map((product) => (
            <ProductCard key={product.id} product={product} showBrand />
          ))}
        </div>
      ) : (
        <p className="rounded-lg border border-slate-200 bg-white px-4 py-6 text-sm text-slate-500">
          No products are currently available in this category.
        </p>
      )}
    </section>
  );
}

function ShopByRoom(): ReactNode {
  return (
    <section aria-labelledby="shop-by-room" className="space-y-3">
      <h2 id="shop-by-room" className="text-xl font-bold text-[#0a3d0c] sm:text-2xl">
        Shop by Room
      </h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {ROOMS.map((room) => (
          <Link
            key={room.title}
            href={room.href}
            className="group relative isolate flex aspect-[4/3] items-end overflow-hidden rounded-xl"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={room.image}
              alt=""
              loading="lazy"
              className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            <span className="p-3 text-white sm:p-4">
              <span className="block text-base font-bold sm:text-lg">{room.title}</span>
              <span className="block text-xs text-white/85 sm:text-sm">{room.text}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function HomePage() {
  const { items: allProducts } = useCollection(COLLECTIONS.products);
  const { items: categories } = useCollection(COLLECTIONS.categories);
  const groupedProducts = useMemo(() => {
    const categoriesById = new Map<string, Category>(
      categories.map((category) => [category.id, category]),
    );
    const groups: Record<ProductSectionId, Product[]> = {
      kitchen: [],
      large: [],
      comfort: [],
      furniture: [],
    };

    for (const product of allProducts) {
      if (product.status !== "Active") continue;
      const path = categoryPath(product.categoryId, categoriesById);
      const section = sectionForCategoryPath(path);
      if (section) groups[section].push(product);
    }

    // Best sellers first, then in-stock items, so each section leads with its strongest picks.
    for (const list of Object.values(groups)) {
      list.sort(
        (left, right) =>
          Number(right.badge === "Best Seller") - Number(left.badge === "Best Seller") ||
          Number(right.stock > 0) - Number(left.stock > 0),
      );
    }

    return groups;
  }, [allProducts, categories]);

  return (
    <>
      <Hero />
      <TrustStrip />
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:space-y-10">
        <CampaignsSection />
        <CategoryGrid />
        <ShopByRoom />
        {PRODUCT_SECTIONS.map((section) => (
          <ProductSection
            key={section.id}
            title={section.title}
            href={section.href}
            products={groupedProducts[section.id]}
          />
        ))}
      </div>
      <section className="navy-stage mt-2 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 py-8 sm:py-10 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="text-2xl font-bold">Furnishing a new home, office or hostel?</h2>
            <p className="mt-2 max-w-xl text-slate-300">
              Share your floor plan and wish list. We will put together the right appliances and furniture,
              with a special bulk price, delivery and installation.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/store/projects"
              className="bg-primary hover:bg-primary-hover inline-flex items-center gap-2 rounded-md px-6 py-3 text-sm font-bold"
            >
              Plan My Project <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/store/research"
              className="inline-flex items-center gap-2 rounded-md border border-white/40 px-6 py-3 text-sm font-bold hover:bg-white/10"
            >
              Free Home Consultation
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
