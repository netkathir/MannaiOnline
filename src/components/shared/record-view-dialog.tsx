"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import { PencilIcon } from "lucide-react";

import { DetailGrid } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Read-only popup with the complete record. The pencil switches to edit mode. */
export function RecordViewDialog({
  open,
  onClose,
  title,
  description,
  items,
  children,
  onEdit,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  items: { label: string; value: ReactNode }[];
  children?: ReactNode;
  /** Omit for records that cannot be edited: no pencil is shown. */
  onEdit?: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent size="lg">
        <DialogHeader>
          <div className="flex items-center gap-2 pr-8">
            <DialogTitle>{title}</DialogTitle>
            {onEdit ? (
              <Button variant="ghost" size="icon" aria-label="Edit" title="Edit" onClick={onEdit}>
                <PencilIcon />
              </Button>
            ) : null}
          </div>
          <DialogDescription>{description ?? "Record details"}</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="space-y-5">
            <DetailGrid items={items} />
            {children}
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * View -> edit -> view flow. `edit` hides the view popup and opens the page's own
 * edit form; call `resume` when that form closes (Save or Cancel) to show the
 * record again with its latest values.
 */
export function useRecordView<T extends { id: string }>(rows: readonly T[]) {
  const [viewId, setViewId] = useState<string | null>(null);
  const [returnId, setReturnId] = useState<string | null>(null);
  return {
    record: rows.find((r) => r.id === viewId) ?? null,
    view: (row: T) => setViewId(row.id),
    close: () => setViewId(null),
    edit: (openForm: () => void) => {
      setReturnId(viewId);
      setViewId(null);
      openForm();
    },
    resume: () => {
      if (returnId) {
        setViewId(returnId);
        setReturnId(null);
      }
    },
  };
}

/** Runs `open` for clicks on a table row, ignoring clicks on the row's own controls. */
export function onRowActivate(event: MouseEvent<HTMLElement>, open: () => void) {
  const control = (event.target as Element).closest(
    "button, a, input, select, textarea, label, [role=switch], [role=checkbox]",
  );
  if (!control) open();
}
