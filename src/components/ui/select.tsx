"use client";

import * as SelectPrimitive from "@radix-ui/react-select";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon, SearchIcon } from "lucide-react";
import * as React from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const Select = SelectPrimitive.Root;
export const SelectGroup = SelectPrimitive.Group;
export const SelectValue = SelectPrimitive.Value;

export function SelectTrigger({
  className,
  children,
  size = "md",
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & { size?: "sm" | "md" }) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      className={cn(
        "border-input bg-surface flex w-full items-center justify-between gap-2 rounded-lg border px-3 text-sm shadow-xs transition-[border-color,box-shadow] duration-200",
        size === "sm" ? "h-8" : "h-10",
        "data-placeholder:text-muted-foreground",
        "hover:border-ring/40",
        "focus-visible:border-ring focus-visible:ring-ring/25 focus-visible:ring-2 focus-visible:outline-none",
        "disabled:bg-muted disabled:cursor-not-allowed disabled:opacity-70",
        "aria-invalid:border-destructive",
        "[&>span]:truncate",
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon className="text-muted-foreground size-4 shrink-0" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

/** Text used to match an option, including custom `textValue`/`label` props. */
function optionText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(optionText).join(" ");
  if (React.isValidElement(node)) {
    const props = node.props as {
      children?: React.ReactNode;
      textValue?: string;
      label?: string;
      value?: string;
    };
    return [props.textValue, props.label, optionText(props.children), props.value]
      .filter(Boolean)
      .join(" ");
  }
  return "";
}

function isOption(node: React.ReactNode): boolean {
  return (
    React.isValidElement(node) &&
    (node.type === SelectPrimitive.Item || node.type === SelectItem)
  );
}

function isGroup(node: React.ReactNode): boolean {
  return (
    React.isValidElement(node) &&
    (node.type === SelectPrimitive.Group || node.type === SelectGroup)
  );
}

function isDecoration(node: React.ReactNode): boolean {
  return (
    React.isValidElement(node) &&
    (node.type === SelectPrimitive.Label ||
      node.type === SelectLabel ||
      node.type === SelectPrimitive.Separator ||
      node.type === SelectSeparator)
  );
}

function childrenOf(node: React.ReactNode): React.ReactNode {
  return React.isValidElement(node)
    ? (node.props as { children?: React.ReactNode }).children
    : undefined;
}

function hasOption(node: React.ReactNode): boolean {
  return React.Children.toArray(node).some((child) =>
    isOption(child) ? true : React.isValidElement(child) && hasOption(childrenOf(child)),
  );
}

/** Keeps labels/separators, drops only options that do not match the query. */
function filterOptions(node: React.ReactNode, query: string): React.ReactNode {
  return React.Children.map(node, (child) => {
    if (!React.isValidElement(child)) return null;

    if (isOption(child)) {
      return optionText(child).toLowerCase().includes(query) ? child : null;
    }
    if (child.type === React.Fragment) {
      const next = filterOptions(childrenOf(child), query);
      return hasOption(next) ? React.cloneElement(child, {}, next) : null;
    }
    if (isGroup(child)) {
      const next = React.Children.map(childrenOf(child), (grandchild) => {
        if (isOption(grandchild)) {
          return optionText(grandchild).toLowerCase().includes(query)
            ? grandchild
            : null;
        }
        return isDecoration(grandchild)
          ? grandchild
          : filterOptions(grandchild, query);
      });
      return hasOption(next) ? React.cloneElement(child, {}, next) : null;
    }

    const next = filterOptions(childrenOf(child), query);
    return hasOption(next) ? React.cloneElement(child, {}, next) : null;
  });
}

export function SelectContent({
  className,
  children,
  position = "popper",
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  const [query, setQuery] = React.useState("");
  const searchRef = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    searchRef.current?.focus();
  }, []);
  const normalizedQuery = query.trim().toLowerCase();
  const visibleChildren = React.useMemo(
    () => (normalizedQuery ? filterOptions(children, normalizedQuery) : children),
    [children, normalizedQuery],
  );
  const hasResults = hasOption(visibleChildren);

  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        position={position}
        className={cn(
          "border-border bg-popover text-popover-foreground relative z-50 max-h-72 min-w-[8rem] overflow-hidden rounded-xl border shadow-float",
          "data-[state=open]:animate-slide-in-top",
          position === "popper" && "w-full min-w-[var(--radix-select-trigger-width)]",
          className,
        )}
        {...props}
      >
        <div className="border-border/70 bg-popover border-b p-2">
          <div className="relative">
            <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input
              ref={searchRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                // Let Radix handle navigation/Enter/Escape, but keep typing local.
                if (event.key.length === 1 || event.key === "Backspace" || event.key === "Delete") {
                  event.stopPropagation();
                }
              }}
              onPointerDown={(event) => event.stopPropagation()}
              placeholder="Search options..."
              aria-label="Search options"
              autoComplete="off"
              className="h-8 border-0 bg-transparent pl-8 shadow-none focus-visible:ring-0"
            />
          </div>
        </div>
        <SelectPrimitive.ScrollUpButton className="flex h-6 items-center justify-center">
          <ChevronUpIcon className="text-muted-foreground size-4" />
        </SelectPrimitive.ScrollUpButton>
        <SelectPrimitive.Viewport className="scrollbar-thin p-1">
          {visibleChildren}
          {normalizedQuery && !hasResults ? (
            <div className="text-muted-foreground px-3 py-6 text-center text-sm">
              No results found
            </div>
          ) : null}
        </SelectPrimitive.Viewport>
        <SelectPrimitive.ScrollDownButton className="flex h-6 items-center justify-center">
          <ChevronDownIcon className="text-muted-foreground size-4" />
        </SelectPrimitive.ScrollDownButton>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

export function SelectItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "relative flex w-full cursor-default items-center gap-2 rounded-lg py-1.5 pr-8 pl-2 text-sm outline-none select-none",
        "focus:bg-accent focus:text-accent-foreground",
        "data-disabled:pointer-events-none data-disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <span className="absolute right-2 flex items-center">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="text-primary size-4" />
        </SelectPrimitive.ItemIndicator>
      </span>
    </SelectPrimitive.Item>
  );
}

export function SelectLabel({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      className={cn("text-muted-foreground px-2 py-1.5 text-xs font-semibold", className)}
      {...props}
    />
  );
}

export function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator className={cn("bg-border -mx-1 my-1 h-px", className)} {...props} />
  );
}
