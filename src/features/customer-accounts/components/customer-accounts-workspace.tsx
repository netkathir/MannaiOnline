"use client";

import { DownloadIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { Can } from "@/components/shared/can";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { RecordViewDialog } from "@/components/shared/record-view-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { DataTable, type DataTableColumn } from "@/components/tables/data-table";
import { FilterBar, FilterSelect } from "@/components/tables/filter-bar";
import { Pagination } from "@/components/tables/pagination";
import { RowActions } from "@/components/tables/row-actions";
import { SearchInput } from "@/components/tables/search-input";
import { SortableColumnHeader } from "@/components/tables/sortable-column-header";
import { TABLE_QUERY_KEYS } from "@/constants/pagination";
import { PERMISSIONS } from "@/constants/permissions";
import { RECORD_STATUS, RECORD_STATUS_OPTIONS } from "@/constants/status";
import {
  activateCustomerAccountAction,
  deactivateCustomerAccountAction,
  exportCustomerAccountsAction,
} from "@/features/customer-accounts/actions";
import { useTableParams } from "@/hooks/use-table-params";
import { cn } from "@/lib/utils";
import type { CustomerAccountListItem } from "@/types/customer-account";
import type { PaginationMeta } from "@/types/pagination";
import { EMPTY_VALUE_PLACEHOLDER, formatDate } from "@/utils/format";

interface CustomerAccountsWorkspaceProps {
  readonly items: readonly CustomerAccountListItem[];
  readonly meta: PaginationMeta;
  readonly isFiltered: boolean;
  readonly exportFilters: {
    readonly search?: string;
    readonly status?: CustomerAccountListItem["status"];
  };
}

type PendingConfirm = {
  readonly kind: "activate" | "deactivate";
  readonly row: CustomerAccountListItem;
};

function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function CustomerAccountsWorkspace({
  items,
  meta,
  isFiltered,
  exportFilters,
}: CustomerAccountsWorkspaceProps) {
  const router = useRouter();
  const { isPending } = useTableParams();
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const viewingRow = items.find((row) => row.publicId === viewingId) ?? null;
  const [isExporting, startExport] = useTransition();

  async function runPendingConfirm() {
    if (!pending) {
      return;
    }

    const { kind, row } = pending;
    const result =
      kind === "activate"
        ? await activateCustomerAccountAction({ publicId: row.publicId })
        : await deactivateCustomerAccountAction({ publicId: row.publicId });

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success(result.message);
    router.refresh();
  }

  function handleExport() {
    startExport(async () => {
      const result = await exportCustomerAccountsAction({
        ...(exportFilters.search ? { search: exportFilters.search } : {}),
        ...(exportFilters.status ? { status: exportFilters.status } : {}),
      });

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      downloadCsv(result.data.filename, result.data.csv);
      if (result.data.truncated) {
        toast.warning("Export was limited to the maximum row count. Narrow the filters to export the rest.");
      } else {
        toast.success(result.message);
      }
    });
  }

  const columns = useMemo<DataTableColumn<CustomerAccountListItem>[]>(
    () => [
      {
        id: "name",
        header: <SortableColumnHeader field="name" label="Name" />,
        cell: (row) => <span className="truncate font-medium">{row.name}</span>,
      },
      {
        id: "email",
        header: <SortableColumnHeader field="email" label="Email" />,
        cell: (row) => <span className="truncate">{row.email}</span>,
      },
      {
        id: "phone",
        header: "Phone",
        cell: (row) => row.phone ?? EMPTY_VALUE_PLACEHOLDER,
        hideBelowMd: true,
      },
      {
        id: "verified",
        header: "Email",
        cell: (row) =>
          row.emailVerified ? <Badge variant="success">Verified</Badge> : <Badge variant="outline">Unverified</Badge>,
        hideBelowMd: true,
      },
      {
        id: "status",
        header: <SortableColumnHeader field="status" label="Status" />,
        cell: (row) => <StatusBadge status={row.status} />,
      },
      {
        id: "lastLoginAt",
        header: <SortableColumnHeader field="lastLoginAt" label="Last sign-in" />,
        cell: (row) => (row.lastLoginAt ? formatDate(row.lastLoginAt) : EMPTY_VALUE_PLACEHOLDER),
        hideBelowMd: true,
      },
      {
        id: "createdAt",
        header: <SortableColumnHeader field="createdAt" label="Registered" />,
        cell: (row) => formatDate(row.createdAt),
        hideBelowMd: true,
      },
    ],
    [],
  );

  function renderRowActions(row: CustomerAccountListItem) {
    return (
      <Can permission={PERMISSIONS.STOREFRONT_ACCOUNTS.EDIT}>
        <RowActions label={`Actions for ${row.name}`}>
          {row.status === RECORD_STATUS.INACTIVE ? (
            <DropdownMenuItem onSelect={() => setPending({ kind: "activate", row })}>
              Activate
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => setPending({ kind: "deactivate", row })}>
              Deactivate
            </DropdownMenuItem>
          )}
        </RowActions>
      </Can>
    );
  }

  const confirmCopy = pending
    ? pending.kind === "deactivate"
      ? {
          title: `Deactivate ${pending.row.name}?`,
          description:
            "They will be signed out of the online shop and will not be able to sign in until reactivated.",
          confirmLabel: "Deactivate",
        }
      : {
          title: `Activate ${pending.row.name}?`,
          description: "They will be able to sign in to the online shop again.",
          confirmLabel: "Activate",
        }
    : null;

  return (
    <>
      <Card className={cn(isPending && "opacity-70")}>
        <FilterBar hasActiveFilters={isFiltered}>
          <SearchInput placeholder="Search name, email, phone…" label="Search accounts" />
          <FilterSelect
            paramKey={TABLE_QUERY_KEYS.STATUS}
            label="Status"
            options={RECORD_STATUS_OPTIONS}
            allLabel="All statuses"
            className="sm:w-44"
          />
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            <Can permission={PERMISSIONS.STOREFRONT_ACCOUNTS.EXPORT}>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isExporting}
                onClick={handleExport}
              >
                <DownloadIcon />
                Export
              </Button>
            </Can>
          </div>
        </FilterBar>
        <DataTable
          columns={columns}
          rows={items}
          getRowId={(row) => row.publicId}
          isFiltered={isFiltered}
          caption="Storefront accounts"
          onRowClick={(row) => setViewingId(row.publicId)}
        />
        {items.length > 0 || meta.totalItems > 0 ? <Pagination meta={meta} /> : null}
      </Card>

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPending(null);
          }
        }}
        title={confirmCopy?.title ?? ""}
        description={confirmCopy?.description ?? ""}
        confirmLabel={confirmCopy?.confirmLabel}
        variant={pending?.kind === "deactivate" ? "destructive" : "primary"}
        onConfirm={runPendingConfirm}
      />

      <RecordViewDialog
        open={viewingRow !== null}
        onClose={() => setViewingId(null)}
        title="Storefront account details"
        description={viewingRow?.publicId}
        items={viewingRow ? columns.map((c) => ({ label: typeof c.header === "string" ? c.header : c.id, value: c.cell(viewingRow) })) : []}
      >
        {viewingRow ? (
          <div className="border-border flex flex-wrap justify-end gap-2 border-t pt-4">
            {renderRowActions(viewingRow)}
          </div>
        ) : null}
      </RecordViewDialog>
    </>
  );
}
