"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch, type Control } from "react-hook-form";
import { z } from "zod";

import { Field, SelectBox, type Option } from "@/components/admin/kit";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { getDemoImages } from "@/lib/product-images";
import { isValidGstin } from "@/lib/frontend-services/validation";

export type FieldType =
  | "heading"
  | "text"
  | "email"
  | "tel"
  | "number"
  | "textarea"
  | "select"
  | "multiselect"
  | "date"
  | "switch"
  | "url";

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: (Option | string)[];
  allowEmpty?: boolean;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  hint?: string;
  /** Use `type: "heading"` for a full-width section label (not saved). */
  /** Keeps only digits in the input and validates the result. */
  digitsOnly?: boolean;
  exactLength?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  patternMessage?: string;
  /** Uppercases typed text (e.g. GSTIN, IFSC). */
  uppercase?: boolean;
  /** Uses the shared 15-character Indian GSTIN validation. */
  gstin?: boolean;
  /** Spans both columns of the form grid. */
  wide?: boolean;
  /** Keeps the value visible but prevents manual edits (e.g. selected product). */
  readOnly?: boolean;
  /** Shown only when editing (e.g. read-only generated values). */
  disabledOnEdit?: boolean;
  /** For fields stored as arrays/objects: convert the stored value to editable text and back. */
  serialize?: (value: unknown) => string;
  parse?: (text: string) => unknown;
  /** Textarea of URLs (one per line): shows a live thumbnail for each valid URL. */
  preview?: "images";
}

type FormValues = Record<string, string | boolean | string[]>;

const PHONE = /^[0-9+\-\s()]{7,18}$/;

function withStringRules(rule: z.ZodTypeAny, f: FieldDef): z.ZodTypeAny {
  let out = rule;
  if (f.digitsOnly) {
    out = out.refine(
      (v) => typeof v !== "string" || v === "" || /^\d+$/.test(v),
      "Enter numbers only",
    );
    if (f.exactLength !== undefined) {
      out = out.refine(
        (v) => typeof v !== "string" || v === "" || v.length === f.exactLength,
        `Enter exactly ${f.exactLength} digits`,
      );
    }
    if (f.minLength !== undefined) {
      out = out.refine(
        (v) => typeof v !== "string" || v === "" || v.length >= f.minLength!,
        `Enter at least ${f.minLength} digits`,
      );
    }
    if (f.maxLength !== undefined) {
      out = out.refine(
        (v) => typeof v !== "string" || v === "" || v.length <= f.maxLength!,
        `Enter at most ${f.maxLength} digits`,
      );
    }
  }
  if (f.pattern) {
    out = out.refine(
      (v) => typeof v !== "string" || v === "" || f.pattern!.test(v),
      f.patternMessage ?? "Invalid format",
    );
  }
  if (f.gstin) {
    out = out.refine(
      (v) => typeof v !== "string" || v === "" || isValidGstin(v),
      "Enter a valid 15-character GST number (e.g. 33AAFCG1234L1Z5).",
    );
  }
  if (f.uppercase || f.gstin) {
    out = out.transform((v) => (typeof v === "string" ? v.toUpperCase() : v));
  }
  return out;
}

function buildSchema(fields: FieldDef[]) {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const f of fields) {
    if (f.type === "heading") continue;
    const req = f.required ? `${f.label} is required` : undefined;
    switch (f.type) {
      case "switch":
        shape[f.name] = z.boolean();
        break;
      case "multiselect":
        shape[f.name] = z.array(z.string());
        break;
      case "email":
        shape[f.name] = withStringRules(
          f.required
            ? z
                .string()
                .trim()
                .min(1, req)
                .pipe(z.email("Enter a valid email address"))
            : z
                .string()
                .trim()
                .refine(
                  (v) => v === "" || z.email().safeParse(v).success,
                  "Enter a valid email address",
                ),
          f,
        );
        break;
      case "tel":
        shape[f.name] = withStringRules(
          z
            .string()
            .trim()
            .refine((v) => (f.required ? v !== "" : true), req ?? "")
            .refine(
              (v) => v === "" || PHONE.test(v),
              "Enter a valid phone number",
            ),
          f,
        );
        break;
      case "url":
        shape[f.name] = z
          .string()
          .trim()
          .refine(
            (v) => v === "" || /^(https?:\/\/|\/)/.test(v),
            "Enter a URL starting with http(s):// or /",
          )
          .refine((v) => (f.required ? v !== "" : true), req ?? "");
        break;
      case "number":
        shape[f.name] = z
          .string()
          .trim()
          .refine((v) => (f.required ? v !== "" : true), req ?? "")
          .refine(
            (v) => v === "" || Number.isFinite(Number(v)),
            "Enter a valid number",
          )
          .refine(
            (v) => v === "" || f.min === undefined || Number(v) >= f.min,
            `Must be at least ${f.min}`,
          )
          .refine(
            (v) => v === "" || f.max === undefined || Number(v) <= f.max,
            `Must be at most ${f.max}`,
          );
        break;
      case "date":
        shape[f.name] = z
          .string()
          .trim()
          .refine((v) => (f.required ? v !== "" : true), req ?? "")
          .refine(
            (v) => v === "" || !Number.isNaN(new Date(v).getTime()),
            "Enter a valid date",
          );
        break;
      default:
        shape[f.name] = withStringRules(
          f.required ? z.string().trim().min(1, req) : z.string().trim(),
          f,
        );
    }
  }
  return z.object(shape);
}

function toFormValues(
  fields: FieldDef[],
  source: Record<string, unknown>,
): FormValues {
  const out: FormValues = {};
  for (const f of fields) {
    if (f.type === "heading") continue;
    const v = source[f.name];
    out[f.name] =
      f.type === "multiselect"
        ? Array.isArray(v)
          ? (v as string[])
          : []
        : f.type === "switch"
          ? Boolean(v)
          : f.serialize
            ? f.serialize(v)
            : v === undefined || v === null
              ? ""
              : String(v);
    if ((f.uppercase || f.gstin) && typeof out[f.name] === "string") {
      out[f.name] = (out[f.name] as string).toUpperCase();
    }
  }
  return out;
}

function fromFormValues(
  fields: FieldDef[],
  values: FormValues,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    if (f.type === "heading") continue;
    const v = values[f.name];
    if (f.type === "multiselect") out[f.name] = Array.isArray(v) ? v : [];
    else if (f.type === "number") out[f.name] = v === "" ? 0 : Number(v);
    else if (f.type === "switch") out[f.name] = Boolean(v);
    else if (f.parse) out[f.name] = f.parse(typeof v === "string" ? v : "");
    else if (typeof v === "string")
      out[f.name] = (f.uppercase || f.gstin ? v.toUpperCase() : v).trim();
    else out[f.name] = v;
  }
  return out;
}

function PreviewTile({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="bg-muted relative aspect-square overflow-hidden rounded-md border">
      {failed ? (
        <p className="text-destructive grid h-full place-items-center p-1 text-center text-[10px] leading-tight">
          Could not load this image
        </p>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt="Preview"
          className="size-full bg-white object-contain"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

/** Live thumbnails for the URLs typed so far; keyed by URL so edits reset the failed state. */
function ImagePreview({
  control,
  name,
  demoImages = [],
}: {
  control: Control<FormValues>;
  name: string;
  demoImages?: string[];
}) {
  const raw = useWatch({ control, name });
  const urls = (typeof raw === "string" ? raw : "")
    .split("\n")
    .map((u) => u.trim())
    .filter((u) => /^(https?:\/\/|\/)/.test(u))
    .slice(0, 4);
  if (urls.length === 0 && demoImages.length === 0) return null;
  return (
    <>
      {demoImages.length > 0 ? (
        <div className="mt-2">
          <p className="text-muted-foreground mb-1 text-xs">
            Demo image shown in the app (temporary, overrides the URL below)
          </p>
          <div
            className="grid grid-cols-4 gap-2"
            aria-label="Demo image previews"
          >
            {demoImages.map((u, i) => (
              <PreviewTile key={`demo-${i}-${u}`} url={u} />
            ))}
          </div>
        </div>
      ) : null}
      {urls.length > 0 ? (
        <div
          className="mt-2 grid grid-cols-4 gap-2"
          aria-label="Image previews"
        >
          {urls.map((u, i) => (
            <PreviewTile key={`${i}-${u}`} url={u} />
          ))}
        </div>
      ) : null}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Generic record form                                                       */
/* -------------------------------------------------------------------------- */

export function RecordForm({
  formId,
  fields,
  initial,
  editing,
  onSubmit,
}: {
  formId: string;
  fields: FieldDef[];
  initial: Record<string, unknown>;
  editing: boolean;
  onSubmit: (values: Record<string, unknown>) => void;
}) {
  const schema = useMemo(() => buildSchema(fields), [fields]);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema) as never,
    defaultValues: toFormValues(fields, initial),
  });

  /** RHF binding that uppercases text before it reaches form state. */
  function textBinding(name: string, uppercase: boolean) {
    const binding = register(name);
    if (!uppercase) return binding;
    return {
      ...binding,
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        event.target.value = event.target.value.toUpperCase();
        return binding.onChange(event);
      },
    };
  }

  return (
    <form
      id={formId}
      noValidate
      onSubmit={handleSubmit((v) => onSubmit(fromFormValues(fields, v)))}
      className="grid gap-4 sm:grid-cols-2"
    >
      {fields.map((f) => {
        const error = errors[f.name]?.message as string | undefined;
        const disabled = editing && f.disabledOnEdit;
        const span =
          f.wide || f.type === "textarea" ? "sm:col-span-2" : undefined;
        const id = `${formId}-${f.name}`;
        if (f.type === "heading") {
          return (
            <div
              key={f.name}
              className="border-border sm:col-span-2 border-t pt-4 first:border-t-0 first:pt-0"
            >
              <p className="text-sm font-semibold">{f.label}</p>
              {f.hint ? (
                <p className="text-muted-foreground text-xs">{f.hint}</p>
              ) : null}
            </div>
          );
        }
        if (f.type === "switch") {
          return (
            <div
              key={f.name}
              className={`flex items-center justify-between rounded-lg border p-3 ${span ?? ""}`}
            >
              <div>
                <p className="text-sm font-medium">{f.label}</p>
                {f.hint ? (
                  <p className="text-muted-foreground text-xs">{f.hint}</p>
                ) : null}
              </div>
              <Controller
                control={control}
                name={f.name}
                render={({ field }) => (
                  <Switch
                    checked={Boolean(field.value)}
                    onCheckedChange={field.onChange}
                    aria-label={f.label}
                  />
                )}
              />
            </div>
          );
        }
        if (f.type === "multiselect") {
          return (
            <Field
              key={f.name}
              label={f.label}
              hint={f.hint}
              className="sm:col-span-2"
            >
              <Controller
                control={control}
                name={f.name}
                render={({ field }) => {
                  const chosen = Array.isArray(field.value) ? field.value : [];
                  return (
                    <div className="border-border max-h-44 space-y-1 overflow-y-auto rounded-lg border p-2">
                      {(f.options ?? []).map((o) => {
                        const opt =
                          typeof o === "string" ? { value: o, label: o } : o;
                        return (
                          <label
                            key={opt.value}
                            className="hover:bg-accent flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm"
                          >
                            <Checkbox
                              checked={chosen.includes(opt.value)}
                              onCheckedChange={(v) =>
                                field.onChange(
                                  v === true
                                    ? [...chosen, opt.value]
                                    : chosen.filter((x) => x !== opt.value),
                                )
                              }
                              aria-label={opt.label}
                            />
                            {opt.label}
                          </label>
                        );
                      })}
                    </div>
                  );
                }}
              />
            </Field>
          );
        }
        return (
          <Field
            key={f.name}
            label={f.label}
            required={f.required}
            error={error}
            hint={f.hint}
            className={span}
          >
            {f.type === "textarea" ? (
              <>
                <Textarea
                  id={id}
                  rows={3}
                  placeholder={f.placeholder}
                  readOnly={f.readOnly}
                  className={f.readOnly ? "bg-muted" : undefined}
                  aria-invalid={Boolean(error)}
                  {...register(f.name)}
                />
                {f.preview === "images" ? (
                  <ImagePreview
                    control={control}
                    name={f.name}
                    demoImages={
                      typeof initial.id === "string"
                        ? getDemoImages(initial.id)
                        : []
                    }
                  />
                ) : null}
              </>
            ) : f.type === "select" ? (
              <Controller
                control={control}
                name={f.name}
                render={({ field }) => (
                  <SelectBox
                    aria-label={f.label}
                    value={String(field.value ?? "")}
                    onChange={field.onChange}
                    options={f.options ?? []}
                    allowEmpty={f.allowEmpty}
                    placeholder={f.placeholder ?? "Select..."}
                    invalid={Boolean(error)}
                    disabled={disabled}
                  />
                )}
              />
            ) : f.digitsOnly ? (
              <Controller
                control={control}
                name={f.name}
                render={({ field }) => (
                  <Input
                    id={id}
                    name={field.name}
                    ref={field.ref}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={f.maxLength ?? f.exactLength}
                    placeholder={f.placeholder}
                    disabled={disabled}
                    readOnly={f.readOnly}
                    className={f.readOnly ? "bg-muted" : undefined}
                    aria-invalid={Boolean(error)}
                    value={typeof field.value === "string" ? field.value : ""}
                    onChange={(event) =>
                      field.onChange(event.target.value.replace(/\D/g, ""))
                    }
                    onBlur={field.onBlur}
                  />
                )}
              />
            ) : (
              <Input
                id={id}
                type={
                  f.type === "number"
                    ? "number"
                    : f.type === "tel"
                      ? "tel"
                      : f.type
                }
                step={f.type === "number" ? (f.step ?? "any") : undefined}
                min={f.type === "number" ? f.min : undefined}
                maxLength={f.maxLength ?? (f.gstin ? 15 : undefined)}
                placeholder={f.placeholder}
                disabled={disabled}
                readOnly={f.readOnly}
                className={f.readOnly ? "bg-muted" : undefined}
                aria-invalid={Boolean(error)}
                {...textBinding(f.name, Boolean(f.uppercase || f.gstin))}
              />
            )}
          </Field>
        );
      })}
    </form>
  );
}
