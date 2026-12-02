"use client";

import { Pill } from "@/components/admin/kit";
import { ResourceManager, type FieldDef } from "@/components/admin/resource-manager";
import { useCollection } from "@/hooks/use-collection";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import type { Category } from "@/types/commerce";

/**
 * Categories and subcategories share one collection: a subcategory is a record
 * with a `parentId`. Each gets its own page. Stored in this browser.
 */

const slugify = (v: string) =>
  v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export function CategoryWorkspace({ level }: { level: "category" | "subcategory" }) {
  const isSub = level === "subcategory";
  const { items: all } = useCollection(COLLECTIONS.categories);
  const { items: products } = useCollection(COLLECTIONS.products);
  const nameOf = (id: string | null) => all.find((c) => c.id === id)?.name ?? "-";
  const productCount = (id: string) => products.filter((p) => p.categoryId === id).length;
  const childCount = (id: string) => all.filter((c) => c.parentId === id).length;

  const singular = isSub ? "Subcategory" : "Category";

  const parentField: FieldDef = {
    name: "parentId",
    label: "Parent Category",
    type: "select",
    required: true,
    allowEmpty: true,
    options: all.filter((c) => !c.parentId && c.status === "Active").map((c) => ({ value: c.id, label: c.name })),
  };

  return (
    <ResourceManager<Category>
      key={level}
      title={isSub ? "Subcategories" : "Categories"}
      singular={singular}
      description={isSub ? "Maintain subcategories and the category each belongs to." : "Create, update and maintain product categories."}
      collection={COLLECTIONS.categories}
      idPrefix="CAT-"
      statusKey="status"
      detailSummary={(r) => [
        { label: `${singular} Name`, value: r.name },
        ...(isSub ? [{ label: "Parent Category", value: nameOf(r.parentId) }] : []),
        { label: "Description", value: r.description },
        { label: "Status", value: <Pill value={r.status} /> },
      ]}
      rowFilter={(c) => Boolean(c.parentId) === isSub}
      defaults={{ name: "", slug: "", description: "", parentId: null, icon: "package", imageUrl: "", status: "Active" }}
      fields={[
        { name: "name", label: `${singular} Name`, type: "text", required: true },
        ...(isSub ? [parentField] : []),
        { name: "description", label: "Description", type: "textarea", wide: true },
        { name: "status", label: "Status", type: "select", required: true, options: ["Active", "Inactive"] },
      ]}
      prepare={(d) => ({ ...d, name: d.name.trim(), parentId: isSub ? d.parentId : null, slug: slugify(d.name) })}
      validate={(d, mode, records) => {
        if (isSub && !d.parentId) return "Select a parent category.";
        // Names are unique across both levels, so products and imports can match them by name.
        const name = d.name.trim().toLowerCase();
        const clash = records.find((c) => c.name.trim().toLowerCase() === name && (mode === "create" || c.id !== d.id));
        return clash ? `A ${clash.parentId ? "subcategory" : "category"} with this name already exists.` : null;
      }}
      columns={[
        { id: "name", header: `${singular} Name`, sortValue: (r) => r.name, cell: (r) => <span className="font-medium">{r.name}</span> },
        ...(isSub ? [{ id: "parent", header: "Parent Category", sortValue: (r: Category) => nameOf(r.parentId), cell: (r: Category) => nameOf(r.parentId) }] : []),
        { id: "description", header: "Description", hideBelow: "md", cell: (r) => <span className="text-muted-foreground block max-w-xs truncate">{r.description || "-"}</span> },
        ...(isSub ? [] : [{ id: "subs", header: "Subcategories", hideBelow: "md" as const, cell: (r: Category) => childCount(r.id) }]),
        { id: "products", header: "Products", hideBelow: "md", cell: (r) => productCount(r.id) },
        { id: "status", header: "Status", cell: (r) => <Pill value={r.status} /> },
      ]}
      filters={[{ id: "status", label: "Status", options: ["Active", "Inactive"], get: (r) => r.status }]}
      searchText={(r) => `${r.name} ${r.description} ${isSub ? nameOf(r.parentId) : ""}`}
      blockDelete={(r) => {
        if (childCount(r.id) > 0) return `Move or delete its ${childCount(r.id)} subcategory(ies) first.`;
        return productCount(r.id) > 0 ? `Reassign the ${productCount(r.id)} product(s) using it first.` : null;
      }}
      exportName={isSub ? "subcategories" : "categories"}
      exportRow={(r) => ({ ID: r.id, Name: r.name, ...(isSub ? { "Parent Category": nameOf(r.parentId) } : {}), Description: r.description, Status: r.status })}
    />
  );
}
