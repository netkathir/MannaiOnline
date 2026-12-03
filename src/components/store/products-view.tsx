"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ChevronDown, PackageSearch, SlidersHorizontal, X } from "lucide-react";

import { PincodeSelect } from "@/components/store/pincode-select";
import { ProductCard } from "@/components/store/product-card";
import { SelectMenu } from "@/components/store/select-menu";
import { Pager, usePaged } from "@/components/admin/kit";
import { useCollection } from "@/hooks/use-collection";
import { useSelectedPincode } from "@/hooks/use-selected-pincode";
import { isAvailableAt } from "@/lib/frontend-services/pincodes";
import { stockState } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import { productMatches } from "@/lib/frontend-services/services";

const PRICE_BANDS = [
  { id: "u500", label: "Under ₹500", min: 0, max: 500 },
  { id: "500-2000", label: "₹500 – ₹2,000", min: 500, max: 2000 },
  { id: "2000-5000", label: "₹2,000 – ₹5,000", min: 2000, max: 5000 },
  { id: "5000+", label: "₹5,000 & above", min: 5000, max: Infinity },
];

const PAGE_SIZE = 10;

const SORTS = [
  { id: "featured", label: "Featured" },
  { id: "price-asc", label: "Price: Low to High" },
  { id: "price-desc", label: "Price: High to Low" },
  { id: "newest", label: "Newest" },
];

/** Product grid with category / price / availability filters, search, sort and paging. */
export function ProductsView({ presetCategory }: { presetCategory?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { items: products } = useCollection(COLLECTIONS.products);
  const { items: categories } = useCollection(COLLECTIONS.categories);

  const [pincode] = useSelectedPincode();
  const q = params.get("q") ?? "";
  const category = presetCategory ?? params.get("category") ?? "";
  const [band, setBand] = useState("");
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [sort, setSort] = useState("featured");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [expandedSections, setExpandedSections] = useState({
    category: true,
    price: true,
    availability: true,
  });
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  const topCats = categories.filter(
    (c) => !c.parentId && c.status === "Active",
  );

  const results = useMemo(() => {
    const catIds = new Set<string>();
    if (category) {
      catIds.add(category);
      categories
        .filter((c) => c.parentId === category)
        .forEach((c) => catIds.add(c.id));
    }
    const b = PRICE_BANDS.find((x) => x.id === band);
    let out = products
      .filter((p) => p.status === "Active" && isAvailableAt(p, pincode))
      .filter(
        (p) =>
          (!q.trim() || productMatches(p, q)) &&
          (!category || catIds.has(p.categoryId)) &&
          (!b || (p.price >= b.min && p.price < b.max)) &&
          (!onlyInStock || stockState(p) !== "Out of Stock"),
      );
    if (sort === "price-asc")
      out = [...out].sort((a, b2) => a.price - b2.price);
    else if (sort === "price-desc")
      out = [...out].sort((a, b2) => b2.price - a.price);
    else if (sort === "newest")
      out = [...out].sort((a, b2) => b2.createdAt.localeCompare(a.createdAt));
    return out;
  }, [products, categories, q, category, band, onlyInStock, sort, pincode]);

  const key = `${q}|${category}|${band}|${onlyInStock}|${sort}|${pincode}`;
  const { slice, page, totalPages, setPage } = usePaged(results, PAGE_SIZE, key);
  // The search term is cleared from the search bar; a category page's own category is not a filter.
  const hasFilters = Boolean(band || onlyInStock || (!presetCategory && category));

  function setCategory(id: string) {
    if (presetCategory) {
      router.push(id ? `/store/categories/${id}` : "/store/products");
      return;
    }
    const p = new URLSearchParams(params);
    if (id) p.set("category", id);
    else p.delete("category");
    router.replace(`${pathname}?${p}`);
  }

  function clearFilters() {
    setBand("");
    setOnlyInStock(false);
    if (!presetCategory && category) setCategory("");
  }

  function clearSearchAndFilters() {
    setBand("");
    setOnlyInStock(false);
    router.replace(presetCategory ? pathname : "/store/products");
  }

  function toggleSection(section: keyof typeof expandedSections) {
    setExpandedSections((current) => ({ ...current, [section]: !current[section] }));
  }

  function toggleCategory(id: string) {
    setExpandedCategories((current) => ({
      ...current,
      [id]: !(current[id] ?? true),
    }));
  }

  function sectionHeader(
    label: string,
    section: keyof typeof expandedSections,
  ) {
    const open = expandedSections[section];
    const panelId = `store-filter-${section}`;
    return (
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => toggleSection(section)}
        className="flex w-full items-center justify-between gap-3 text-left font-bold text-slate-900"
      >
        <span>{label}</span>
        <ChevronDown
          aria-hidden="true"
          className={`size-4 shrink-0 text-slate-500 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
    );
  }

  const radio =
    "flex w-full items-center rounded px-2 py-1.5 text-left text-sm";
  const filtersPanel = (
    <div className="space-y-6 text-sm">
      <PincodeSelect className="flex-wrap font-bold [&_select]:w-full [&_select]:flex-none [&_select]:font-normal" />
      <div>
        {sectionHeader("Category", "category")}
        <div
          id="store-filter-category"
          className={`grid transition-[grid-template-rows,opacity] duration-200 ${expandedSections.category ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
        >
          <div className="min-h-0 overflow-hidden pt-2">
            <button
              type="button"
              className={`${radio} ${!category ? "bg-emerald-50 font-semibold" : "text-primary"}`}
              onClick={() => setCategory("")}
            >
              All
            </button>
            {topCats.map((c) => {
              const subcategories = categories.filter(
                (sub) => sub.parentId === c.id && sub.status === "Active",
              );
              const open = expandedCategories[c.id] ?? true;
              const subcategoryId = `store-subcategories-${c.id}`;
              return (
                <div key={c.id}>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className={`${radio} min-w-0 flex-1 ${category === c.id ? "bg-emerald-50 font-semibold" : "text-primary"}`}
                      onClick={() => setCategory(c.id)}
                    >
                      <span className="truncate">{c.name}</span>
                    </button>
                    {subcategories.length > 0 ? (
                      <button
                        type="button"
                        aria-label={`${open ? "Collapse" : "Expand"} ${c.name} subcategories`}
                        aria-expanded={open}
                        aria-controls={subcategoryId}
                        title={`${open ? "Collapse" : "Expand"} ${c.name} subcategories`}
                        onClick={() => toggleCategory(c.id)}
                        className="grid size-8 shrink-0 place-items-center rounded text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                      >
                        <ChevronDown
                          aria-hidden="true"
                          className={`size-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                        />
                      </button>
                    ) : null}
                  </div>
                  {subcategories.length > 0 ? (
                    <div
                      id={subcategoryId}
                      className={`grid transition-[grid-template-rows,opacity] duration-200 ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                    >
                      <div className="min-h-0 overflow-hidden">
                        {subcategories.map((sub) => (
                          <button
                            key={sub.id}
                            type="button"
                            className={`${radio} pl-6 text-xs ${category === sub.id ? "bg-emerald-50 font-semibold" : "text-primary"}`}
                            onClick={() => setCategory(sub.id)}
                          >
                            {sub.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div>
        {sectionHeader("Price Range", "price")}
        <div
          id="store-filter-price"
          className={`grid transition-[grid-template-rows,opacity] duration-200 ${expandedSections.price ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
        >
          <div className="min-h-0 overflow-hidden pt-2">
            {PRICE_BANDS.map((b) => (
              <button
                key={b.id}
                type="button"
                className={`${radio} ${band === b.id ? "bg-emerald-50 font-semibold" : "text-primary"}`}
                onClick={() => setBand(band === b.id ? "" : b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div>
        {sectionHeader("Availability", "availability")}
        <div
          id="store-filter-availability"
          className={`grid transition-[grid-template-rows,opacity] duration-200 ${expandedSections.availability ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
        >
          <div className="min-h-0 overflow-hidden pt-2">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={onlyInStock}
                onChange={(e) => setOnlyInStock(e.target.checked)}
              />{" "}
              In stock only
            </label>
          </div>
        </div>
      </div>
      {hasFilters ? (
        <button
          onClick={clearFilters}
          className="text-primary-dark flex items-center gap-1 font-semibold"
        >
          <X className="size-4" /> Clear all filters
        </button>
      ) : null}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-4">
      <div className="grid gap-6 lg:grid-cols-[15rem_1fr]">
        <aside
          className="hidden h-fit rounded-lg border border-slate-200 bg-white p-4 lg:block"
          aria-label="Filters"
        >
          {filtersPanel}
        </aside>
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-[#dae8d3] bg-white p-3 shadow-sm">
            <p className="text-sm text-[#64748B]">
              Showing <b>{slice.length}</b> of <b>{results.length}</b> results
            </p>
            <div className="ml-auto flex items-center gap-2">
              <button
                className="flex items-center gap-1 rounded-lg border border-[#dae8d3] bg-white px-3 py-1.5 text-sm font-medium text-[#14261a] shadow-sm transition-colors hover:border-[#bdd6b1] hover:bg-[#f7faf5] focus-visible:ring-2 focus-visible:ring-[#1f7a0c]/25 focus-visible:outline-none lg:hidden"
                onClick={() => setFiltersOpen((o) => !o)}
                aria-expanded={filtersOpen}
              >
                <SlidersHorizontal className="size-4" /> Filters
              </button>
              <div className="flex items-center gap-2 text-sm">
                <span className="hidden text-[#64748B] sm:inline">
                  Sort by:
                </span>
                <SelectMenu
                  value={sort}
                  options={SORTS.map((s) => ({ value: s.id, label: s.label }))}
                  onChange={setSort}
                  ariaLabel="Sort by"
                  className="w-[9.5rem] sm:w-[11rem]"
                />
              </div>
            </div>
          </div>
          {filtersOpen ? (
            <div className="mb-4 rounded-lg border border-slate-200 bg-white p-4 lg:hidden">
              {filtersPanel}
            </div>
          ) : null}

          {results.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-white px-6 py-16 text-center">
              <PackageSearch className="mx-auto size-10 text-slate-400" />
              <h2 className="mt-3 text-lg font-bold">No products found</h2>
              <p className="mt-1 text-sm text-slate-500">
                {pincode
                  ? `Nothing matches at PIN code ${pincode}. Try another location or clear some filters.`
                  : "Try a different search or clear some filters."}
              </p>
              {q || hasFilters || presetCategory ? (
                <div className="mt-4 flex justify-center">
                  <button
                    onClick={
                      q || hasFilters
                        ? clearSearchAndFilters
                        : () => router.push("/store/products")
                    }
                    className="bg-primary rounded-md px-4 py-2 text-sm font-bold text-white"
                  >
                    {q || hasFilters
                      ? "Clear search and filters"
                      : "Browse all products"}
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5">
                {slice.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              <div className="mt-4 overflow-hidden rounded-lg border border-slate-200 bg-white">
                <Pager
                  page={page}
                  totalPages={totalPages}
                  total={results.length}
                  pageSize={PAGE_SIZE}
                  onPage={setPage}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
