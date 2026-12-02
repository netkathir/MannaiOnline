"use client";

import Link from "next/link";
import { Bell, CheckCheck, CreditCard, FileText, MessageSquare, Package } from "lucide-react";

import { useAuth } from "@/components/store/auth-context";
import { useCollection } from "@/hooks/use-collection";
import { formatDateTime } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import type { CustomerNotification } from "@/types/commerce";

const ICONS: Record<CustomerNotification["category"], typeof Bell> = {
  Order: Package,
  Invoice: FileText,
  Refund: CreditCard,
  Request: MessageSquare,
};

/**
 * FSD portal module 19 - Notifications: transactional email notifications and
 * request-status communications. Emails cannot be sent from the browser, so
 * every message is kept here, in the customer's inbox.
 */
export default function NotificationsPage() {
  const { customer } = useAuth();
  const store = useCollection(COLLECTIONS.notifications);
  const email = customer?.email.toLowerCase() ?? "";
  const mine = store.items.filter((n) => n.email === email).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unread = mine.filter((n) => !n.read).length;

  function markAllRead() {
    store.replace(store.items.map((n) => (n.email === email ? { ...n, read: true } : n)));
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">Notifications</h1>
          <p className="text-sm text-slate-500">Order, invoice, refund and request updates for {customer?.email}.</p>
        </div>
        {unread > 0 ? (
          <button onClick={markAllRead} className="flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50">
            <CheckCheck className="size-4" /> Mark all as read ({unread})
          </button>
        ) : null}
      </div>

      {mine.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          <Bell className="mx-auto mb-2 size-8 text-slate-300" />
          You have no notifications yet. Updates about your orders and requests will appear here.
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
          {mine.map((n) => {
            const Icon = ICONS[n.category];
            const body = (
              <div className="flex gap-3 p-4">
                <span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-full ${n.read ? "bg-slate-100 text-slate-500" : "bg-primary-soft text-primary-dark"}`}>
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className={`text-sm ${n.read ? "font-medium" : "font-bold"}`}>{n.title}</span>
                    {n.read ? null : <span className="bg-primary size-2 rounded-full" aria-label="Unread" />}
                  </span>
                  <span className="mt-0.5 block text-sm text-slate-600">{n.message}</span>
                  <span className="mt-1 block text-xs text-slate-400">{n.category} · {formatDateTime(n.createdAt)}</span>
                </span>
              </div>
            );
            return (
              <li key={n.id}>
                {n.link ? (
                  <Link
                    href={n.link}
                    onClick={() => store.patch(n.id, { read: true })}
                    className="block hover:bg-slate-50"
                  >
                    {body}
                  </Link>
                ) : (
                  <button type="button" onClick={() => store.patch(n.id, { read: true })} className="block w-full text-left hover:bg-slate-50">
                    {body}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 text-xs text-slate-400">Demo: emails are not actually sent from this browser. Each message is kept here instead.</p>
    </div>
  );
}
