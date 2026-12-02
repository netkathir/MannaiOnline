"use client";

import { useDeferredValue, useMemo, useState, type ReactNode } from "react";
import { ArrowDownIcon, ArrowUpIcon, DownloadIcon, SearchIcon, XIcon } from "lucide-react";

import { Pager, SelectBox, usePaged, type Option } from "@/components/admin/kit";
import { EmptyState } from "@/components/shared/empty-state";
import { RecordViewDialog, onRowActivate, useRecordView } from "@/components/shared/record-view-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { downloadCsv } from "@/lib/frontend-services/csv";
import { cn } from "@/lib/utils";
import { DateRangeFilter } from "@/components/tables/date-range-filter";
import { SearchClearButton } from "@/components/tables/search-clear-button";

export interface GridColumn<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  align?: "left" | "right";
  className?: string;
  hideBelow?: "md" | "lg";
}

export interface GridFilter<T> {
  id: string;
  label: string;
  options: (Option | string)[];
  get: (row: T) => string;
  /** Text of the empty option, e.g. "All Status". Defaults to "All <label>". */
  allLabel?: string;
}

export interface GridDateRange<T> {
  /** ISO date/time of the row used for the From / To comparison. */
  get: (row: T) => string;
}

interface DataGridProps<T> {
  rows: readonly T[];
  columns: GridColumn<T>[];
  getId: (row: T) => string;
  searchText: (row: T) => string;
  searchPlaceholder?: string;
  filters?: GridFilter<T>[];
  dateRange?: GridDateRange<T>;
  compactFilters?: boolean;
  pageSize?: number;
  toolbar?: ReactNode;
  /** Rendered inside the record detail popup, never as a table column. */
  rowActions?: (row: T) => ReactNode;
  onRowClick?: (row: T) => void;
  /** Without `onRowClick`, a row click opens a read-only popup of its columns. Set false for report tables. */
  rowPopup?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  exportName?: string;
  exportRow?: (row: T) => Record<string, unknown>;
  defaultSort?: { id: string; dir: "asc" | "desc" };
}

/**
 * Searchable, filterable, sortable, paginated table. All of it runs on the
 * in-memory mock rows; in Phase 2 the same props can be driven by server query
 * parameters.
 */
export function DataGrid<T>({
  rows,
  columns,
  getId,
  searchText,
  searchPlaceholder = "Search...",
  filters = [],
  dateRange,
  compactFilters = false,
  pageSize = 8,
  toolbar,
  rowActions,
  onRowClick,
  rowPopup = true,
  emptyTitle = "No records found",
  emptyDescription = "Records will appear here once they are added.",
  emptyAction,
  exportName,
  exportRow,
  defaultSort,
}: DataGridProps<T>) {
  const [query, setQuery] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState<{ id: string; dir: "asc" | "desc" } | null>(defaultSort ?? null);

  const rangeInvalid = from !== "" && to !== "" && from > to;

  // Typing stays responsive: filtering follows the input at lower priority.
  const deferredQuery = useDeferredValue(query);
  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    let out = rows.filter((r) => (q ? searchText(r).toLowerCase().includes(q) : true));
    for (const f of filters) {
      const v = values[f.id];
      if (v) out = out.filter((r) => f.get(r) === v);
    }
    if (dateRange && (from || to) && !rangeInvalid) {
      // Compare local calendar days so "To Date" includes the whole day.
      const day = (iso: string) => {
        const d = new Date(iso);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      };
      out = out.filter((r) => {
        const d = day(dateRange.get(r));
        return (!from || d >= from) && (!to || d <= to);
      });
    }
    if (sort) {
      const col = columns.find((c) => c.id === sort.id);
      if (col?.sortValue) {
        const get = col.sortValue;
        out = [...out].sort((a, b) => {
          const av = get(a);
          const bv = get(b);
          const cmp = typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv));
          return sort.dir === "asc" ? cmp : -cmp;
        });
      }
    }
    return out;
  }, [rows, deferredQuery, values, from, to, rangeInvalid, sort, filters, columns, searchText, dateRange]);

  const resetKey = `${query}|${JSON.stringify(values)}|${from}|${to}|${sort?.id}|${sort?.dir}`;
  const { slice, page, totalPages, setPage } = usePaged(filtered, pageSize, resetKey);
  const isFiltered = query !== "" || Object.values(values).some(Boolean) || from !== "" || to !== "";
  const popup = useRecordView(rows.map((row) => ({ id: getId(row), row })));
  const openRow = onRowClick ?? (rowPopup ? (row: T) => popup.view({ id: getId(row), row }) : undefined);

  function toggleSort(id: string) {
    setSort((cur) => (cur?.id === id ? (cur.dir === "asc" ? { id, dir: "desc" } : null) : { id, dir: "asc" }));
  }

  function clearFilters() {
    setValues({});
    setFrom("");
    setTo("");
  }

  return (
    <Card className="overflow-hidden">
      <div
        className={cn(
          "border-border/70 flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center",
          compactFilters && "gap-2 p-2.5 sm:p-3 md:flex-row md:items-center",
        )}
      >
        <div
          className={cn(
            "relative min-w-0 flex-1 lg:max-w-sm",
            compactFilters && "md:min-w-56 md:flex-1 md:max-w-xs lg:max-w-64",
          )}
        >
          <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label="Search"
            className="pr-9 pl-9"
          />
          <SearchClearButton values={[query]} onClear={() => setQuery("")} />
        </div>
        <div className={cn("flex flex-1 flex-wrap items-center gap-2", compactFilters && "gap-x-2 gap-y-1.5")}>
          {filters.map((f) => (
            <div key={f.id} className="w-full sm:w-44">
              <SelectBox
                aria-label={f.label}
                value={values[f.id] ?? ""}
                onChange={(v) => setValues((cur) => ({ ...cur, [f.id]: v }))}
                options={f.options}
                allowEmpty
                emptyLabel={f.allLabel ?? `All ${f.label.toLowerCase()}`}
                placeholder={f.label}
              />
            </div>
          ))}
          {dateRange ? (
            <DateRangeFilter
              from={from}
              to={to}
              onFromChange={setFrom}
              onToChange={setTo}
              error={
                rangeInvalid
                  ? "From Date must not be later than To Date."
                  : undefined
              }
              className="w-full sm:w-auto"
            />
          ) : null}
          {Object.values(values).some(Boolean) || from || to ? (
            <Button
              variant="outline"
              size="md"
              className={cn("w-full shrink-0 sm:w-auto", compactFilters && "sm:ml-auto")}
              onClick={clearFilters}
            >
              <XIcon /> Clear filters
            </Button>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          {exportName && exportRow ? (
            <Button
              variant="outline"
              onClick={() => downloadCsv(exportName, filtered.map(exportRow))}
              disabled={filtered.length === 0}
            >
              <DownloadIcon /> Export CSV
            </Button>
          ) : null}
          {toolbar}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          variant={isFiltered ? "no-results" : "empty"}
          title={isFiltered ? "No matching records" : emptyTitle}
          description={isFiltered ? "Try a different search term or clear your filters." : emptyDescription}
          action={isFiltered ? undefined : emptyAction}
        />
      ) : (
        <>
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {columns.map((c) => {
                    const active = sort?.id === c.id;
                    return (
                      <TableHead
                        key={c.id}
                        className={cn(
                          c.align === "right" && "text-right",
                          c.hideBelow === "md" && "hidden md:table-cell",
                          c.hideBelow === "lg" && "hidden lg:table-cell",
                        )}
                        aria-sort={active ? (sort?.dir === "asc" ? "ascending" : "descending") : undefined}
                      >
                        {c.sortValue ? (
                          <button
                            type="button"
                            onClick={() => toggleSort(c.id)}
                            className="hover:text-foreground inline-flex items-center gap-1"
                          >
                            {c.header}
                            {active ? (
                              sort?.dir === "asc" ? (
                                <ArrowUpIcon className="size-3" />
                              ) : (
                                <ArrowDownIcon className="size-3" />
                              )
                            ) : null}
                          </button>
                        ) : (
                          c.header
                        )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              </TableHeader>
              <TableBody>
                {slice.map((row) => (
                  <TableRow
                    key={getId(row)}
                    className={openRow ? "cursor-pointer" : undefined}
                    onClick={openRow ? (e) => onRowActivate(e, () => openRow(row)) : undefined}
                  >
                    {columns.map((c) => (
                      <TableCell
                        key={c.id}
                        className={cn(
                          c.align === "right" && "text-right",
                          c.hideBelow === "md" && "hidden md:table-cell",
                          c.hideBelow === "lg" && "hidden lg:table-cell",
                          c.className,
                        )}
                      >
                        {c.cell(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <Pager page={page} totalPages={totalPages} total={filtered.length} pageSize={pageSize} onPage={setPage} />
        </>
      )}
      <RecordViewDialog
        open={popup.record !== null}
        onClose={popup.close}
        title="Details"
        description={popup.record?.id}
        items={popup.record ? columns.map((c) => ({ label: c.header, value: c.cell((popup.record as { row: T }).row) })) : []}
      >
        {popup.record && rowActions ? (
          <div className="border-border flex flex-wrap justify-end gap-2 border-t pt-4">
            {rowActions(popup.record.row)}
          </div>
        ) : null}
      </RecordViewDialog>
    </Card>
  );
}
