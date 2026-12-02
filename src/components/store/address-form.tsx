"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { type ChangeEvent } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { COUNTRIES } from "@/lib/countries";
import {
  isValidMobileNumber,
  sanitizeMobileNumber,
} from "@/lib/frontend-services/validation";
import type { Address } from "@/types/commerce";

export const addressSchema = z.object({
  label: z.string().trim().min(1, "Give this address a name (e.g. Home)"),
  addressType: z.enum(["Home", "Office", "Other"]),
  fullName: z.string().trim().min(2, "Full name is required"),
  phone: z
    .string()
    .trim()
    .refine(isValidMobileNumber, "Enter a valid 10-digit phone number"),
  line1: z.string().trim().min(5, "Address is required"),
  line2: z.string().trim(),
  city: z.string().trim().min(2, "City is required"),
  state: z.string().trim().min(2, "State is required"),
  country: z.string().trim().min(2, "Country is required"),
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit PIN code"),
});
export type AddressValues = z.infer<typeof addressSchema>;

const input =
  "mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm aria-invalid:border-rose-500";
const ADDRESS_TYPES = ["Home", "Office", "Other"] as const;

export function AddressForm({
  initial,
  onSubmit,
  onCancel,
  submitLabel = "Save address",
}: {
  initial?: Partial<Address>;
  onSubmit: (values: AddressValues) => void;
  onCancel?: () => void;
  submitLabel?: string;
}) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<AddressValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      label: initial?.label ?? "",
      addressType: initial?.addressType ?? "Home",
      fullName: initial?.fullName ?? "",
      phone: initial?.phone ?? "",
      line1: initial?.line1 ?? "",
      line2: initial?.line2 ?? "",
      city: initial?.city ?? "",
      state: initial?.state ?? "",
      country: initial?.country ?? "India",
      pincode: initial?.pincode ?? "",
    },
  });

  const field = (
    name: keyof AddressValues,
    label: string,
    span = false,
    type = "text",
  ) => (
    <label
      className={`block text-sm font-medium ${span ? "sm:col-span-2" : ""}`}
    >
      {label}
      <input
        type={type}
        className={input}
        aria-invalid={Boolean(errors[name])}
        {...register(name)}
      />
      {errors[name] ? (
        <span
          role="alert"
          className="mt-0.5 block text-xs font-normal text-rose-600"
        >
          {errors[name]?.message}
        </span>
      ) : null}
    </label>
  );

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="grid gap-3 sm:grid-cols-2"
    >
      {field("label", "Address name")}
      <label className="block text-sm font-medium">
        Address Type
        <select
          className={input}
          aria-invalid={Boolean(errors.addressType)}
          {...register("addressType")}
        >
          {ADDRESS_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        {errors.addressType ? (
          <span
            role="alert"
            className="mt-0.5 block text-xs font-normal text-rose-600"
          >
            {errors.addressType.message}
          </span>
        ) : null}
      </label>
      {field("fullName", "Full name")}
      <label className="block text-sm font-medium">
        Phone
        <input
          type="tel"
          inputMode="numeric"
          maxLength={10}
          className={input}
          aria-invalid={Boolean(errors.phone)}
          {...register("phone", {
            onChange: (event: ChangeEvent<HTMLInputElement>) => {
              event.target.value = sanitizeMobileNumber(event.target.value);
            },
          })}
        />
        {errors.phone ? (
          <span
            role="alert"
            className="mt-0.5 block text-xs font-normal text-rose-600"
          >
            {errors.phone.message}
          </span>
        ) : null}
      </label>
      {field("pincode", "PIN code")}
      {field("line1", "Address line 1", true)}
      {field("line2", "Address line 2 (optional)", true)}
      {field("city", "City")}
      {field("state", "State")}
      <label className="block text-sm font-medium">
        Country
        <Controller
          control={control}
          name="country"
          render={({ field: countryField }) => (
            <Select
              value={countryField.value}
              onValueChange={countryField.onChange}
            >
              <SelectTrigger
                className="mt-1 w-full"
                aria-label="Country"
                aria-invalid={Boolean(errors.country)}
              >
                <SelectValue placeholder="Select country" />
              </SelectTrigger>
              <SelectContent>
                {COUNTRIES.map((country) => (
                  <SelectItem key={country} value={country}>
                    {country}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        {errors.country ? (
          <span
            role="alert"
            className="mt-0.5 block text-xs font-normal text-rose-600"
          >
            {errors.country.message}
          </span>
        ) : null}
      </label>
      <div className="flex gap-2 sm:col-span-2">
        <button
          type="submit"
          className="bg-primary hover:bg-primary-hover rounded-md px-5 py-2 text-sm font-bold text-white"
        >
          {submitLabel}
        </button>
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-slate-300 px-5 py-2 text-sm font-semibold"
          >
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}
