"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

export type SelectMenuOption = { value: string; label: string };

export function SelectMenu({
  value,
  options,
  onChange,
  ariaLabel,
  className,
  triggerClassName,
  menuClassName,
  align = "start",
}: {
  value: string;
  options: readonly SelectMenuOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  className?: string;
  triggerClassName?: string;
  menuClassName?: string;
  align?: "start" | "end";
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const selectedLabel = options[selectedIndex]?.label ?? "";

  useEffect(() => {
    if (!open) return;

    const onMouseDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const openMenu = (index = selectedIndex) => {
    setActiveIndex(index);
    setOpen(true);
  };

  const closeMenu = (restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  };

  const choose = (option: SelectMenuOption) => {
    onChange(option.value);
    closeMenu(true);
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        openMenu(event.key === "ArrowUp" ? options.length - 1 : selectedIndex);
      }
      return;
    }

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActiveIndex((i) => (i + 1) % options.length);
        break;
      case "ArrowUp":
        event.preventDefault();
        setActiveIndex((i) => (i - 1 + options.length) % options.length);
        break;
      case "Home":
        event.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        event.preventDefault();
        setActiveIndex(options.length - 1);
        break;
      case "Enter":
      case " ": {
        event.preventDefault();
        const option = options[activeIndex];
        if (option) choose(option);
        break;
      }
      case "Escape":
        event.preventDefault();
        closeMenu(true);
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
        break;
    }
  };

  return (
    <div ref={rootRef} className={cn("relative", className)} onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-option-${activeIndex}` : undefined}
        onClick={() => (open ? closeMenu() : openMenu())}
        className={cn(
          "flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-[#dae8d3] bg-white px-2.5 text-sm font-medium text-[#14261a] shadow-sm transition-colors duration-150 hover:border-[#bdd6b1] hover:bg-[#fbfdfa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1f7a0c]/25",
          triggerClassName,
        )}
      >
        <span className="min-w-0 truncate text-left">{selectedLabel}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn("size-4 shrink-0 text-[#0a3d0c] transition-transform duration-200", open && "rotate-180")}
        />
      </button>
      <div
        id={listId}
        role="listbox"
        aria-label={ariaLabel}
        aria-hidden={!open}
        className={cn(
          "absolute top-[calc(100%+0.35rem)] z-50 min-w-[11rem] origin-top rounded-lg border border-[#dae8d3] bg-white p-1.5 shadow-[0_10px_24px_-14px_rgba(10,61,12,0.28)] transition duration-150 ease-out",
          open ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none -translate-y-1 scale-95 opacity-0",
          align === "end" ? "right-0" : "left-0",
          menuClassName,
        )}
      >
        {options.map((option, index) => {
          const selected = option.value === value;
          const active = index === activeIndex;
          return (
            <button
              key={option.value}
              type="button"
              role="option"
              id={`${listId}-option-${index}`}
              aria-selected={selected}
              tabIndex={-1}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(option)}
              className={cn(
                "flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left text-sm transition-colors",
                selected
                  ? "bg-[#e9f7e1] font-semibold text-[#155c08]"
                  : "text-[#14261a] hover:bg-[#f7faf5]",
                active && !selected && "bg-[#f7faf5] text-[#0a3d0c]",
              )}
            >
              <span className="min-w-0 truncate">{option.label}</span>
              {selected ? <Check aria-hidden="true" className="size-4 shrink-0 text-[#1f7a0c]" /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
