"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useCollection } from "@/hooks/use-collection";
import { COLLECTIONS } from "@/lib/frontend-services/collections";

const BUTTON =
  "bg-primary hover:bg-primary-hover mt-3 inline-flex w-fit items-center rounded-md px-4 py-2 text-sm font-bold text-white transition-colors";

/** Homepage "Promotional campaigns": Active campaigns that have started, in ascending Sort Order. */
export function CampaignsSection() {
  const { items } = useCollection(COLLECTIONS.campaigns);
  // Re-checked every 30s so a campaign appears as soon as its start time passes.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const campaigns = items
    .filter((c) => c.active && c.imageUrl.trim() && (!c.startAt || new Date(c.startAt).getTime() <= now) && (!c.endAt || new Date(c.endAt).getTime() >= now))
    .sort((a, b) => a.sortOrder - b.sortOrder);
  if (campaigns.length === 0) return null;

  return (
    <section aria-label="Promotional campaigns" className="space-y-3">
      <h2 className="text-xl font-bold text-[#0a3d0c] sm:text-2xl">Promotional campaigns</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {campaigns.map((c) => (
          <article key={c.id} className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.imageUrl.trim()} alt={c.title} className="aspect-[16/9] w-full object-cover" />
            <div className="flex flex-1 flex-col p-4">
              <h3 className="text-base font-bold text-[#0a3d0c]">{c.title}</h3>
              {c.content ? <p className="mt-1 text-sm text-slate-600">{c.content}</p> : null}
              {c.buttonText && c.buttonLink ? (
                /^https?:\/\//i.test(c.buttonLink) ? (
                  <a href={c.buttonLink} className={BUTTON}>
                    {c.buttonText}
                  </a>
                ) : (
                  <Link href={c.buttonLink} className={BUTTON}>
                    {c.buttonText}
                  </Link>
                )
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
