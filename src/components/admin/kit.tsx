"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Status pill                                                               */
/* -------------------------------------------------------------------------- */

const VARIANTS: Record<string, BadgeProps["variant"]> = {
  Active: "success",
  Paid: "success",
  Delivered: "success",
  Received: "success",
  Open: "success",
  Processed: "success",
  Supported: "success",
  Issued: "info",
  "In Stock": "success",
  Approved: "info",
  Pending: "warning",
  Packing: "warning",
  Packed: "warning",
  "Out for Delivery": "info",
  Reviewing: "warning",
  Scheduled: "warning",
  Ordered: "warning",
  "Low Stock": "warning",
  Medium: "warning",
  New: "info",
  Shipment: "info",
  "Order Received": "info",
  Contacted: "info",
  Quoted: "info",
  Completed: "success",
  Confirmed: "success",
  Draft: "neutral",
  Inactive: "neutral",
  Closed: "neutral",
  Expired: "neutral",
  Low: "neutral",
  Full: "warning",
  Cancelled: "destructive",
  Failed: "destructive",
  Rejected: "destructive",
  Void: "destructive",
  "Out of Stock": "destructive",
  High: "destructive",
  Refunded: "neutral",
};

/** Payment and refund states get their own hues (theme "info" and "success" are both green). */
const STATUS_COLORS: Record<string, string> = {
  Paid: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  Pending: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  Failed: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  Refunded: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300",
  "Refund Initiated": "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300",
  "Refund Processing": "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  "Refund Completed": "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300",
  "Refund Failed": "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
};

export function Pill({
  value,
  className,
}: {
  value: string;
  className?: string;
}) {
  return (
    <Badge
      variant={VARIANTS[value] ?? "neutral"}
      className={[STATUS_COLORS[value] && `border-transparent ${STATUS_COLORS[value]}`, className].filter(Boolean).join(" ")}
    >
      {value}
    </Badge>
  );
}

/* -------------------------------------------------------------------------- */
/*  Layout primitives                                                         */
/* -------------------------------------------------------------------------- */

export function PageHead({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-foreground text-2xl font-semibold tracking-tight">
          {title}
        </h1>
        {description ? (
          <p className="text-muted-foreground mt-1 max-w-2xl text-sm">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: "default" | "success" | "warning" | "danger" | "info";
}) {
  const tones = {
    default: "bg-muted text-muted-foreground",
    success: "bg-success/12 text-success",
    warning: "bg-warning/20 text-warning",
    danger: "bg-destructive/12 text-destructive",
    info: "bg-primary/10 text-primary",
  } as const;
  return (
    <Card className="flex items-start justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="text-muted-foreground text-xs font-medium">{label}</p>
        <p className="font-display text-foreground mt-1 truncate text-2xl font-semibold">
          {value}
        </p>
        {hint ? (
          <p className="text-muted-foreground mt-1 text-xs">{hint}</p>
        ) : null}
      </div>
      {icon ? (
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg",
            tones[tone],
          )}
        >
          {icon}
        </span>
      ) : null}
    </Card>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <Card className={cn("overflow-hidden", className)}>
      {title || actions ? (
        <div className="border-border/70 flex items-center justify-between gap-3 border-b px-5 py-3.5">
          <div className="min-w-0">
            {title ? (
              <h2 className="text-foreground text-sm font-semibold">{title}</h2>
            ) : null}
            {description ? (
              <p className="text-muted-foreground text-xs">{description}</p>
            ) : null}
          </div>
          {actions}
        </div>
      ) : null}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </Card>
  );
}

export function Field({
  label,
  error,
  hint,
  required,
  children,
  className,
}: {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label required={required}>{label}</Label>
      {children}
      {error ? (
        <p role="alert" className="text-destructive text-xs">
          {error}
        </p>
      ) : hint ? (
        <p className="text-muted-foreground text-xs">{hint}</p>
      ) : null}
    </div>
  );
}

export function DetailGrid({
  items,
}: {
  items: { label: string; value: ReactNode }[];
}) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-muted-foreground text-xs font-medium">
            {item.label}
          </dt>
          <dd className="text-foreground mt-0.5 text-sm break-words">
            {item.value || "-"}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* -------------------------------------------------------------------------- */
/*  Select with plain string options                                          */
/* -------------------------------------------------------------------------- */

export interface Option {
  value: string;
  label: string;
}

const EMPTY = "__empty__";

export function SelectBox({
  value,
  onChange,
  options,
  placeholder = "Select...",
  allowEmpty = false,
  emptyLabel = "None",
  size,
  disabled,
  invalid,
  "aria-label": ariaLabel,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  options: (Option | string)[];
  placeholder?: string;
  allowEmpty?: boolean;
  emptyLabel?: string;
  size?: "sm" | "md";
  disabled?: boolean;
  invalid?: boolean;
  "aria-label"?: string;
  className?: string;
}) {
  const normalized = options.map((o) =>
    typeof o === "string" ? { value: o, label: o } : o,
  );
  return (
    <Select
      value={value === "" ? (allowEmpty ? EMPTY : "") : value}
      onValueChange={(v) => onChange(v === EMPTY ? "" : v)}
      disabled={disabled}
    >
      <SelectTrigger
        size={size}
        aria-label={ariaLabel}
        aria-invalid={invalid}
        className={className}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {allowEmpty ? (
          <SelectItem value={EMPTY}>{emptyLabel}</SelectItem>
        ) : null}
        {normalized.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/* -------------------------------------------------------------------------- */
/*  Tabs                                                                      */
/* -------------------------------------------------------------------------- */

export function TabBar({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: { value: string; label: string; count?: number }[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn(
        "border-border flex gap-1 overflow-x-auto border-b",
        className,
      )}
    >
      {tabs.map((t) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
              active
                ? "border-primary text-primary"
                : "text-muted-foreground hover:text-foreground border-transparent",
            )}
          >
            {t.label}
            {t.count !== undefined ? (
              <span className="bg-muted ml-2 rounded-full px-1.5 py-0.5 text-[10px]">
                {t.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Pagination                                                                */
/* -------------------------------------------------------------------------- */

export function usePaged<T>(
  items: readonly T[],
  pageSize: number,
  resetKey: string = "",
) {
  const [state, setState] = useState({ page: 1, key: resetKey });
  const page = state.key === resetKey ? state.page : 1;
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const slice = useMemo(
    () => items.slice((safePage - 1) * pageSize, safePage * pageSize),
    [items, safePage, pageSize],
  );
  return {
    page: safePage,
    totalPages,
    slice,
    setPage: (p: number) =>
      setState({ page: Math.min(Math.max(1, p), totalPages), key: resetKey }),
  };
}

export function Pager({
  page,
  totalPages,
  total,
  pageSize,
  onPage,
}: {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onPage: (page: number) => void;
}) {
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  return (
    <nav
      aria-label="Pagination"
      className="border-border/70 flex flex-col gap-2 border-t px-5 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-muted-foreground text-xs" aria-live="polite">
        {total === 0 ? "No records" : `Showing ${first}-${last} of ${total}`}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeftIcon /> Previous
        </Button>
        <span className="text-muted-foreground text-xs">
          Page {page} of {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
        >
          Next <ChevronRightIcon />
        </Button>
      </div>
    </nav>
  );
}
