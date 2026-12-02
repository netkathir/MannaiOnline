"use client";

import { XIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Clear affordance whose placement follows the number of search fields. */
export function SearchClearButton({
  values,
  onClear,
  sharedClassName,
  inlineClassName,
}: {
  values: readonly string[];
  onClear: () => void;
  /** Layout classes used when the form has multiple search fields. */
  sharedClassName?: string;
  /** Position adjustment for single-field layouts with an adjacent action. */
  inlineClassName?: string;
}) {
  if (!values.some((value) => value.length > 0)) return null;

  const multiple = values.length > 1;

  return (
    <button
      type="button"
      onClick={onClear}
      aria-label={multiple ? "Clear all searches and filters" : "Clear search"}
      title={multiple ? "Clear all searches and filters" : "Clear search"}
      className={cn(
        "text-muted-foreground hover:text-foreground focus-visible:ring-ring rounded-sm transition-colors focus-visible:ring-2 focus-visible:outline-none",
        multiple
          ? cn("inline-flex size-9 items-center justify-center", sharedClassName)
          : cn("absolute top-1/2 right-2 -translate-y-1/2", inlineClassName),
      )}
    >
      <XIcon className="size-4" aria-hidden="true" />
    </button>
  );
}
