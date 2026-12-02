import Image from "next/image";

import { cn } from "@/lib/utils";

/** Full MannaiOnline logo as an image, used on printable invoices. */
export function Logo({
  light = false,
  className,
}: {
  light?: boolean;
  className?: string;
}) {
  return (
    <Image
      src="/brand/mannai-online-logo.png"
      alt="MannaiOnline"
      width={960}
      height={408}
      preload={!light}
      className={cn("object-contain", light ? "h-20 w-20" : "h-14 w-14", className)}
    />
  );
}
