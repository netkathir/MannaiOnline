"use client";

import { useState } from "react";
import { ArmchairIcon, BedDoubleIcon, PackageIcon, RefrigeratorIcon, SofaIcon, TvIcon, WashingMachineIcon } from "lucide-react";

import { cn } from "@/lib/utils";

const ICONS = [RefrigeratorIcon, SofaIcon, TvIcon, BedDoubleIcon, WashingMachineIcon, ArmchairIcon];
const GRADIENTS = [
  "from-green-500 to-green-700",
  "from-green-600 to-green-900",
  "from-stone-500 to-stone-700",
  "from-lime-500 to-green-700",
  "from-emerald-700 to-green-900",
  "from-lime-500 to-emerald-700",
];

function hash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * Product image, or a generated placeholder when no image is set or it fails to
 * load. Callers pass the already-resolved image (see `resolveProductImage` in
 * `@/lib/product-images`); images are shown with object-contain so they are never
 * cropped or stretched. `variant` offsets the placeholder look per gallery slot.
 */
export function ProductThumb({
  seed,
  imageUrl,
  fallbackImageUrl,
  alt,
  variant = 0,
  className,
  iconClassName,
}: {
  seed: string;
  imageUrl?: string;
  fallbackImageUrl?: string;
  alt: string;
  variant?: number;
  className?: string;
  iconClassName?: string;
}) {
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const activeImageUrl = [imageUrl, fallbackImageUrl].find((url) => url && !failedUrls.includes(url));
  if (activeImageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={activeImageUrl}
        alt={alt}
        className={cn("bg-white object-contain", className)}
        loading="lazy"
        onError={() => setFailedUrls((current) => [...current, activeImageUrl])}
      />
    );
  }
  const h = hash(seed) + variant;
  const Icon = ICONS[h % ICONS.length] ?? PackageIcon;
  return (
    <div
      role="img"
      aria-label={alt}
      className={cn("grid place-items-center bg-gradient-to-br", GRADIENTS[h % GRADIENTS.length], className)}
    >
      <Icon className={cn("size-1/3 text-white/75", iconClassName)} aria-hidden="true" />
    </div>
  );
}
