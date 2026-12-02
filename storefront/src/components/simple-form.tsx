"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import type { ActionResult } from "@/lib/errors";

export interface FormField {
  readonly name: string;
  readonly label: string;
  readonly type?: "text" | "email" | "password" | "tel" | "checkbox";
  readonly autoComplete?: string;
  readonly required?: boolean;
  readonly defaultValue?: string | boolean;
}

interface Props {
  readonly fields: readonly FormField[];
  readonly submitLabel: string;
  readonly action: (values: Record<string, unknown>) => Promise<ActionResult>;
  /** Hidden values merged into the payload (e.g. a token from the URL). */
  readonly extra?: Record<string, unknown>;
  readonly successMessage?: string;
  readonly redirectTo?: string;
  readonly resetOnSuccess?: boolean;
}

const inputClass =
  "w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-green-700 focus:outline-none focus:ring-1 focus:ring-green-700";

export function SimpleForm({
  fields,
  submitLabel,
  action,
  extra,
  successMessage,
  redirectTo,
  resetOnSuccess,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function onSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const values: Record<string, unknown> = { ...extra };
    for (const field of fields) {
      values[field.name] =
        field.type === "checkbox" ? data.get(field.name) === "on" : String(data.get(field.name) ?? "");
    }

    setError(null);
    setSuccess(null);
    setFieldErrors({});

    startTransition(async () => {
      const result = await action(values);
      if (!result.ok) {
        setError(result.message);
        setFieldErrors(Object.fromEntries((result.fieldErrors ?? []).map((e) => [e.field, e.message])));
        return;
      }
      if (successMessage) setSuccess(successMessage);
      if (resetOnSuccess) form.reset();
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {fields.map((field) =>
        field.type === "checkbox" ? (
          <label key={field.name} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name={field.name}
              defaultChecked={field.defaultValue === true}
            />
            {field.label}
          </label>
        ) : (
          <div key={field.name}>
            <label htmlFor={field.name} className="mb-1 block text-sm font-medium">
              {field.label}
            </label>
            <input
              id={field.name}
              name={field.name}
              type={field.type ?? "text"}
              autoComplete={field.autoComplete}
              required={field.required}
              defaultValue={typeof field.defaultValue === "string" ? field.defaultValue : undefined}
              aria-invalid={fieldErrors[field.name] ? true : undefined}
              className={inputClass}
            />
            {fieldErrors[field.name] ? (
              <p className="mt-1 text-xs text-red-600">{fieldErrors[field.name]}</p>
            ) : null}
          </div>
        ),
      )}

      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}
      {success ? (
        <p role="status" className="text-sm text-green-700">
          {success}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-60"
      >
        {pending ? "Please wait…" : submitLabel}
      </button>
    </form>
  );
}
