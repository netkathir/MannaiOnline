import type * as React from "react";

import { cn } from "@/lib/utils";

export function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "border-border bg-card flex h-10 w-full rounded-lg border px-3.5 py-1 text-sm shadow-none transition-[border-color,box-shadow] duration-200",
        "placeholder:text-muted-foreground",
        "hover:border-primary/35",
        "focus-visible:border-primary focus-visible:ring-primary/15 focus-visible:ring-[3px] focus-visible:outline-none",
        "disabled:bg-muted disabled:cursor-not-allowed disabled:opacity-70",
        "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/25",
        "file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-medium",
        className,
      )}
      {...props}
    />
  );
}
