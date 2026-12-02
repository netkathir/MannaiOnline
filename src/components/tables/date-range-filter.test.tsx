import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DateRangeFilter } from "@/components/tables/date-range-filter";

describe("DateRangeFilter", () => {
  it("uses native date inputs without overlays or a second calendar icon", () => {
    const { container } = render(
      <DateRangeFilter from="" to="" onFromChange={vi.fn()} onToChange={vi.fn()} />,
    );

    const from = screen.getByLabelText("From Date");
    const to = screen.getByLabelText("To Date");

    expect(from).toHaveAttribute("type", "date");
    expect(to).toHaveAttribute("type", "date");
    expect(from).toHaveValue("");
    expect(to).toHaveValue("");
    expect(screen.getByText("From Date")).toBeInTheDocument();
    expect(screen.getByText("To Date")).toBeInTheDocument();
    expect(from).not.toHaveAttribute("placeholder");
    expect(to).not.toHaveAttribute("placeholder");
    expect(container.querySelectorAll("svg")).toHaveLength(2);
    expect(from.className).toContain("h-10");
    expect(from.className).toContain("min-w-44");
    expect(from.className).toContain("focus-visible:border-primary");
  });

  it("reports selected dates and keeps the bounds in sync", () => {
    const onFromChange = vi.fn();
    const onToChange = vi.fn();
    const { rerender } = render(
      <DateRangeFilter
        from=""
        to=""
        onFromChange={onFromChange}
        onToChange={onToChange}
      />,
    );

    fireEvent.change(screen.getByLabelText("From Date"), {
      target: { value: "2026-01-10" },
    });
    fireEvent.change(screen.getByLabelText("To Date"), {
      target: { value: "2026-01-20" },
    });

    expect(onFromChange).toHaveBeenCalledWith("2026-01-10");
    expect(onToChange).toHaveBeenCalledWith("2026-01-20");

    rerender(
      <DateRangeFilter
        from="2026-01-10"
        to="2026-01-20"
        onFromChange={onFromChange}
        onToChange={onToChange}
      />,
    );

    expect(screen.getByLabelText("From Date")).toHaveValue("2026-01-10");
    expect(screen.getByLabelText("From Date")).toHaveAttribute(
      "max",
      "2026-01-20",
    );
    expect(screen.getByLabelText("To Date")).toHaveValue("2026-01-20");
    expect(screen.getByLabelText("To Date")).toHaveAttribute(
      "min",
      "2026-01-10",
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("marks an invalid range and shows the error once", () => {
    render(
      <DateRangeFilter
        from="2026-01-20"
        to="2026-01-10"
        onFromChange={vi.fn()}
        onToChange={vi.fn()}
        error="From Date must not be later than To Date."
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "From Date must not be later than To Date.",
    );
    expect(screen.getByLabelText("From Date")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByLabelText("To Date")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("opens the picker on click and tolerates browsers that block it", () => {
    render(
      <DateRangeFilter from="" to="" onFromChange={vi.fn()} onToChange={vi.fn()} />,
    );
    const from = screen.getByLabelText("From Date");
    const showPicker = vi.fn();
    Object.defineProperty(from, "showPicker", { value: showPicker });

    fireEvent.click(from);
    expect(showPicker).toHaveBeenCalledTimes(1);

    const to = screen.getByLabelText("To Date");
    Object.defineProperty(to, "showPicker", {
      value: vi.fn(() => {
        throw new Error("picker already open");
      }),
    });
    expect(() => fireEvent.click(to)).not.toThrow();
  });

  it("supports focused and unfocused states", () => {
    render(
      <DateRangeFilter from="" to="" onFromChange={vi.fn()} onToChange={vi.fn()} />,
    );
    const from = screen.getByLabelText("From Date");

    from.focus();
    expect(document.activeElement).toBe(from);
    expect(from.className).toContain("focus-visible:border-primary");

    from.blur();
    expect(document.activeElement).not.toBe(from);
  });
});
