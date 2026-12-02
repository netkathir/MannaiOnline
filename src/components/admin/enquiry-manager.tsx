"use client";

import { useState, type ReactNode } from "react";
import { PencilIcon, SaveIcon } from "lucide-react";
import { toast } from "sonner";

import { DataGrid } from "@/components/admin/data-grid";
import { DetailGrid, Field, PageHead, Pill, SelectBox, StatCard } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useCollection } from "@/hooks/use-collection";
import { formatDate, formatDateTime } from "@/lib/frontend-services/calc";
import type { CollectionDef } from "@/lib/frontend-services/collections";
import { notifyCustomer } from "@/lib/frontend-services/notify";
import type { ProjectRequestStatus, RequestStatus } from "@/types/commerce";

type AnyStatus = RequestStatus | ProjectRequestStatus;

/** Research & Support / quotation workflow. */
export const REQUEST_STATUSES: AnyStatus[] = ["New", "Reviewing", "Contacted", "Supported", "Closed"];
/** Project Requests workflow. */
export const PROJECT_STATUSES: AnyStatus[] = ["New", "Reviewing", "Quoted", "Completed", "Rejected"];

interface EnquiryBase {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: AnyStatus;
  adminNotes: string;
  createdAt: string;
}

interface Props<T extends EnquiryBase> {
  title: string;
  description: string;
  singular: string;
  collection: CollectionDef<T>;
  /** Main line shown in the list and the detail header. */
  heading: (row: T) => string;
  /** Secondary text under the heading in the list. */
  subheading?: (row: T) => string;
  /** Extra list columns. */
  extraColumns?: { id: string; header: string; cell: (row: T) => ReactNode }[];
  /** Labelled content blocks shown in the detail panel. */
  sections: (row: T) => { label: string; value: ReactNode }[];
  extraFilters?: { id: string; label: string; options: string[]; get: (row: T) => string }[];
  embedded?: boolean;
  /** Explains what happens outside the application. */
  externalNote: string;
  /** Workflow statuses for this module. Defaults to the Research & Support flow. */
  statuses?: AnyStatus[];
  /** Label of the summary card that counts every record, e.g. "Total" or "Total Submissions". */
  totalLabel?: string;
  /** When false no notification is sent to the requester on a status change. */
  notifyOnStatusChange?: boolean;
}

/**
 * List + detail + status/notes workflow shared by project, quotation, research,
 * support and training-registration requests. These are enquiry records only:
 * follow-up happens outside the application, as agreed in scope.
 */
export function EnquiryManager<T extends EnquiryBase>({
  title,
  description,
  singular,
  collection,
  heading,
  subheading,
  extraColumns = [],
  sections,
  extraFilters = [],
  embedded = false,
  externalNote,
  statuses = REQUEST_STATUSES,
  totalLabel = "Total",
  notifyOnStatusChange = true,
}: Props<T>) {
  const store = useCollection<T>(collection);
  const [openId, setOpenId] = useState<string | null>(null);
  /** Unsaved edits of the open record; null while the panel is read-only. */
  const [draft, setDraft] = useState<{ status: AnyStatus; notes: string } | null>(null);
  const open = store.items.find((r) => r.id === openId) ?? null;
  const count = (s: AnyStatus) => store.items.filter((r) => r.status === s).length;

  function setStatus(row: T, status: AnyStatus) {
    if (row.status === status) return;
    store.patch(row.id, { status } as Partial<T>);
    // Request-status communication (FSD portal module 19), sent to the email on the request.
    if (notifyOnStatusChange) {
      notifyCustomer(row.email, {
        category: "Request",
        title: `${singular} ${row.id}: ${status}`,
        message: `The status of your ${singular.toLowerCase()} (${heading(row)}) is now "${status}".`,
      });
    }
    toast.success(`${singular} marked ${status.toLowerCase()}.`);
  }

  function closePanel() {
    setOpenId(null);
    setDraft(null);
  }

  function saveDraft() {
    if (!open || !draft) return;
    store.patch(open.id, { adminNotes: draft.notes.trim() } as Partial<T>);
    if (draft.status !== open.status) setStatus(open, draft.status);
    else toast.success("Changes saved.");
    setDraft(null);
  }

  return (
    <div className="space-y-6">
      {embedded ? null : (
        <PageHead title={title} description={description} />
      )}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {statuses.map((s) => (
          <StatCard key={s} label={s} value={count(s)} />
        ))}
        <StatCard label={totalLabel} value={store.items.length} tone="info" />
      </div>
      <DataGrid
        rows={store.items}
        getId={(r) => r.id}
        searchPlaceholder={`Search ${title.toLowerCase()}...`}
        searchText={(r) => `${heading(r)} ${r.name} ${r.email} ${r.id}`}
        compactFilters
        defaultSort={{ id: "date", dir: "desc" }}
        onRowClick={(r) => setOpenId(r.id)}
        filters={[{ id: "status", label: "Status", allLabel: "All", options: statuses, get: (r) => r.status }, ...extraFilters]}
        dateRange={{ get: (r) => r.createdAt }}
        columns={[
          {
            id: "heading",
            header: singular,
            sortValue: (r) => heading(r),
            cell: (r) => (
              <div>
                <p className="max-w-xs truncate font-medium">{heading(r)}</p>
                {subheading ? <p className="text-muted-foreground max-w-xs truncate text-xs">{subheading(r)}</p> : null}
              </div>
            ),
          },
          { id: "customer", header: "From", hideBelow: "md", cell: (r) => (<div><p>{r.name}</p><p className="text-muted-foreground text-xs">{r.email}</p></div>) },
          ...extraColumns.map((c) => ({ ...c, hideBelow: "lg" as const })),
          { id: "date", header: "Received", hideBelow: "md", sortValue: (r) => r.createdAt, cell: (r) => formatDate(r.createdAt) },
          { id: "status", header: "Status", cell: (r) => <Pill value={r.status} /> },
        ]}
        emptyTitle={`No ${title.toLowerCase()} yet`}
        emptyDescription="New submissions from the store will appear here."
      />

      <Sheet open={open !== null} onOpenChange={(o) => !o && closePanel()}>
        <SheetContent side="right" className="bg-card w-[34rem]">
          <div className="space-y-5 overflow-y-auto p-6">
            <div>
              <div className="flex items-center gap-2 pr-8">
                <SheetTitle className="text-lg font-semibold">{open ? heading(open) : ""}</SheetTitle>
                {open && !draft ? (
                  <Button variant="ghost" size="icon" aria-label="Edit" title="Edit" onClick={() => setDraft({ status: open.status, notes: open.adminNotes })}>
                    <PencilIcon />
                  </Button>
                ) : null}
              </div>
              <SheetDescription className="text-muted-foreground text-sm">
                {open?.id} · received {open ? formatDateTime(open.createdAt) : ""}
              </SheetDescription>
            </div>
            {open ? (
              <>
                {draft ? (
                  <Field label="Status">
                    <SelectBox value={draft.status} onChange={(v) => setDraft({ ...draft, status: v as AnyStatus })} options={statuses} />
                  </Field>
                ) : (
                  <DetailGrid items={[{ label: "Status", value: <Pill value={open.status} /> }]} />
                )}
                <DetailGrid
                  items={[
                    { label: "Name", value: open.name },
                    { label: "Email", value: open.email },
                    { label: "Phone", value: open.phone },
                  ]}
                />
                <div className="space-y-3">
                  {sections(open).map((s) => (
                    <div key={s.label}>
                      <p className="text-muted-foreground mb-1 text-[11px] font-semibold tracking-wide uppercase">{s.label}</p>
                      <div className="bg-muted/60 rounded-lg p-3 text-sm whitespace-pre-wrap">{s.value || "-"}</div>
                    </div>
                  ))}
                </div>
                {draft ? (
                  <>
                    <Field label="Admin notes" hint="Internal only. Not visible to the customer.">
                      <Textarea rows={4} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
                    </Field>
                    <div className="flex gap-2">
                      <Button onClick={saveDraft}>
                        <SaveIcon /> Save
                      </Button>
                      <Button variant="outline" onClick={() => setDraft(null)}>
                        Cancel
                      </Button>
                    </div>
                  </>
                ) : (
                  <DetailGrid items={[{ label: "Admin notes", value: open.adminNotes }]} />
                )}
                <p className="text-muted-foreground bg-muted rounded-lg p-3 text-xs">{externalNote}</p>
              </>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
