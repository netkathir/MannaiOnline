"use client";

import { useRef } from "react";
import { CalendarDaysIcon } from "lucide-react";

import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/frontend-services/calc";
import { cn } from "@/lib/utils";

export interface DateRangeFilterProps {
  /** ISO `YYYY-MM-DD` value of the lower bound. */
  from: string;
  /** ISO `YYYY-MM-DD` value of the upper bound. */
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  fromLabel?: string;
  toLabel?: string;
  /** Shown below both fields; also marks the inputs as invalid. */
  error?: string;
  className?: string;
}

/**
 * Controlled from/to date range built from native `input[type="date"]` fields.
 *
 * Browsers draw their own `dd/mm/yyyy` text and calendar button, and not all of
 * them (Firefox) allow either to be hidden with CSS. So each input is fully
 * transparent and laid over a box we draw: the label when empty, otherwise the
 * date, with a single calendar icon. The input still takes clicks and keys.
 */
export function DateRangeFilter({
  from,
  to,
  onFromChange,
  onToChange,
  fromLabel = "From Date",
  toLabel = "To Date",
  error,
  className,
}: DateRangeFilterProps) {
  const fromRef = useRef<HTMLInputElement>(null);
  const toRef = useRef<HTMLInputElement>(null);

  function openPicker(input: HTMLInputElement | null) {
    if (!input || typeof input.showPicker !== "function") return;
    try {
      input.showPicker();
    } catch {
      // The native indicator may already be opening the picker, or the browser
      // may block programmatic pickers. Typing still works in either case.
    }
  }

  const fields = [
    { ref: fromRef, label: fromLabel, value: from, onChange: onFromChange, min: undefined, max: to || undefined },
    { ref: toRef, label: toLabel, value: to, onChange: onToChange, min: from || undefined, max: undefined },
  ];

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {fields.map((field) => (
        <div key={field.label} className="relative w-full shrink-0 sm:w-44">
          <Input
            ref={field.ref}
            type="date"
            value={field.value}
            min={field.min}
            max={field.max}
            aria-label={field.label}
            aria-invalid={Boolean(error) || undefined}
            className="peer absolute inset-0 z-10 h-10 w-full min-w-44 cursor-pointer opacity-0"
            onChange={(event) => field.onChange(event.target.value)}
            onClick={() => openPicker(field.ref.current)}
          />
          <div
            aria-hidden="true"
            className="border-border bg-card peer-hover:border-primary/35 peer-focus-visible:border-primary peer-focus-visible:ring-primary/15 peer-aria-invalid:border-destructive flex h-10 items-center justify-between gap-2 rounded-lg border px-3 text-sm peer-focus-visible:ring-[3px]"
          >
            <span className={cn("truncate", !field.value && "text-muted-foreground")}>
              {field.value ? formatDate(field.value) : field.label}
            </span>
            <CalendarDaysIcon className="text-muted-foreground size-4 shrink-0" />
          </div>
        </div>
      ))}
      {error ? (
        <p role="alert" className="text-destructive w-full text-xs">
          {error}
        </p>
      ) : null}
    </div>
  );
}
