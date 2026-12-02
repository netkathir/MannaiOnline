"use client";

import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import { PencilIcon, PlusIcon, PowerIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";

import { DataGrid, type GridColumn, type GridFilter } from "@/components/admin/data-grid";
import { PageHead, Pill } from "@/components/admin/kit";
import type { FieldDef } from "@/components/admin/record-form";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormDialog } from "@/components/shared/form-dialog";
import { RecordViewDialog, useRecordView } from "@/components/shared/record-view-dialog";
import { Button } from "@/components/ui/button";
import { useCollection } from "@/hooks/use-collection";
import type { CollectionDef } from "@/lib/frontend-services/collections";
import { nowIso } from "@/lib/frontend-services/collections";

/**
 * The form (react-hook-form + zod, ~40 KB gzipped) is only needed once a dialog
 * opens, so it is split out of every list page's first load.
 */
const RecordForm = dynamic(() => import("@/components/admin/record-form").then((m) => m.RecordForm), {
  ssr: false,
  loading: () => <div className="bg-muted h-40 animate-pulse rounded-lg" aria-busy="true" />,
});

export type { FieldDef, FieldType } from "@/components/admin/record-form";

/* -------------------------------------------------------------------------- */
/*  Resource manager                                                          */
/* -------------------------------------------------------------------------- */

interface ResourceManagerProps<T extends { id: string }> {
  title: string;
  description: string;
  singular: string;
  collection: CollectionDef<T>;
  idPrefix: string;
  fields: FieldDef[];
  /** Full default record for "Add" (everything except `id`). */
  defaults: Omit<T, "id">;
  columns: GridColumn<T>[];
  filters?: GridFilter<T>[];
  searchText: (row: T) => string;
  /** Rows this page lists. `validate` still sees the whole collection. */
  rowFilter?: (row: T) => boolean;
  /** Property toggled by the Activate/Deactivate row action (value "Active"/"Inactive"). */
  statusKey?: keyof T & string;
  detail?: (row: T) => ReactNode;
  detailSummary?: (row: T) => { label: string; value: ReactNode }[];
  /** Return a message to block deletion of a row. */
  blockDelete?: (row: T) => string | null;
  /** Return a message to block saving. */
  validate?: (draft: T, mode: "create" | "edit", all: readonly T[]) => string | null;
  /** Adjust a record before saving (timestamps, derived fields). */
  prepare?: (draft: T, mode: "create" | "edit") => T;
  rowActions?: (row: T) => ReactNode;
  headerActions?: ReactNode;
  exportName?: string;
  exportRow?: (row: T) => Record<string, unknown>;
  readOnly?: boolean;
  /** Row actions are only Edit: no view, activate/deactivate or delete. */
  editOnly?: boolean;
  formSize?: "sm" | "md" | "lg";
  pageSize?: number;
  defaultSort?: { id: string; dir: "asc" | "desc" };
  /** Runs after a record is deleted/saved (cascade, side effects). */
  onDeleted?: (row: T) => void;
}

export function ResourceManager<T extends { id: string }>({
  title,
  description,
  singular,
  collection,
  idPrefix,
  fields,
  defaults,
  columns,
  filters,
  searchText,
  rowFilter,
  statusKey,
  detail,
  detailSummary,
  blockDelete,
  validate,
  prepare,
  rowActions,
  headerActions,
  exportName,
  exportRow,
  readOnly = false,
  editOnly = false,
  formSize = "md",
  pageSize,
  defaultSort,
  onDeleted,
}: ResourceManagerProps<T>) {
  const store = useCollection<T>(collection);
  const [editing, setEditing] = useState<T | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<T | null>(null);
  const [formKey, setFormKey] = useState(0);

  const record = useRecordView(store.items);

  function closeForm() {
    setCreating(false);
    setEditing(null);
    record.resume();
  }

  function viewItems(row: T): { label: string; value: ReactNode }[] {
    if (detailSummary) return detailSummary(row);
    return fields.filter((f) => f.type !== "heading").map((f) => {
      const raw = (row as Record<string, unknown>)[f.name];
      const value = f.serialize ? (
        f.serialize(raw)
      ) : f.type === "switch" ? (
        raw ? "Yes" : "No"
      ) : f.type === "select" && (raw === "Active" || raw === "Inactive") ? (
        <Pill value={String(raw)} />
      ) : (
        String(raw ?? "")
      );
      return { label: f.label, value };
    });
  }

  function openCreate() {
    setFormKey((k) => k + 1);
    setCreating(true);
  }

  function save(values: Record<string, unknown>) {
    const mode = editing ? "edit" : "create";
    let draft = (editing ? { ...editing, ...values } : { ...defaults, ...values, id: "" }) as T;
    const problem = validate?.(draft, mode, store.items);
    if (problem) {
      toast.error(problem);
      return;
    }
    if (prepare) draft = prepare(draft, mode);
    if (editing) {
      store.patch(editing.id, draft);
      toast.success(`${singular} updated.`);
      closeForm();
    } else {
      store.create(idPrefix, draft as Omit<T, "id">);
      toast.success(`${singular} created.`);
      setCreating(false);
    }
  }

  function confirmDelete() {
    if (!deleting) return;
    const reason = blockDelete?.(deleting);
    if (reason) {
      toast.error(reason);
      return;
    }
    store.remove(deleting.id);
    onDeleted?.(deleting);
    toast.success(`${singular} deleted.`);
    if (record.record?.id === deleting.id) record.close();
    setDeleting(null);
  }

  function toggleStatus(row: T) {
    if (!statusKey) return;
    const next = (row[statusKey] as unknown) === "Active" ? "Inactive" : "Active";
    store.patch(row.id, { [statusKey]: next, ...(("updatedAt" in row) ? { updatedAt: nowIso() } : {}) } as Partial<T>);
    toast.success(`${singular} marked ${next.toLowerCase()}.`);
  }

  // Row controls live in the detail popup instead of a table Action column.
  function renderRowActions(row: T) {
    return (
      <>
        {rowActions?.(row)}
        {!readOnly ? (
          <>
            <Button variant="ghost" size="icon" aria-label={`Edit ${singular}`} onClick={() => setEditing(row)}>
              <PencilIcon />
            </Button>
            {statusKey && !editOnly ? (
              <Button
                variant="ghost"
                size="icon"
                aria-label={(row[statusKey] as unknown) === "Active" ? "Deactivate" : "Activate"}
                title={(row[statusKey] as unknown) === "Active" ? "Deactivate" : "Activate"}
                onClick={() => toggleStatus(row)}
              >
                <PowerIcon />
              </Button>
            ) : null}
            {editOnly ? null : (
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Delete ${singular}`}
                className="text-destructive hover:text-destructive"
                onClick={() => setDeleting(row)}
              >
                <Trash2Icon />
              </Button>
            )}
          </>
        ) : null}
      </>
    );
  }

  const showForm = creating || editing !== null;
  const formId = `rm-${idPrefix}form`;

  return (
    <div className="space-y-6">
      <PageHead
        title={title}
        description={description}
        actions={
          <>
            {headerActions}
            {!readOnly ? (
              <Button onClick={openCreate}>
                <PlusIcon /> Add {singular}
              </Button>
            ) : null}
          </>
        }
      />

      <DataGrid
        onRowClick={record.view}
        rows={rowFilter ? store.items.filter(rowFilter) : store.items}
        columns={columns}
        getId={(r) => r.id}
        searchText={searchText}
        searchPlaceholder={`Search ${title.toLowerCase()}...`}
        filters={filters}
        pageSize={pageSize}
        exportName={exportName}
        exportRow={exportRow}
        defaultSort={defaultSort}
        emptyTitle={`No ${title.toLowerCase()} yet`}
        emptyDescription={readOnly ? "Nothing to show." : `Add your first ${singular.toLowerCase()} to get started.`}
        emptyAction={
          readOnly ? undefined : (
            <Button onClick={openCreate}>
              <PlusIcon /> Add {singular}
            </Button>
          )
        }
      />

      <FormDialog
        open={showForm}
        onOpenChange={(open) => {
          if (!open) closeForm();
        }}
        title={editing ? `Edit ${singular}` : `Add ${singular}`}
        description={editing ? `Update the details of this ${singular.toLowerCase()}.` : `Enter the ${singular.toLowerCase()} details.`}
        size={formSize}
        footer={
          <>
            <Button variant="outline" onClick={closeForm}>
              Cancel
            </Button>
            <Button type="submit" form={formId}>
              {editing ? "Save changes" : `Create ${singular}`}
            </Button>
          </>
        }
      >
        {showForm ? (
          <RecordForm
            key={`${editing?.id ?? "new"}-${formKey}`}
            formId={formId}
            fields={fields}
            initial={(editing ?? defaults) as Record<string, unknown>}
            editing={editing !== null}
            onSubmit={save}
          />
        ) : null}
      </FormDialog>

      <RecordViewDialog
        open={record.record !== null}
        onClose={record.close}
        title={`${singular} details`}
        description={record.record?.id}
        items={record.record ? viewItems(record.record) : []}
        onEdit={
          readOnly
            ? undefined
            : () => {
                const row = record.record;
                record.edit(() => setEditing(row));
              }
        }
      >
        {record.record ? (
          <>
            {detail?.(record.record)}
            <div className="border-border flex flex-wrap justify-end gap-2 border-t pt-4">
              {renderRowActions(record.record)}
            </div>
          </>
        ) : null}
      </RecordViewDialog>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${singular.toLowerCase()}?`}
        description={`Record ${deleting?.id ?? ""} will be removed from the demo data. This only affects this browser.`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={confirmDelete}
      />
    </div>
  );
}
