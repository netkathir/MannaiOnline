"use client";

import Link from "next/link";

import { useSettings } from "@/hooks/use-collection";

import { BrandLogo } from "./brand-logo";

export function Footer() {
  const [settings] = useSettings();
  return (
    <footer className="bg-navy mt-16 text-slate-400 print:hidden">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <div className="inline-flex max-w-full rounded-lg bg-white p-2.5">
            <BrandLogo />
          </div>
          <p className="mt-3 max-w-sm text-sm">Your trusted family store for top-brand home appliances and quality furniture. Best prices, genuine warranty and service you can count on.</p>
          <div className="mt-4 space-y-1 text-sm">
            <p className="font-semibold text-white">{settings.storeName}</p>
            {settings.supportEmail ? (
              <p>
                Support: <a href={`mailto:${settings.supportEmail}`} className="hover:text-white">{settings.supportEmail}</a>
              </p>
            ) : null}
            {settings.supportPhone ? (
              <p>
                Phone: <a href={`tel:${settings.supportPhone.replace(/\s+/g, "")}`} className="hover:text-white">{settings.supportPhone}</a>
              </p>
            ) : null}
          </div>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-bold text-white">Shop</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/store/products" className="hover:text-white">All products</Link></li>
            <li><Link href="/store/categories/CAT-001" className="hover:text-white">Kitchen Appliances</Link></li>
            <li><Link href="/store/categories/CAT-002" className="hover:text-white">Refrigerators &amp; Washers</Link></li>
            <li><Link href="/store/categories/CAT-003" className="hover:text-white">TV &amp; Entertainment</Link></li>
            <li><Link href="/store/categories/CAT-004" className="hover:text-white">ACs, Fans &amp; Home Care</Link></li>
            <li><Link href="/store/categories/CAT-005" className="hover:text-white">Living &amp; Dining Furniture</Link></li>
            <li><Link href="/store/categories/CAT-006" className="hover:text-white">Bedroom &amp; Study Furniture</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-bold text-white">Services</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/store/projects" className="hover:text-white">Home &amp; Office Furnishing</Link></li>
            <li><Link href="/store/training" className="hover:text-white">Demos &amp; Workshops</Link></li>
            <li><Link href="/store/research" className="hover:text-white">Home Consultation</Link></li>
            <li><Link href="/store/quote" className="hover:text-white">Bulk Order Quote</Link></li>
            <li><Link href="/store/account/orders" className="hover:text-white">Track orders</Link></li>
          </ul>
        </div>
      </div>
      <div className="flex flex-col items-center justify-between gap-2 border-t border-white/10 px-4 py-4 text-xs sm:flex-row sm:px-8">
        <span>© {new Date().getFullYear()} {settings.storeName}. All rights reserved. | Prices in Indian Rupees (₹)</span>
        <span className="flex gap-4">
          <Link href="/store/terms" className="hover:text-white">Terms &amp; Conditions</Link>
          <Link href="/store/privacy" className="hover:text-white">Privacy Notice</Link>
        </span>
      </div>
    </footer>
  );
}
