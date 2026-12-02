// DISABLED: this application has no separate Inventory module.
// The original code is preserved below as comments; the stub export at the bottom keeps
// the route compiling and sends old links to the Product page.

// "use client";
//
// import { useMemo, useState } from "react";
// import { HistoryIcon, SlidersHorizontalIcon } from "lucide-react";
// import { toast } from "sonner";
//
// import { DataGrid } from "@/components/admin/data-grid";
// import { Field, PageHead, Panel, Pill, StatCard, TabBar } from "@/components/admin/kit";
// import { FormDialog } from "@/components/shared/form-dialog";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
// import { useCollection } from "@/hooks/use-collection";
// import { adjustStock } from "@/lib/frontend-services/actions";
// import { formatDateTime, stockState } from "@/lib/frontend-services/calc";
// import { COLLECTIONS } from "@/lib/frontend-services/collections";
// import type { Product } from "@/types/commerce";
//
// export default function InventoryPage() {
//   const { items: products } = useCollection(COLLECTIONS.products);
//   const { items: movements } = useCollection(COLLECTIONS.movements);
//   const [tab, setTab] = useState("stock");
//   const [adjusting, setAdjusting] = useState<Product | null>(null);
//   const [delta, setDelta] = useState("");
//   const [note, setNote] = useState("");
//   const [history, setHistory] = useState<Product | null>(null);
//   // FSD module 9: stock is based on purchases and sales, so show both per product.
//   const flow = useMemo(() => {
//     const map = new Map<string, { purchased: number; sold: number }>();
//     for (const m of movements) {
//       const row = map.get(m.productId) ?? { purchased: 0, sold: 0 };
//       if (m.type === "Purchase" || m.type === "Opening") row.purchased += m.quantity;
//       else if (m.type === "Sale" || m.type === "Cancellation") row.sold -= m.quantity;
//       map.set(m.productId, row);
//     }
//     return map;
//   }, [movements]);
//   const nameOf = (id: string) => products.find((p) => p.id === id)?.name ?? id;
//
//   const counts = {
//     ok: products.filter((p) => stockState(p) === "In Stock").length,
//     low: products.filter((p) => stockState(p) === "Low Stock").length,
//     out: products.filter((p) => stockState(p) === "Out of Stock").length,
//   };
//
//   function applyAdjustment() {
//     if (!adjusting) return;
//     const r = adjustStock(adjusting.id, Number(delta), note.trim());
//     if (r.ok) {
//       toast.success(r.message);
//       setAdjusting(null);
//       setDelta("");
//       setNote("");
//     } else toast.error(r.message);
//   }
//
//   return (
//     <div className="space-y-6">
//       <PageHead title="Inventory" description="Stock on hand, reserved quantities and every movement." />
//       <div className="grid gap-4 sm:grid-cols-3">
//         <StatCard label="In stock" value={counts.ok} tone="success" />
//         <StatCard label="Low stock" value={counts.low} tone="warning" />
//         <StatCard label="Out of stock" value={counts.out} tone="danger" />
//       </div>
//       <TabBar
//         value={tab}
//         onChange={setTab}
//         tabs={[
//           { value: "stock", label: "Stock levels", count: products.length },
//           { value: "history", label: "Movement history", count: movements.length },
//         ]}
//       />
//
//       {tab === "stock" ? (
//         <DataGrid
//           rows={products}
//           getId={(p) => p.id}
//           searchPlaceholder="Search product or SKU..."
//           searchText={(p) => `${p.name} ${p.sku}`}
//           pageSize={10}
//           filters={[{ id: "state", label: "Stock status", options: ["In Stock", "Low Stock", "Out of Stock"], get: (p) => stockState(p) }]}
//           columns={[
//             { id: "name", header: "Product", sortValue: (p) => p.name, cell: (p) => (<div><p className="max-w-[18rem] truncate font-medium">{p.name}</p><p className="text-muted-foreground text-xs">{p.sku}</p></div>) },
//             { id: "stock", header: "On hand", align: "right", sortValue: (p) => p.stock, cell: (p) => <span className="tabular-nums">{p.stock}</span> },
//             { id: "purchased", header: "Purchased", hideBelow: "md", align: "right", cell: (p) => <span className="tabular-nums">{flow.get(p.id)?.purchased ?? 0}</span> },
//             { id: "sold", header: "Sold", hideBelow: "md", align: "right", cell: (p) => <span className="tabular-nums">{flow.get(p.id)?.sold ?? 0}</span> },
//             { id: "reserved", header: "Reserved", hideBelow: "md", align: "right", cell: (p) => <span className="tabular-nums">{p.reserved}</span> },
//             { id: "available", header: "Available", align: "right", sortValue: (p) => p.stock - p.reserved, cell: (p) => <span className="font-medium tabular-nums">{Math.max(0, p.stock - p.reserved)}</span> },
//             { id: "threshold", header: "Reorder at", hideBelow: "lg", align: "right", cell: (p) => <span className="tabular-nums">{p.lowStockThreshold}</span> },
//             { id: "state", header: "Status", cell: (p) => <Pill value={stockState(p)} /> },
//           ]}
//           rowActions={(p) => (
//             <>
//               <Button variant="ghost" size="icon" aria-label={`History for ${p.name}`} onClick={() => setHistory(p)}>
//                 <HistoryIcon />
//               </Button>
//               <Button variant="outline" size="sm" onClick={() => setAdjusting(p)}>
//                 <SlidersHorizontalIcon /> Adjust
//               </Button>
//             </>
//           )}
//           exportName="inventory"
//           exportRow={(p) => ({ SKU: p.sku, Product: p.name, OnHand: p.stock, Reserved: p.reserved, Available: Math.max(0, p.stock - p.reserved), Status: stockState(p) })}
//         />
//       ) : (
//         <DataGrid
//           rows={movements}
//           getId={(m) => m.id}
//           searchText={(m) => `${nameOf(m.productId)} ${m.reference} ${m.note} ${m.type}`}
//           searchPlaceholder="Search movements..."
//           pageSize={10}
//           defaultSort={{ id: "date", dir: "desc" }}
//           filters={[{ id: "type", label: "Type", options: ["Purchase", "Sale", "Adjustment", "Cancellation", "Opening"], get: (m) => m.type }]}
//           columns={[
//             { id: "date", header: "Date", sortValue: (m) => m.createdAt, cell: (m) => formatDateTime(m.createdAt) },
//             { id: "product", header: "Product", cell: (m) => <span className="line-clamp-1 max-w-[16rem]">{nameOf(m.productId)}</span> },
//             { id: "type", header: "Type", cell: (m) => m.type },
//             { id: "ref", header: "Reference", hideBelow: "md", cell: (m) => m.reference },
//             { id: "qty", header: "Change", align: "right", sortValue: (m) => m.quantity, cell: (m) => <span className={m.quantity < 0 ? "text-destructive tabular-nums" : "text-success tabular-nums"}>{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</span> },
//             { id: "bal", header: "Balance", align: "right", hideBelow: "md", cell: (m) => <span className="tabular-nums">{m.balanceAfter}</span> },
//           ]}
//           exportName="stock-movements"
//           exportRow={(m) => ({ Date: m.createdAt, Product: nameOf(m.productId), Type: m.type, Reference: m.reference, Change: m.quantity, Balance: m.balanceAfter })}
//         />
//       )}
//
//       <FormDialog
//         open={adjusting !== null}
//         onOpenChange={(o) => !o && setAdjusting(null)}
//         title={`Adjust stock${adjusting ? `: ${adjusting.name}` : ""}`}
//         description="Enter a positive number to add stock or a negative number to remove it."
//         footer={
//           <>
//             <Button variant="outline" onClick={() => setAdjusting(null)}>
//               Cancel
//             </Button>
//             <Button onClick={applyAdjustment}>Apply adjustment</Button>
//           </>
//         }
//       >
//         <div className="space-y-4">
//           <p className="text-sm">
//             Current stock: <strong>{adjusting?.stock}</strong>
//           </p>
//           <Field label="Quantity change" required hint="For example 10 or -3">
//             <Input type="number" step={1} value={delta} onChange={(e) => setDelta(e.target.value)} />
//           </Field>
//           <Field label="Reason / note">
//             <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Stock count correction" />
//           </Field>
//         </div>
//       </FormDialog>
//
//       <Sheet open={history !== null} onOpenChange={(o) => !o && setHistory(null)}>
//         <SheetContent side="right" className="bg-card w-[28rem]">
//           <div className="space-y-4 overflow-y-auto p-6">
//             <div>
//               <SheetTitle className="text-lg font-semibold">Stock history</SheetTitle>
//               <SheetDescription className="text-muted-foreground text-sm">{history?.name}</SheetDescription>
//             </div>
//             <Panel bodyClassName="p-0">
//               <ul className="divide-border divide-y text-sm">
//                 {movements
//                   .filter((m) => m.productId === history?.id)
//                   .map((m) => (
//                     <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
//                       <div>
//                         <p className="font-medium">{m.type}</p>
//                         <p className="text-muted-foreground text-xs">
//                           {formatDateTime(m.createdAt)} · {m.reference}
//                         </p>
//                       </div>
//                       <div className="text-right tabular-nums">
//                         <p className={m.quantity < 0 ? "text-destructive" : "text-success"}>{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</p>
//                         <p className="text-muted-foreground text-xs">bal {m.balanceAfter}</p>
//                       </div>
//                     </li>
//                   ))}
//               </ul>
//             </Panel>
//           </div>
//         </SheetContent>
//       </Sheet>
//     </div>
//   );
// }

import { redirect } from "next/navigation";

export default function InventoryPage() {
  redirect("/admin-ui/products");
}
