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
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import type { Banner } from "@/types/commerce";

/**
 * Module 1.6 - Banner Management (frontend only).
 * BM-01 banner list (search by title, status filter, visibility toggle, sort
 * order) and BM-02 add / edit banner. Only active banners reach the homepage,
 * in ascending Sort Order. Stored in this browser; nothing is sent to a server.
 */

const STATUS_FILTER = ["Active", "Inactive"];
const IMAGE_URL = /^(https?:\/\/\S+|\/\S+)$/i;
const LINK = /^(https?:\/\/\S+|\/\S*)$/i;

interface Draft {
  title: string;
  subtitle: string;
  imageUrl: string;
  buttonText: string;
  buttonLink: string;
  sortOrder: string;
  active: boolean;
}
type Errors = Partial<Record<keyof Draft, string>>;

const EMPTY: Draft = { title: "", subtitle: "", imageUrl: "", buttonText: "", buttonLink: "", sortOrder: "", active: true };

function validate(d: Draft): Errors {
  const e: Errors = {};
  if (d.title.trim() === "") e.title = "Title cannot be empty.";
  const img = d.imageUrl.trim();
  if (img === "") e.imageUrl = "Image URL is required.";
  else if (!IMAGE_URL.test(img)) e.imageUrl = "Enter a valid image URL (https://... or a /path).";
  const link = d.buttonLink.trim();
  if (link !== "" && !LINK.test(link)) e.buttonLink = "Enter a valid URL or an internal route starting with /.";
  const order = d.sortOrder.trim();
  if (order !== "" && !/^\d+$/.test(order)) e.sortOrder = "Sort Order must be a non-negative whole number.";
  return e;
}

const FORM_ID = "banner-form";

export function BannerManagementWorkspace() {
  const banners = useCollection<Banner>(COLLECTIONS.banners);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Banner | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return [...banners.items]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .filter((b) => status === "" || (status === "Active") === b.active)
      .filter((b) => needle === "" || b.title.toLowerCase().includes(needle));
  }, [banners.items, search, status]);

  const record = useRecordView(banners.items);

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
  function openEdit(b: Banner) {
    setEditing(b);
    setDraft({
      title: b.title,
      subtitle: b.subtitle,
      imageUrl: b.imageUrl,
      buttonText: b.buttonText,
      buttonLink: b.buttonLink,
      sortOrder: String(b.sortOrder),
      active: b.active,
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
    const values: Omit<Banner, "id"> = {
      title: draft.title.trim(),
      subtitle: draft.subtitle.trim(),
      imageUrl: draft.imageUrl.trim(),
      buttonText: draft.buttonText.trim(),
      buttonLink: draft.buttonLink.trim(),
      sortOrder: draft.sortOrder.trim() === "" ? 0 : Number(draft.sortOrder),
      active: draft.active,
    };
    if (editing) {
      banners.patch(editing.id, values); // same record, no duplicate
      toast.success("Banner updated.");
    } else {
      banners.create("BNR-", values);
      toast.success("Banner saved.");
    }
    close();
  }

  function updateSortOrder(b: Banner, raw: string) {
    const v = raw.trim();
    if (v === String(b.sortOrder)) return;
    if (!/^\d+$/.test(v)) {
      toast.error("Sort Order must be a non-negative whole number.");
      return;
    }
    banners.patch(b.id, { sortOrder: Number(v) });
    toast.success("Sort order updated.");
  }

  const viewItems = (b: Banner) => [
    { label: "Title", value: b.title },
    { label: "Subtitle", value: b.subtitle },
    { label: "Button Text", value: b.buttonText },
    { label: "Button Link", value: b.buttonLink },
    { label: "Sort Order", value: String(b.sortOrder) },
    { label: "Active", value: b.active ? "Yes" : "No" },
    {
      label: "Image",
      // eslint-disable-next-line @next/next/no-img-element
      value: b.imageUrl ? <img src={b.imageUrl} alt="" className="bg-muted h-24 w-44 rounded border object-cover" /> : "",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHead
        title="Banner Management"
        description="Homepage banners. Only Active banners are shown on the customer homepage, in ascending Sort Order."
        actions={
          <Button onClick={openAdd}>
            <PlusIcon /> Add Banner
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="border-border/70 flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Input type="search" placeholder="Search by title" aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} className="pr-9 [&::-webkit-search-cancel-button]:hidden" />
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
                <TableHead>Banner Image</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Subtitle</TableHead>
                <TableHead>Button Text</TableHead>
                <TableHead>Button Link</TableHead>
                <TableHead>Sort Order</TableHead>
                <TableHead>Active</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-muted-foreground py-8 text-center text-sm">
                    {banners.items.length === 0 ? "No banners configured." : "No data found"}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((b) => (
                  <TableRow key={b.id} className="cursor-pointer" onClick={(e) => onRowActivate(e, () => record.view(b))}>
                    <TableCell>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={b.imageUrl} alt={b.title} className="bg-muted h-10 w-20 rounded object-cover" />
                    </TableCell>
                    <TableCell className="font-medium">{b.title}</TableCell>
                    <TableCell>{b.subtitle || "-"}</TableCell>
                    <TableCell>{b.buttonText || "-"}</TableCell>
                    <TableCell className="max-w-48 truncate">{b.buttonLink || "-"}</TableCell>
                    <TableCell>
                      <Input
                        key={`${b.id}-${b.sortOrder}`}
                        type="number"
                        min={0}
                        step={1}
                        defaultValue={b.sortOrder}
                        aria-label={`Sort order for ${b.title}`}
                        className="h-8 w-20"
                        onBlur={(e) => updateSortOrder(b, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") e.currentTarget.blur();
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={b.active}
                        aria-label={`Active: ${b.title}`}
                        onCheckedChange={(v) => {
                          banners.patch(b.id, { active: v });
                          toast.success(v ? "Banner activated." : "Banner deactivated.");
                        }}
                      />
                    </TableCell>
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
        title={editing ? "Edit Banner" : "Add Banner"}
        description="Title and Image URL are required."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" form={FORM_ID}>
              {editing ? "Save Changes" : "Save Banner"}
            </Button>
          </>
        }
      >
        <form id={FORM_ID} noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" required error={errors.title} className="sm:col-span-2">
            <Input value={draft.title} aria-label="Title" aria-invalid={Boolean(errors.title)} onChange={(e) => setField("title", e.target.value)} />
          </Field>
          <Field label="Subtitle" className="sm:col-span-2">
            <Input value={draft.subtitle} aria-label="Subtitle" onChange={(e) => setField("subtitle", e.target.value)} />
          </Field>
          <Field label="Image URL" required error={errors.imageUrl} className="sm:col-span-2">
            <Input type="url" placeholder="https://example.com/banner.jpg" value={draft.imageUrl} aria-label="Image URL" aria-invalid={Boolean(errors.imageUrl)} onChange={(e) => setField("imageUrl", e.target.value)} />
            {IMAGE_URL.test(draft.imageUrl.trim()) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={draft.imageUrl.trim()} alt="Banner preview" className="bg-muted mt-2 h-24 w-44 rounded border object-cover" />
            ) : null}
          </Field>
          <Field label="Button Text" hint="e.g. Shop Now. Shown as a button only when a Button Link is also set.">
            <Input value={draft.buttonText} aria-label="Button Text" onChange={(e) => setField("buttonText", e.target.value)} />
          </Field>
          <Field label="Button Link" error={errors.buttonLink} hint="A full URL or an internal route such as /store/products.">
            <Input value={draft.buttonLink} aria-label="Button Link" aria-invalid={Boolean(errors.buttonLink)} onChange={(e) => setField("buttonLink", e.target.value)} />
          </Field>
          <Field label="Sort Order" error={errors.sortOrder} hint="Lower numbers are shown first.">
            <Input type="number" min={0} step={1} value={draft.sortOrder} aria-label="Sort Order" aria-invalid={Boolean(errors.sortOrder)} onChange={(e) => setField("sortOrder", e.target.value)} />
          </Field>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <p className="text-sm font-medium">Active</p>
              <p className="text-muted-foreground text-xs">Visible on the homepage when on.</p>
            </div>
            <Switch checked={draft.active} onCheckedChange={(v) => setField("active", v)} aria-label="Active" />
          </div>
        </form>
      </FormDialog>

      <RecordViewDialog
        open={record.record !== null}
        onClose={record.close}
        title="Banner details"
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
