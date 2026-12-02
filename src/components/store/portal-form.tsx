"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { CheckCircle2, Upload, X } from "lucide-react";

import { RecordForm, type FieldDef } from "@/components/admin/record-form";
import type { StoredFile } from "@/types/commerce";

// Files are kept in this browser's storage, so the demo limits their size.
const MAX_BYTES = 400 * 1024;
const MAX_FILES = 3;

function readStoredFile(file: File): Promise<StoredFile> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: file.name, data: String(reader.result ?? "") });
    reader.onerror = () => reject(new Error(`${file.name} could not be read.`));
    reader.readAsDataURL(file);
  });
}

/**
 * Customer enquiry form. Attached files are kept with the enquiry in this
 * browser's storage (frontend demo), so each file is limited in size.
 */
export function PortalForm({
  formId,
  fields,
  initial,
  submitLabel,
  attachments = false,
  onSubmit,
  successTitle,
  successText,
  icon,
}: {
  formId: string;
  fields: FieldDef[];
  initial: Record<string, unknown>;
  submitLabel: string;
  attachments?: boolean;
  onSubmit: (values: Record<string, unknown>, files: string[], stored: StoredFile[]) => string;
  successTitle: string;
  successText: string;
  icon?: ReactNode;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState("");
  const [reference, setReference] = useState("");
  const [round, setRound] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  function pick(list: FileList | null) {
    setFileError("");
    if (!list) return;
    const next = [...files];
    for (const f of Array.from(list)) {
      if (f.size > MAX_BYTES) setFileError(`${f.name} is larger than ${MAX_BYTES / 1024} KB.`);
      else if (next.length >= MAX_FILES) setFileError(`You can attach up to ${MAX_FILES} files.`);
      else next.push(f);
    }
    setFiles(next);
    if (inputRef.current) inputRef.current.value = "";
  }

  if (reference) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
        <CheckCircle2 className="text-primary mx-auto size-14" />
        <h2 className="mt-3 text-xl font-bold">{successTitle}</h2>
        <p className="mt-1 text-sm text-slate-600">{successText}</p>
        <p className="mt-3 text-sm">Reference: <b>{reference}</b></p>
        <div className="mt-5 flex justify-center gap-3">
          <button onClick={() => { setReference(""); setFiles([]); setRound((r) => r + 1); }} className="rounded-md border border-slate-300 px-5 py-2 text-sm font-semibold">Submit another</button>
          <Link href="/store" className="bg-primary rounded-md px-5 py-2 text-sm font-bold text-white">Back to store</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
      {icon ? <div className="mb-3 flex justify-center">{icon}</div> : null}
      <RecordForm
        key={round}
        formId={formId}
        fields={fields}
        initial={initial}
        editing={false}
        onSubmit={async (values) => {
          try {
            const stored = await Promise.all(files.map(readStoredFile));
            setReference(onSubmit(values, files.map((f) => f.name), stored));
          } catch (err) {
            setFileError(err instanceof Error ? err.message : "The attachments could not be read.");
          }
        }}
      />
      {attachments ? (
        <div className="mt-4">
          <p className="text-sm font-medium">Attachments <span className="font-normal text-slate-500">(optional, up to {MAX_FILES} files, max {MAX_BYTES / 1024} KB each)</span></p>
          <label htmlFor={`${formId}-files`} className="mt-1 flex cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed border-slate-300 py-6 text-sm text-slate-600 hover:bg-slate-50">
            <Upload className="size-5" /> Click to choose files
            <span className="text-xs text-slate-400">PDF, DOC, PPT or images. Kept with your request in this browser (demo).</span>
          </label>
          <input id={`${formId}-files`} ref={inputRef} type="file" multiple accept=".pdf,.doc,.docx,.ppt,.pptx,image/*" className="sr-only" onChange={(e) => pick(e.target.files)} />
          {fileError ? <p role="alert" className="mt-1 text-xs text-rose-600">{fileError}</p> : null}
          <ul className="mt-2 space-y-1 text-sm">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center justify-between rounded bg-slate-50 px-3 py-1.5">{f.name}<button aria-label={`Remove ${f.name}`} onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))}><X className="size-4" /></button></li>
            ))}
          </ul>
        </div>
      ) : null}
      <button type="submit" form={formId} className="bg-primary hover:bg-primary-hover mt-6 w-full rounded-md py-3 text-sm font-bold text-white">{submitLabel}</button>
    </div>
  );
}
