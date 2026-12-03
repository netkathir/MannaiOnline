"use client";

import Link from "next/link";
import { PackageOpen } from "lucide-react";

import { useAuth } from "@/components/store/auth-context";
import { Pill } from "@/components/admin/kit";
import { useCollection } from "@/hooks/use-collection";
import { formatDate, inr, orderStatusLabel } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";

export default function MyOrdersPage() {
  const { customer } = useAuth();
  const { items } = useCollection(COLLECTIONS.orders);
  const mine = items.filter((o) => o.customerId === customer?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">My orders</h1>
      {mine.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
          <PackageOpen className="mx-auto size-10 text-slate-300" />
          <p className="mt-2 text-slate-500">You have not placed any orders yet.</p>
          <Link href="/store/products" className="bg-primary mt-4 inline-block rounded-md px-5 py-2 text-sm font-bold text-white">Start shopping</Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {mine.map((o) => (
            <li key={o.id} className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Link href={`/store/account/orders/${o.id}`} className="text-primary-dark font-bold hover:underline">{o.id}</Link>
                  <p className="text-xs text-slate-500">Placed {formatDate(o.createdAt)} · {o.items.length} item(s)</p>
                </div>
                <Pill value={orderStatusLabel(o.orderStatus)} />
                <b className="tabular-nums">{inr(o.total)}</b>
              </div>
              <p className="mt-2 line-clamp-1 text-sm text-slate-600">{o.items.map((i) => i.name).join(", ")}</p>
              <Link href={`/store/account/orders/${o.id}`} className="mt-2 inline-block text-sm font-semibold text-primary">Track / view details →</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
