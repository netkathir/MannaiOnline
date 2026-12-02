"use client";

import { useMemo, useState, type FormEvent } from "react";
import { PlusIcon, XIcon } from "lucide-react";
import { toast } from "sonner";

import { Field, PageHead, SelectBox } from "@/components/admin/kit";
import { FormDialog } from "@/components/shared/form-dialog";
import { RecordViewDialog, onRowActivate, useRecordView } from "@/components/shared/record-view-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SearchClearButton } from "@/components/tables/search-clear-button";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCollection } from "@/hooks/use-collection";
import { formatDateTime, inr } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import type { PromoCode } from "@/types/commerce";

/**
 * Module 1.8 - Promo Code Management (frontend only).
 * PC-01 promo code list (search, status filter, activate / deactivate, usage)
 * and PC-02 add / edit promo code. Checkout validation lives in
 * `evaluatePromo`. Data is stored in this browser; nothing is sent to a server.
 */

const DISCOUNT_TYPE = "Percentage (%)";
const STATUS_FILTER = ["Active", "Inactive"];

interface Draft {
  name: string;
  code: string;
  discountPercent: string;
  minOrderAmount: string;
  maxUses: string;
  startAt: string;
  endAt: string;
  active: boolean;
}
type Errors = Partial<Record<keyof Draft, string>>;

const EMPTY: Draft = { name: "", code: "", discountPercent: "", minOrderAmount: "", maxUses: "1", startAt: "", endAt: "", active: true };

const FORM_ID = "promo-code-form";

export function PromoCodeManagementWorkspace() {
  const promos = useCollection<PromoCode>(COLLECTIONS.promos);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PromoCode | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return promos.items
      .filter((p) => status === "" || (status === "Active") === p.active)
      .filter((p) => needle === "" || `${p.code} ${p.name}`.toLowerCase().includes(needle));
  }, [promos.items, search, status]);

  function validate(d: Draft): Errors {
    const e: Errors = {};
    const code = d.code.trim();
    if (code === "") e.code = "Promo Code is required.";
    else if (/\s/.test(code)) e.code = "Promo Code cannot contain spaces.";
    else if (promos.items.some((p) => p.code.toUpperCase() === code.toUpperCase() && p.id !== editing?.id)) {
      e.code = "This promo code already exists.";
    }
    const pct = d.discountPercent.trim();
    if (pct === "") e.discountPercent = "Discount % is required.";
    else if (!Number.isFinite(Number(pct)) || Number(pct) <= 0 || Number(pct) > 100) {
      e.discountPercent = "Discount % must be greater than 0 and not more than 100.";
    }
    const min = d.minOrderAmount.trim();
    if (min !== "" && (!Number.isFinite(Number(min)) || Number(min) < 0)) {
      e.minOrderAmount = "Min Order Amount must be zero or greater.";
    }
    const max = d.maxUses.trim();
    if (max === "") e.maxUses = "Max Uses is required.";
    else if (!/^\d+$/.test(max) || Number(max) < 1) e.maxUses = "Max Uses must be a positive whole number.";
    if (d.startAt && Number.isNaN(new Date(d.startAt).getTime())) e.startAt = "Enter a valid date and time.";
    if (d.endAt && Number.isNaN(new Date(d.endAt).getTime())) e.endAt = "Enter a valid date and time.";
    if (!e.startAt && !e.endAt && d.startAt && d.endAt && new Date(d.endAt) <= new Date(d.startAt)) {
      e.endAt = "End Date & Time must be later than Start Date & Time.";
    }
    return e;
  }

  const record = useRecordView(promos.items);

  function close() {
    setOpen(false);
    setEditing(null);
    setDraft(EMPTY);
    setErrors({});
    record.resume();
  }
  function openAdd() {
    setEditing(null);
    setDraft(EMPTY);
    setErrors({});
    setOpen(true);
  }
  function openEdit(p: PromoCode) {
    setEditing(p);
    setDraft({
      name: p.name,
      code: p.code,
      discountPercent: String(p.discountPercent),
      minOrderAmount: p.minOrderAmount ? String(p.minOrderAmount) : "",
      maxUses: String(p.maxUses),
      startAt: p.startAt,
      endAt: p.endAt,
      active: p.active,
    });
    setErrors({});
    setOpen(true);
  }
  function setField<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((cur) => ({ ...cur, [key]: value }));
    setErrors((cur) => ({ ...cur, [key]: undefined }));
  }

  function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const problems = validate(draft);
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;
    const values = {
      name: draft.name.trim(),
      code: draft.code.trim().toUpperCase(),
      discountType: "Percentage" as const,
      discountPercent: Number(draft.discountPercent),
      minOrderAmount: draft.minOrderAmount.trim() === "" ? 0 : Number(draft.minOrderAmount),
      maxUses: Number(draft.maxUses),
      startAt: draft.startAt,
      endAt: draft.endAt,
      active: draft.active,
    };
    if (editing) {
      promos.patch(editing.id, values); // same record; the used count is kept
      toast.success("Promo code updated.");
    } else {
      promos.create("PRM-", { ...values, usedCount: 0 });
      toast.success("Promo code saved.");
    }
    close();
  }

  const viewItems = (p: PromoCode) => [
    { label: "Code", value: p.code },
    { label: "Name", value: p.name },
    { label: "Discount Type", value: DISCOUNT_TYPE },
    { label: "Discount", value: `${p.discountPercent}%` },
    { label: "Minimum Order Amount", value: p.minOrderAmount > 0 ? inr(p.minOrderAmount) : "" },
    { label: "Maximum Uses", value: String(p.maxUses) },
    { label: "Used", value: `${p.usedCount} / ${p.maxUses}` },
    { label: "Start Date & Time", value: p.startAt ? formatDateTime(p.startAt) : "" },
    { label: "End Date & Time", value: p.endAt ? formatDateTime(p.endAt) : "No expiry" },
    { label: "Active", value: p.active ? "Yes" : "No" },
  ];

  return (
    <div className="space-y-6">
      <PageHead
        title="Promo Code Management"
        description="Percentage discount codes customers can apply at checkout."
        actions={
          <Button onClick={openAdd}>
            <PlusIcon /> Add Promo Code
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="border-border/70 flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Input type="search" placeholder="Search by promo code or name" aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} className="pr-9 [&::-webkit-search-cancel-button]:hidden" />
            <SearchClearButton values={[search]} onClear={() => setSearch("")} />
          </div>
          <div className="sm:w-48">
            <SelectBox aria-label="Status" value={status} onChange={setStatus} allowEmpty emptyLabel="All" options={STATUS_FILTER} />
          </div>
          {status ? (
            <Button
              variant="ghost"
              onClick={() => setStatus("")}
            >
              <XIcon /> Clear filters
            </Button>
          ) : null}
        </div>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Promo Code</TableHead>
                <TableHead>Discount %</TableHead>
                <TableHead>Minimum Order Amount</TableHead>
                <TableHead>Max Uses</TableHead>
                <TableHead>Start Date &amp; Time</TableHead>
                <TableHead>End Date &amp; Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground py-8 text-center text-sm">
                    {promos.items.length === 0 ? "No promo codes configured." : "No data found"}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((p) => (
                  <TableRow key={p.id} className="cursor-pointer" onClick={(e) => onRowActivate(e, () => record.view(p))}>
                    <TableCell className="font-mono font-semibold">{p.code}</TableCell>
                    <TableCell>{p.discountPercent}%</TableCell>
                    <TableCell>{p.minOrderAmount > 0 ? inr(p.minOrderAmount) : "-"}</TableCell>
                    <TableCell>{p.maxUses}</TableCell>
                    <TableCell>{p.startAt ? formatDateTime(p.startAt) : "-"}</TableCell>
                    <TableCell>{p.endAt ? formatDateTime(p.endAt) : "No expiry"}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <FormDialog
        open={open}
        onOpenChange={(o) => {
          if (!o) close();
        }}
        title={editing ? "Edit Promo Code" : "Add Promo Code"}
        description="Promo Code, Discount Type, Discount % and Max Uses are required."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" form={FORM_ID}>
              {editing ? "Save Changes" : "Save Promo Code"}
            </Button>
          </>
        }
      >
        <form id={FORM_ID} noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Promo Name / Description" className="sm:col-span-2">
            <Input value={draft.name} aria-label="Promo Name / Description" onChange={(e) => setField("name", e.target.value)} />
          </Field>
          <Field label="Promo Code" required error={errors.code} hint="Unique code the customer enters at checkout.">
            <Input value={draft.code} aria-label="Promo Code" aria-invalid={Boolean(errors.code)} className="uppercase" onChange={(e) => setField("code", e.target.value)} />
          </Field>
          <Field label="Discount Type" required>
            <SelectBox aria-label="Discount Type" value={DISCOUNT_TYPE} onChange={() => {}} options={[DISCOUNT_TYPE]} />
          </Field>
          <Field label="Discount %" required error={errors.discountPercent}>
            <Input type="number" step="any" min={0} value={draft.discountPercent} aria-label="Discount %" aria-invalid={Boolean(errors.discountPercent)} onChange={(e) => setField("discountPercent", e.target.value)} />
          </Field>
          <Field label="Min Order Amount (₹)" error={errors.minOrderAmount} hint="Leave blank for no minimum.">
            <Input type="number" step="any" min={0} value={draft.minOrderAmount} aria-label="Min Order Amount" aria-invalid={Boolean(errors.minOrderAmount)} onChange={(e) => setField("minOrderAmount", e.target.value)} />
          </Field>
          <Field label="Max Uses" required error={errors.maxUses} hint="Maximum successful redemptions.">
            <Input type="number" step={1} min={1} value={draft.maxUses} aria-label="Max Uses" aria-invalid={Boolean(errors.maxUses)} onChange={(e) => setField("maxUses", e.target.value)} />
          </Field>
          <div className="hidden sm:block" />
          <Field label="Start Date & Time" error={errors.startAt} hint="Blank: valid immediately once active.">
            <Input type="datetime-local" value={draft.startAt} aria-label="Start Date & Time" aria-invalid={Boolean(errors.startAt)} onChange={(e) => setField("startAt", e.target.value)} />
          </Field>
          <Field label="End Date & Time" error={errors.endAt} hint="Blank: no expiry.">
            <Input type="datetime-local" value={draft.endAt} aria-label="End Date & Time" aria-invalid={Boolean(errors.endAt)} onChange={(e) => setField("endAt", e.target.value)} />
          </Field>
          <div className="flex items-center justify-between rounded-lg border p-3 sm:col-span-2">
            <div>
              <p className="text-sm font-medium">Active</p>
              <p className="text-muted-foreground text-xs">Inactive promo codes are rejected at checkout.</p>
            </div>
            <Switch checked={draft.active} onCheckedChange={(v) => setField("active", v)} aria-label="Active" />
          </div>
        </form>
      </FormDialog>

      <RecordViewDialog
        open={record.record !== null}
        onClose={record.close}
        title="Promo code details"
        description={record.record?.id}
        items={record.record ? viewItems(record.record) : []}
        onEdit={
          record.record
            ? () => {
                const row = record.record;
                if (row) record.edit(() => openEdit(row));
              }
            : undefined
        }
      />
    </div>
  );
}
