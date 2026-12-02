"use client";

import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { PlusIcon, UploadIcon, XIcon } from "lucide-react";
import { toast } from "sonner";

import { MB, loadImage } from "@/components/admin/training-configuration-workspace";
import { Field, PageHead, SelectBox } from "@/components/admin/kit";
import { FormDialog } from "@/components/shared/form-dialog";
import { RecordViewDialog, onRowActivate, useRecordView } from "@/components/shared/record-view-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SearchClearButton } from "@/components/tables/search-clear-button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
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
import { formatDateTime } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import type { Campaign } from "@/types/commerce";

/**
 * FSD module 11 - Campaign Management (frontend only): promotional campaigns
 * with an image, content, link and action button. Active campaigns appear in
 * the "Promotional campaigns" section of the customer homepage, in ascending
 * Sort Order. Stored in this browser; nothing is sent to a server.
 */

const STATUS_FILTER = ["Active", "Inactive"];
const IMAGE_SRC = /^(https?:\/\/\S+|\/\S+|data:image\/\S+)$/i;
const LINK = /^(https?:\/\/\S+|\/\S*)$/i;
const FORM_ID = "campaign-form";

interface Draft {
  title: string;
  content: string;
  imageUrl: string;
  buttonText: string;
  buttonLink: string;
  startAt: string;
  endAt: string;
  sortOrder: string;
  active: boolean;
}
type Errors = Partial<Record<keyof Draft, string>>;

const EMPTY: Draft = { title: "", content: "", imageUrl: "", buttonText: "", buttonLink: "", startAt: "", endAt: "", sortOrder: "", active: true };

function validate(d: Draft): Errors {
  const e: Errors = {};
  if (d.title.trim() === "") e.title = "Campaign title is required.";
  const img = d.imageUrl.trim();
  if (img === "") e.imageUrl = "Campaign image is required.";
  else if (!IMAGE_SRC.test(img)) e.imageUrl = "Enter a valid image URL (https://... or a /path), or upload an image.";
  const text = d.buttonText.trim();
  const link = d.buttonLink.trim();
  if (link !== "" && !LINK.test(link)) e.buttonLink = "Enter a valid URL or an internal route starting with /.";
  else if (text !== "" && link === "") e.buttonLink = "Button Link is required when Button Text is set.";
  if (link !== "" && text === "") e.buttonText = "Button Text is required when Button Link is set.";
  if (d.startAt === "") e.startAt = "Start Date & Time is required.";
  else if (Number.isNaN(new Date(d.startAt).getTime())) e.startAt = "Enter a valid start date and time.";
  if (d.endAt === "") e.endAt = "End Date & Time is required.";
  else if (Number.isNaN(new Date(d.endAt).getTime())) e.endAt = "Enter a valid end date and time.";
  else if (!e.startAt && new Date(d.endAt) <= new Date(d.startAt)) e.endAt = "End Date & Time must be after the start.";
  const order = d.sortOrder.trim();
  if (order !== "" && !/^\d+$/.test(order)) e.sortOrder = "Sort Order must be a non-negative whole number.";
  return e;
}

export function CampaignManagementWorkspace() {
  const campaigns = useCollection<Campaign>(COLLECTIONS.campaigns);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return [...campaigns.items]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .filter((c) => status === "" || (status === "Active") === c.active)
      .filter((c) => needle === "" || c.title.toLowerCase().includes(needle));
  }, [campaigns.items, search, status]);

  const record = useRecordView(campaigns.items);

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
  function openEdit(c: Campaign) {
    setEditing(c);
    setDraft({
      title: c.title,
      content: c.content,
      imageUrl: c.imageUrl,
      buttonText: c.buttonText,
      buttonLink: c.buttonLink,
      startAt: c.startAt,
      endAt: c.endAt ?? "",
      sortOrder: String(c.sortOrder),
      active: c.active,
    });
    setErrors({});
    setOpen(true);
  }
  function setField<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((cur) => ({ ...cur, [key]: value }));
    setErrors((cur) => ({ ...cur, [key]: undefined }));
  }

  async function pickImage(ev: ChangeEvent<HTMLInputElement>) {
    const file = ev.target.files?.[0];
    ev.target.value = "";
    if (!file) return;
    try {
      setField("imageUrl", await loadImage(file, 5 * MB, 1400));
    } catch (err) {
      setErrors((cur) => ({ ...cur, imageUrl: err instanceof Error ? err.message : "Could not use that image." }));
    }
  }

  function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const problems = validate(draft);
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;
    const values: Omit<Campaign, "id"> = {
      title: draft.title.trim(),
      content: draft.content.trim(),
      imageUrl: draft.imageUrl.trim(),
      buttonText: draft.buttonText.trim(),
      buttonLink: draft.buttonLink.trim(),
      startAt: draft.startAt,
      endAt: draft.endAt,
      sortOrder: draft.sortOrder.trim() === "" ? 0 : Number(draft.sortOrder),
      active: draft.active,
    };
    if (editing) {
      campaigns.patch(editing.id, values);
      toast.success("Campaign updated.");
    } else {
      campaigns.create("CMP-", values);
      toast.success("Campaign saved.");
    }
    close();
  }

  const previewable = IMAGE_SRC.test(draft.imageUrl.trim());

  const viewItems = (c: Campaign) => [
    { label: "Title", value: c.title },
    { label: "Subtitle", value: c.content },
    { label: "Button Text", value: c.buttonText },
    { label: "Button Link", value: c.buttonLink },
    { label: "Start Date & Time", value: c.startAt ? formatDateTime(c.startAt) : "" },
    { label: "End Date & Time", value: c.endAt ? formatDateTime(c.endAt) : "" },
    { label: "Sort Order", value: String(c.sortOrder) },
    { label: "Active", value: c.active ? "Yes" : "No" },
    {
      label: "Campaign Image",
      // eslint-disable-next-line @next/next/no-img-element
      value: c.imageUrl ? <img src={c.imageUrl} alt="" className="bg-muted h-24 w-44 rounded border object-cover" /> : "",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHead
        title="Campaign Management"
        description="Promotional campaigns shown on the customer homepage. Only Active campaigns between their start and end date and time are displayed, in ascending Sort Order."
        actions={
          <Button onClick={openAdd}>
            <PlusIcon /> Add Campaign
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
                <TableHead>Image</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Subtitle</TableHead>
                <TableHead>Button Text</TableHead>
                <TableHead>Button Link</TableHead>
                <TableHead>Start Date &amp; Time</TableHead>
                <TableHead>End Date &amp; Time</TableHead>
                <TableHead>Active</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-muted-foreground py-8 text-center text-sm">
                    {campaigns.items.length === 0 ? "No campaigns configured." : "No data found"}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((c) => (
                  <TableRow key={c.id} className="cursor-pointer" onClick={(e) => onRowActivate(e, () => record.view(c))}>
                    <TableCell>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={c.imageUrl} alt={c.title} className="bg-muted h-10 w-20 rounded object-cover" />
                    </TableCell>
                    <TableCell className="font-medium">{c.title}</TableCell>
                    <TableCell className="max-w-56 truncate">{c.content || "-"}</TableCell>
                    <TableCell>{c.buttonText || "-"}</TableCell>
                    <TableCell className="max-w-48 truncate">{c.buttonLink || "-"}</TableCell>
                    <TableCell className="whitespace-nowrap">{c.startAt ? formatDateTime(c.startAt) : "-"}</TableCell>
                    <TableCell className="whitespace-nowrap">{c.endAt ? formatDateTime(c.endAt) : "-"}</TableCell>
                    <TableCell>
                      <Switch
                        checked={c.active}
                        aria-label={`Active: ${c.title}`}
                        onCheckedChange={(v) => {
                          campaigns.patch(c.id, { active: v });
                          toast.success(v ? "Campaign activated." : "Campaign deactivated.");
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
        title={editing ? "Edit Campaign" : "Add Campaign"}
        description="Title, start and end date and time, and campaign image are required."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" form={FORM_ID}>
              {editing ? "Save Changes" : "Save Campaign"}
            </Button>
          </>
        }
      >
        <form id={FORM_ID} noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Campaign Title" required error={errors.title} className="sm:col-span-2">
            <Input value={draft.title} aria-label="Campaign Title" aria-invalid={Boolean(errors.title)} onChange={(e) => setField("title", e.target.value)} />
          </Field>
          <Field label="Subtitle" className="sm:col-span-2" hint="Supporting text or promotional description.">
            <Textarea rows={3} value={draft.content} aria-label="Subtitle" onChange={(e) => setField("content", e.target.value)} />
          </Field>
          <Field label="Campaign Image" required error={errors.imageUrl} className="sm:col-span-2" hint="Upload a PNG, JPG or WebP (max 5 MB), or paste an image URL.">
            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="text"
                placeholder="https://example.com/campaign.jpg"
                value={draft.imageUrl.startsWith("data:") ? "" : draft.imageUrl}
                aria-label="Image URL"
                aria-invalid={Boolean(errors.imageUrl)}
                onChange={(e) => setField("imageUrl", e.target.value)}
                className="min-w-0 flex-1"
              />
              <Button asChild variant="outline">
                <label className="cursor-pointer">
                  <UploadIcon /> Upload
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={pickImage} />
                </label>
              </Button>
            </div>
            {previewable ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={draft.imageUrl.trim()} alt="Campaign preview" className="bg-muted mt-2 h-24 w-44 rounded border object-cover" />
            ) : null}
          </Field>
          <Field label="Button Text" error={errors.buttonText} hint="e.g. Shop Now. Shown with the Button Link.">
            <Input value={draft.buttonText} aria-label="Button Text" aria-invalid={Boolean(errors.buttonText)} onChange={(e) => setField("buttonText", e.target.value)} />
          </Field>
          <Field label="Button Link" error={errors.buttonLink} hint="A full URL or an internal route such as /store/products.">
            <Input value={draft.buttonLink} aria-label="Button Link" aria-invalid={Boolean(errors.buttonLink)} onChange={(e) => setField("buttonLink", e.target.value)} />
          </Field>
          <Field label="Start Date & Time" required error={errors.startAt} hint="The campaign appears on the homepage from this time.">
            <Input type="datetime-local" value={draft.startAt} aria-label="Start Date & Time" aria-invalid={Boolean(errors.startAt)} onChange={(e) => setField("startAt", e.target.value)} />
          </Field>
          <Field label="End Date & Time" required error={errors.endAt} hint="The campaign stops appearing after this time.">
            <Input type="datetime-local" value={draft.endAt} min={draft.startAt || undefined} aria-label="End Date & Time" aria-invalid={Boolean(errors.endAt)} onChange={(e) => setField("endAt", e.target.value)} />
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
        title="Campaign details"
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
