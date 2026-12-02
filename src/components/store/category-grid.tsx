"use client";

import Link from "next/link";
import {
  AirVent,
  Armchair,
  BedDouble,
  Blend,
  ChevronRight,
  CookingPot,
  Fan,
  Package,
  Refrigerator,
  Sofa,
  Tv,
  WashingMachine,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import { useCollection } from "@/hooks/use-collection";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import type { Category } from "@/types/commerce";

/** Icon keys stored on categories (Admin > Categories). Unknown keys fall back to a package. */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "cooking-pot": CookingPot,
  refrigerator: Refrigerator,
  "washing-machine": WashingMachine,
  tv: Tv,
  fan: Fan,
  "air-vent": AirVent,
  sofa: Sofa,
  armchair: Armchair,
  "bed-double": BedDouble,
  blend: Blend,
  package: Package,
};

const TINTS = ["bg-green-50", "bg-lime-50", "bg-emerald-50", "bg-green-100", "bg-lime-100", "bg-emerald-100"];

function CategoryTile({ category, index }: { category: Category; index: number }) {
  const [imageFailed, setImageFailed] = useState(false);
  const Icon = CATEGORY_ICONS[category.icon] ?? Package;
  const image = category.imageUrl.trim();

  return (
    <Link
      href={`/store/categories/${category.id}`}
      className="group flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white text-center transition hover:-translate-y-0.5 hover:shadow-md"
    >
      {image && !imageFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          loading="lazy"
          onError={() => setImageFailed(true)}
          className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <span className={`${TINTS[index % TINTS.length]} grid aspect-[4/3] w-full place-items-center`}>
          <Icon className="size-9 text-[#0a3d0c]" aria-hidden="true" />
        </span>
      )}
      <span className="flex flex-1 flex-col items-center px-2 py-3">
        <span className="flex items-center gap-1.5 text-sm font-bold">
          <Icon className="text-primary size-4 shrink-0" aria-hidden="true" />
          {category.name}
        </span>
        <span className="mt-0.5 text-xs text-slate-600">{category.description}</span>
      </span>
    </Link>
  );
}

export function CategoryGrid() {
  const { items } = useCollection(COLLECTIONS.categories);
  const top = items.filter((c) => !c.parentId && c.status === "Active");
  return (
    <section aria-labelledby="shop-by-category" className="rounded-lg border border-slate-200 bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 id="shop-by-category" className="text-xl font-bold">Shop by Category</h2>
        <Link href="/store/products" className="flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900">
          See all <ChevronRight className="size-4" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {top.map((c, i) => (
          <CategoryTile key={c.id} category={c} index={i} />
        ))}
      </div>
    </section>
  );
}
