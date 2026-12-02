import Image from "next/image";

import { cn } from "@/lib/utils";

/**
 * Official MannaiOnline logo. `compact` shows only the "M" mark for narrow
 * spaces. The artwork is dark green, so dark mode puts it on a white plate.
 */
export function BrandLogo({
  className,
  compact = false,
  size = "default",
}: {
  className?: string;
  compact?: boolean;
  size?: "default" | "small";
}) {
  const height = size === "small" || compact ? "h-9" : "h-10 sm:h-11 md:h-12";

  return (
    <span className={cn("flex items-center dark:rounded-md dark:bg-white dark:p-1", className)}>
      <Image
        src={compact ? "/brand/mannai-online-mark.png" : "/brand/mannai-online-logo.png"}
        alt="MannaiOnline"
        width={compact ? 256 : 960}
        height={compact ? 256 : 408}
        preload
        className={cn("w-auto max-w-none", height)}
      />
    </span>
  );
}
