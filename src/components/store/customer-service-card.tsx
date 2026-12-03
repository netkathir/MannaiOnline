"use client";

import Link from "next/link";
import { Headphones, LifeBuoy, Mail, Phone } from "lucide-react";

import { useSettings } from "@/hooks/use-collection";
import { formatPhone } from "@/lib/phone-format";

/** Customer-facing support contacts, driven by Global Parameters (GP-01). */
export function CustomerServiceCard({
  showRequestLink = true,
}: {
  showRequestLink?: boolean;
}) {
  const [settings] = useSettings();
  const email = settings.supportEmail?.trim() ?? "";
  const phone = formatPhone(settings.supportPhone ?? "");

  return (
    <section
      className="rounded-lg border border-slate-200 bg-white p-6"
      aria-labelledby="customer-service-heading"
    >
      <h2
        id="customer-service-heading"
        className="flex items-center gap-2 text-lg font-bold"
      >
        <Headphones className="text-primary size-5" aria-hidden="true" />
        Customer Service
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Need help with an order, product or payment? Our support team is here to
        assist you.
      </p>
      <p className="mt-4 text-sm font-semibold">Contact Support</p>

      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
            <Mail className="size-3.5" aria-hidden="true" /> Support Email
          </p>
          {email ? (
            <a
              href={`mailto:${email}`}
              className="text-primary-dark mt-1 block break-all text-sm font-semibold hover:underline"
            >
              {email}
            </a>
          ) : (
            <p className="mt-1 text-sm text-slate-500">Not configured</p>
          )}
        </div>
        <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
            <Phone className="size-3.5" aria-hidden="true" /> Support Phone
            Number
          </p>
          {phone ? (
            <a
              href={`tel:${phone.replace(/[^0-9+]/g, "")}`}
              className="text-primary-dark mt-1 block text-sm font-semibold hover:underline"
            >
              {phone}
            </a>
          ) : (
            <p className="mt-1 text-sm text-slate-500">Not configured</p>
          )}
        </div>
      </div>

      {showRequestLink ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t pt-4">
          <Link
            href="/store/account/support"
            className="bg-primary hover:bg-primary-hover inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-bold text-white"
          >
            <LifeBuoy className="size-4" aria-hidden="true" />
            Help / Support Request
          </Link>
          <span className="text-xs text-slate-500">
            We typically respond within one business day.
          </span>
        </div>
      ) : null}
    </section>
  );
}
