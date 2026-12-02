"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { PlusIcon, UploadIcon } from "lucide-react";
import { toast } from "sonner";

import { Field, PageHead, Panel, Pill, SelectBox } from "@/components/admin/kit";
import { FormDialog } from "@/components/shared/form-dialog";
import { RecordViewDialog, onRowActivate, useRecordView } from "@/components/shared/record-view-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { useCollection, useSettings } from "@/hooks/use-collection";
import { formatDate, inr } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import type { TrainingLevel, TrainingProgram, TrainingStatus } from "@/types/commerce";

/**
 * Module 1.4 - Training Configuration (frontend only).
 * TC-01 banner, TC-02 programme list, TC-03 add / edit programme. Data lives in
 * this browser's storage; nothing is sent to a server.
 */

const LEVELS: TrainingLevel[] = ["Beginner", "Intermediate", "Advanced"];
const STATUSES: TrainingStatus[] = ["Available Now", "Coming Soon", "Closed"];
const IMAGE_TYPES = /\.(png|jpe?g|webp)$/i;
export const MB = 1024 * 1024;

/**
 * Validates an image against the BRD limits, then re-encodes it at a bounded
 * size so it fits in browser storage (the browser cannot hold a 5-10 MB data URL).
 */
export function loadImage(file: File, maxBytes: number, maxWidth: number): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!IMAGE_TYPES.test(file.name) || !/^image\/(png|jpeg|webp)$/.test(file.type)) {
      return reject(new Error("Only PNG, JPG and WebP images are allowed."));
    }
    if (file.size > maxBytes) {
      return reject(new Error(`The image must not exceed ${maxBytes / MB} MB.`));
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxWidth / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/webp", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("The selected file is not a readable image."));
    };
    img.src = url;
  });
}

/* -------------------------------------------------------------------------- */
/*  TC-01 Training Portal Banner                                              */
/* -------------------------------------------------------------------------- */

function BannerPanel() {
  const [settings, set] = useSettings();
  const [error, setError] = useState("");

  async function pick(ev: ChangeEvent<HTMLInputElement>) {
    const file = ev.target.files?.[0];
    ev.target.value = "";
    if (!file) return;
    try {
      const data = await loadImage(file, 5 * MB, 1600);
      set({ trainingImage: data }); // automatically saved on selection
      setError("");
      toast.success("Demos & Workshops banner saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not use that image.");
    }
  }

  return (
    <Panel
      title="TC-01 – Demos & Workshops Banner"
      description="Shown at the top of the public Demos & Workshops page. PNG, JPG or WebP, up to 5 MB. Saved automatically when you select an image."
    >
      <div className="space-y-3">
        {settings.trainingImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={settings.trainingImage} alt="Demos & Workshops banner" className="bg-muted max-h-48 w-full rounded-lg border object-cover" />
        ) : (
          <p className="text-muted-foreground text-sm">No banner configured.</p>
        )}
        <label className="border-input hover:bg-accent inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-medium">
          <UploadIcon className="size-4" /> {settings.trainingImage ? "Update Banner" : "Upload Banner"}
          <input type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" className="sr-only" aria-label="Demos & Workshops Banner Image" onChange={pick} />
        </label>
        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        ) : null}
      </div>
    </Panel>
  );
}

/* -------------------------------------------------------------------------- */
/*  TC-03 Add / Edit Training Programme                                       */
/* -------------------------------------------------------------------------- */

interface Draft {
  title: string;
  description: string;
  imageUrl: string;
  imageData: string;
  instructor: string;
  duration: string;
  startDate: string;
  endDate: string;
  level: TrainingLevel;
  status: TrainingStatus;
  seats: string;
  price: string;
  topics: string;
}
type Errors = Partial<Record<keyof Draft, string>>;

const EMPTY: Draft = {
  title: "",
  description: "",
  imageUrl: "",
  imageData: "",
  instructor: "",
  duration: "",
  startDate: "",
  endDate: "",
  level: "Beginner",
  status: "Available Now",
  seats: "",
  price: "",
  topics: "",
};

function toDraft(p: TrainingProgram): Draft {
  const uploaded = p.image.startsWith("data:");
  return {
    title: p.title,
    description: p.description,
    imageUrl: uploaded ? "" : p.image,
    imageData: uploaded ? p.image : "",
    instructor: p.instructor,
    duration: p.duration,
    startDate: p.startDate,
    endDate: p.endDate,
    level: p.level,
    status: p.status,
    seats: p.seats === null ? "" : String(p.seats),
    price: p.price ? String(p.price) : "",
    topics: p.topics,
  };
}

function validate(d: Draft): Errors {
  const e: Errors = {};
  if (d.title.trim() === "") e.title = "Title cannot be empty.";
  if (d.description.trim() === "") e.description = "Description cannot be empty.";
  const url = d.imageUrl.trim();
  if (url !== "" && !/^(https?:\/\/\S+|\/\S+)$/i.test(url)) e.imageUrl = "Enter a valid image URL.";
  if (d.startDate && d.endDate && d.endDate < d.startDate) e.endDate = "End Date cannot be earlier than Start Date.";
  const seats = d.seats.trim();
  if (seats !== "" && !/^\d+$/.test(seats)) e.seats = "Seats must be a non-negative whole number.";
  const price = d.price.trim();
  if (price !== "" && (!Number.isFinite(Number(price)) || Number(price) < 0)) e.price = "Price must be a non-negative number.";
  return e;
}

const FORM_ID = "training-programme-form";

export function TrainingConfigurationWorkspace() {
  const programs = useCollection<TrainingProgram>(COLLECTIONS.trainingPrograms);
  const [editing, setEditing] = useState<TrainingProgram | null>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});

  const record = useRecordView(programs.items);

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
  function openEdit(p: TrainingProgram) {
    setEditing(p);
    setDraft(toDraft(p));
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
      setField("imageData", await loadImage(file, 10 * MB, 1000));
    } catch (err) {
      setErrors((cur) => ({ ...cur, imageData: err instanceof Error ? err.message : "Could not use that image." }));
    }
  }

  function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const problems = validate(draft);
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;

    const values: Omit<TrainingProgram, "id"> = {
      title: draft.title.trim(),
      description: draft.description.trim(),
      image: draft.imageData || draft.imageUrl.trim(),
      instructor: draft.instructor.trim(),
      duration: draft.duration.trim(),
      startDate: draft.startDate,
      endDate: draft.endDate,
      level: draft.level,
      status: draft.status,
      seats: draft.seats.trim() === "" ? null : Number(draft.seats),
      price: draft.price.trim() === "" ? 0 : Number(draft.price),
      topics: draft.topics
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .join(", "),
    };
    if (editing) {
      programs.patch(editing.id, values); // updates in place, no duplicate record
      toast.success("Workshop updated.");
    } else {
      programs.create("TRN-", values);
      toast.success("Workshop saved.");
    }
    close();
  }

  const viewItems = (p: TrainingProgram) => [
    { label: "Title", value: p.title },
    { label: "Description", value: p.description },
    { label: "Host / Expert", value: p.instructor },
    { label: "Duration", value: p.duration },
    { label: "Start Date", value: p.startDate ? formatDate(p.startDate) : "" },
    { label: "End Date", value: p.endDate ? formatDate(p.endDate) : "" },
    { label: "Level", value: p.level },
    { label: "Status", value: p.status },
    { label: "Seats", value: p.seats === null ? "" : String(p.seats) },
    { label: "Price", value: p.price > 0 ? inr(p.price) : "Free" },
    { label: "Topics", value: p.topics },
    {
      label: "Image",
      // eslint-disable-next-line @next/next/no-img-element
      value: p.image ? <img src={p.image} alt="" className="bg-muted h-24 w-44 rounded border object-cover" /> : "",
    },
  ];

  return (
    <div className="space-y-6">
      <BannerPanel />

      <div className="space-y-4">
        <PageHead
          title="TC-02 – Demos & Workshops"
          description="Demos and workshops shown on the public page. Availability is controlled by the Status field."
          actions={
            <Button onClick={openAdd}>
              <PlusIcon /> Add Workshop
            </Button>
          }
        />
        <Card className="overflow-hidden">
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Workshop Title</TableHead>
                  <TableHead>Workshop Image</TableHead>
                  <TableHead>Host / Expert</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>End Date</TableHead>
                  <TableHead>Level</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Seats</TableHead>
                  <TableHead>Price</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {programs.items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-muted-foreground py-8 text-center text-sm">
                      No demos or workshops configured.
                    </TableCell>
                  </TableRow>
                ) : (
                  programs.items.map((p) => (
                    <TableRow key={p.id} className="cursor-pointer" onClick={(e) => onRowActivate(e, () => record.view(p))}>
                      <TableCell className="font-medium">{p.title}</TableCell>
                      <TableCell>
                        {p.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.image} alt={p.title} className="bg-muted h-10 w-16 rounded object-cover" />
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>{p.instructor || "-"}</TableCell>
                      <TableCell>{p.duration || "-"}</TableCell>
                      <TableCell>{p.startDate ? formatDate(p.startDate) : "-"}</TableCell>
                      <TableCell>{p.endDate ? formatDate(p.endDate) : "-"}</TableCell>
                      <TableCell>{p.level}</TableCell>
                      <TableCell>
                        <Pill value={p.status} />
                      </TableCell>
                      <TableCell>{p.seats === null ? "-" : p.seats}</TableCell>
                      <TableCell>{p.price > 0 ? inr(p.price) : "Free"}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </div>

      <FormDialog
        open={open}
        onOpenChange={(o) => {
          if (!o) close();
        }}
        title={editing ? "Edit Workshop" : "Add Workshop"}
        description="Title and Description are required. All other fields are optional."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" form={FORM_ID}>
              {editing ? "Save Changes" : "Save Workshop"}
            </Button>
          </>
        }
      >
        <form id={FORM_ID} noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" required error={errors.title} className="sm:col-span-2">
            <Input value={draft.title} aria-label="Title" aria-invalid={Boolean(errors.title)} onChange={(e) => setField("title", e.target.value)} />
          </Field>
          <Field label="Description" required error={errors.description} className="sm:col-span-2">
            <Textarea rows={4} value={draft.description} aria-label="Description" aria-invalid={Boolean(errors.description)} onChange={(e) => setField("description", e.target.value)} />
          </Field>

          <Field label="Workshop Image" error={errors.imageData} hint="Upload a PNG, JPG or WebP (up to 10 MB) or enter an image URL. An uploaded file takes precedence." className="sm:col-span-2">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <label className="border-input hover:bg-accent inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-medium">
                  <UploadIcon className="size-4" /> {draft.imageData ? "Replace image" : "Upload image"}
                  <input type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" className="sr-only" aria-label="Workshop Image file" onChange={pickImage} />
                </label>
                {draft.imageData ? (
                  <Button type="button" variant="ghost" size="sm" onClick={() => setField("imageData", "")}>
                    Remove uploaded image
                  </Button>
                ) : null}
              </div>
              <Input
                type="url"
                placeholder="https://example.com/image.jpg"
                value={draft.imageUrl}
                aria-label="Workshop Image URL"
                aria-invalid={Boolean(errors.imageUrl)}
                onChange={(e) => setField("imageUrl", e.target.value)}
              />
              {errors.imageUrl ? (
                <p role="alert" className="text-destructive text-xs">
                  {errors.imageUrl}
                </p>
              ) : null}
              {draft.imageData || draft.imageUrl.trim() ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={draft.imageData || draft.imageUrl.trim()} alt="Workshop preview" className="bg-muted h-24 w-40 rounded border object-cover" />
              ) : null}
            </div>
          </Field>

          <Field label="Host / Expert">
            <Input value={draft.instructor} aria-label="Host / Expert" onChange={(e) => setField("instructor", e.target.value)} />
          </Field>
          <Field label="Duration" hint="e.g. 2 Days / 16 Hours">
            <Input value={draft.duration} aria-label="Duration" onChange={(e) => setField("duration", e.target.value)} />
          </Field>
          <Field label="Start Date">
            <Input type="date" value={draft.startDate} aria-label="Start Date" onChange={(e) => setField("startDate", e.target.value)} />
          </Field>
          <Field label="End Date" error={errors.endDate}>
            <Input type="date" value={draft.endDate} aria-label="End Date" aria-invalid={Boolean(errors.endDate)} onChange={(e) => setField("endDate", e.target.value)} />
          </Field>
          <Field label="Level">
            <SelectBox aria-label="Level" value={draft.level} onChange={(v) => setField("level", v as TrainingLevel)} options={LEVELS} />
          </Field>
          <Field label="Status">
            <SelectBox aria-label="Status" value={draft.status} onChange={(v) => setField("status", v as TrainingStatus)} options={STATUSES} />
          </Field>
          <Field label="Seats" error={errors.seats} hint="Maximum number of seats.">
            <Input type="number" min={0} step={1} value={draft.seats} aria-label="Seats" aria-invalid={Boolean(errors.seats)} onChange={(e) => setField("seats", e.target.value)} />
          </Field>
          <Field label="Price (₹)" error={errors.price} hint="Blank or zero means a free workshop.">
            <Input type="number" min={0} step="any" value={draft.price} aria-label="Price" aria-invalid={Boolean(errors.price)} onChange={(e) => setField("price", e.target.value)} />
          </Field>
          <Field label="Topics" hint="Comma-separated, e.g. Baking, Grilling, Cleaning & care" className="sm:col-span-2">
            <Input value={draft.topics} aria-label="Topics" onChange={(e) => setField("topics", e.target.value)} />
          </Field>
        </form>
      </FormDialog>

      <RecordViewDialog
        open={record.record !== null}
        onClose={record.close}
        title="Workshop details"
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
