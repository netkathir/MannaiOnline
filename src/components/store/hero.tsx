"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useCollection } from "@/hooks/use-collection";
import { COLLECTIONS } from "@/lib/frontend-services/collections";

const HERO_TITLE = "Everything Your Home Needs, Under One Roof";
const HERO_DESCRIPTION =
  "Top-brand home appliances and handcrafted furniture at the best prices - with genuine warranty, careful delivery and friendly service from MannaiOnline.";
const HERO_IMAGE = "/images/catalog/living-room-bright.webp";

export function Hero() {
  const { items } = useCollection(COLLECTIONS.banners);
  // Only active banners, in ascending Sort Order.
  const slides = items.filter((banner) => banner.active && banner.imageUrl.trim()).sort((x, y) => x.sortOrder - y.sortOrder);
  const [index, setIndex] = useState(0);
  const count = slides.length;
  const current = count > 0 ? slides[index % count] : undefined;

  useEffect(() => {
    if (count < 2) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % count), 6000);
    return () => window.clearInterval(timer);
  }, [count]);

  return (
    <section className="navy-stage text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-8 sm:py-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
        <div className="max-w-3xl">
          <h1 className="text-2xl leading-tight font-bold sm:text-3xl lg:text-4xl">
            {current ? current.title : HERO_TITLE}
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-slate-200 sm:text-base">
            {current ? current.subtitle : HERO_DESCRIPTION}
          </p>
          {!current ? (
            <Link
              href="/store/products"
              className="bg-primary hover:bg-primary-hover mt-5 inline-flex items-center rounded-md px-6 py-3 text-sm font-bold text-white transition-colors"
            >
              Shop Now
            </Link>
          ) : current.buttonText && current.buttonLink ? (
            /^https?:\/\//i.test(current.buttonLink) ? (
              <a
                href={current.buttonLink}
                className="bg-primary hover:bg-primary-hover mt-5 inline-flex items-center rounded-md px-6 py-3 text-sm font-bold text-white transition-colors"
              >
                {current.buttonText}
              </a>
            ) : (
              <Link
                href={current.buttonLink}
                className="bg-primary hover:bg-primary-hover mt-5 inline-flex items-center rounded-md px-6 py-3 text-sm font-bold text-white transition-colors"
              >
                {current.buttonText}
              </Link>
            )
          ) : null}
        </div>
        <div className="mx-auto w-full max-w-md">
          <div className="ring-primary/20 overflow-hidden rounded-xl bg-white/5 p-2.5 shadow-2xl ring-1">
            <div className="relative aspect-[3/2] overflow-hidden rounded-lg">
            {count > 0 ? (
              // The whole image is shown (never cropped or stretched); a blurred
              // copy fills whatever space its aspect ratio leaves.
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={current?.imageUrl.trim()}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 size-full scale-110 object-cover opacity-50 blur-xl"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={current?.imageUrl.trim()}
                  alt={current?.title ?? "Banner"}
                  className="relative size-full object-contain"
                />
              </>
            ) : (
              <Image
                src={HERO_IMAGE}
                alt="Bright living room furnished with a sofa, armchair and coffee table"
                width={1000}
                height={667}
                preload
                className="size-full object-contain"
              />
            )}
            </div>
          </div>
          {count > 1 ? (
            <div className="mt-3 flex justify-center gap-2" aria-label="Hero banners">
              {slides.map((banner, bannerIndex) => (
                <button
                  key={banner.id}
                  type="button"
                  aria-label={`Show banner ${bannerIndex + 1}`}
                  aria-pressed={bannerIndex === index % count}
                  onClick={() => setIndex(bannerIndex)}
                  className={`h-2 rounded-full transition-all ${
                    bannerIndex === index % count ? "bg-primary w-6" : "w-2 bg-white/50"
                  }`}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
