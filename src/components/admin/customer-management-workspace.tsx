"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { SearchIcon } from "lucide-react";
import { SearchClearButton } from "@/components/tables/search-clear-button";

import { DetailGrid, Field, PageHead, Pill } from "@/components/admin/kit";
import { EmptyState } from "@/components/shared/empty-state";
import { FormDialog } from "@/components/shared/form-dialog";
import { onRowActivate } from "@/components/shared/record-view-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import type { Customer } from "@/types/commerce";
import { EMPTY_VALUE_PLACEHOLDER, formatDateTime } from "@/utils/format";

interface CustomerSearch {
  name: string;
  email: string;
  mobile: string;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "?";

const EMPTY_SEARCH: CustomerSearch = { name: "", email: "", mobile: "" };

type DetailItem = { label: string; value: ReactNode };

const detailItem = (label: string, value: string | null | undefined): DetailItem | null => {
  const text = (value ?? "").trim();
  return text ? { label, value: text } : null;
};

const dateItem = (label: string, value: string | null | undefined): DetailItem | null => {
  if (!value) return null;
  const formatted = formatDateTime(value);
  return formatted === EMPTY_VALUE_PLACEHOLDER ? null : { label, value: formatted };
};

const availableItems = (items: (DetailItem | null)[]): DetailItem[] =>
  items.filter((item): item is DetailItem => item !== null);

const addressItems = (address: Customer["addresses"][number]): DetailItem[] =>
  availableItems([
    detailItem("Address ID", address.id),
    detailItem("Address Name", address.label),
    detailItem("Full Name", address.fullName),
    detailItem("Mobile Number", address.phone),
    detailItem("Address Line 1", address.line1),
    detailItem("Address Line 2", address.line2),
    detailItem("City", address.city),
    detailItem("State", address.state),
    detailItem("PIN Code", address.pincode),
  ]);

/** Frontend-only search across the three documented criteria. */
export function filterCustomers(
  customers: readonly Customer[],
  search: CustomerSearch,
): Customer[] {
  const name = search.name.trim().toLowerCase();
  const email = search.email.trim().toLowerCase();
  const mobile = search.mobile.trim().toLowerCase();

  return customers.filter(
    (customer) =>
      (name === "" || customer.name.toLowerCase().includes(name)) &&
      (email === "" || customer.email.toLowerCase().includes(email)) &&
      (mobile === "" || customer.phone.toLowerCase().includes(mobile)),
  );
}

/**
 * Module 1.2 - Customer Management (frontend only).
 *
 * Records are read from the existing browser-side customer collection used by
 * this console. No customer API is called, and no create/edit/delete/status
 * controls are rendered: accounts come from the Customer Portal.
 */
export function CustomerManagementWorkspace() {
  const { items } = useCollection<Customer>(COLLECTIONS.customers);
  const [draft, setDraft] = useState<CustomerSearch>(EMPTY_SEARCH);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const viewing = useMemo(() => items.find((customer) => customer.id === viewingId) ?? null, [items, viewingId]);

  const rows = useMemo(() => filterCustomers(items, draft), [items, draft]);
  const hasSearch = Object.values(draft).some((value) => value.trim() !== "");
  const personalItems = viewing
    ? availableItems([
        detailItem("Customer ID", viewing.id),
        detailItem("Customer Name", viewing.name),
        detailItem("Email Address", viewing.email),
        detailItem("Registered PIN Code", viewing.pincode),
        detailItem("Mobile Number", viewing.phone),
        { label: "Account Status", value: <Pill value={viewing.status} /> },
        detailItem("Email Verification", viewing.emailVerified ? "Verified" : "Not verified"),
        dateItem("Registered On", viewing.createdAt),
      ])
    : [];
  const addresses = viewing?.addresses.map((address) => ({ address, items: addressItems(address) })) ?? [];
  const hasAddresses = addresses.some(({ items: details, address }) => details.length > 0 || address.isDefault);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
  }

  function updateSearch(field: keyof CustomerSearch, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function clearSearch() {
    setDraft(EMPTY_SEARCH);
  }

  return (
    <div className="space-y-6">
      <PageHead
        title="Customer Management"
        description="View and search customers registered through the Customer Portal. This frontend view uses the application's local customer data; no database search is performed."
      />

      <Card className="p-4">
        <form
          noValidate
          onSubmit={handleSearch}
          className="max-w-5xl"
        >
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Customer Name">
                <Input
                  type="text"
                  autoComplete="off"
                  aria-label="Customer Name"
                  placeholder="Search by registered name"
                  value={draft.name}
                  onChange={(event) => updateSearch("name", event.target.value)}
                />
              </Field>
              <Field label="Email Address">
                <Input
                  type="text"
                  autoComplete="off"
                  aria-label="Email Address"
                  placeholder="Search by email address"
                  value={draft.email}
                  onChange={(event) => updateSearch("email", event.target.value)}
                />
              </Field>
              <Field label="Mobile Number">
                <Input
                  type="text"
                  autoComplete="off"
                  aria-label="Mobile Number"
                  placeholder="Search by mobile number"
                  value={draft.mobile}
                  onChange={(event) => updateSearch("mobile", event.target.value)}
                  className="w-full"
                />
              </Field>
            </div>
            <div className="flex h-10 items-center justify-end gap-1">
              <Button type="submit" className="h-10 px-3 sm:w-28">
                <SearchIcon /> Search
              </Button>
              <SearchClearButton
                values={Object.values(draft)}
                onClear={clearSearch}
                sharedClassName="size-9"
              />
            </div>
          </div>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Customer Name</TableHead>
                <TableHead>Email Address</TableHead>
                <TableHead>Mobile Number</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="p-0">
                    <EmptyState
                      variant={hasSearch ? "no-results" : "empty"}
                      title={hasSearch ? "No matching customers" : "No registered customers"}
                      description={
                        hasSearch
                          ? "No registered customers match the entered search details."
                          : "Customers registered through the Customer Portal will appear here."
                      }
                      action={
                        hasSearch ? (
                          <Button variant="outline" size="sm" onClick={clearSearch}>
                            Clear search
                          </Button>
                        ) : undefined
                      }
                    />
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((customer) => (
                  <TableRow key={customer.id} className="cursor-pointer" onClick={(e) => onRowActivate(e, () => setViewingId(customer.id))}>
                    <TableCell className="font-medium">{customer.name}</TableCell>
                    <TableCell className="text-muted-foreground">{customer.email}</TableCell>
                    <TableCell className="tabular-nums">{customer.phone}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <FormDialog
        open={viewing !== null}
        onOpenChange={(open) => {
          if (!open) setViewingId(null);
        }}
        title="Customer Information"
        description={viewing ? `Registered customer record ${viewing.id}` : undefined}
        size="md"
        footer={
          <Button variant="outline" onClick={() => setViewingId(null)}>
            Back to Customer List
          </Button>
        }
      >
        {viewing ? (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="bg-primary/10 text-primary flex size-12 shrink-0 items-center justify-center rounded-full text-base font-semibold"
              >
                {initials(viewing.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-base font-semibold">{viewing.name}</p>
                <p className="text-muted-foreground truncate text-sm">{viewing.email}</p>
              </div>
            </div>

            {personalItems.length > 0 ? (
              <section className="space-y-2">
                <h3 className="text-sm font-semibold">Personal Information</h3>
                <div className="bg-muted/50 rounded-xl border p-4">
                  <DetailGrid items={personalItems} />
                </div>
              </section>
            ) : null}

            {hasAddresses ? (
              <section className="space-y-2">
                <h3 className="text-sm font-semibold">Address Details</h3>
                <div className="space-y-3">
                  {addresses.map(({ address, items: details }) =>
                    details.length === 0 && !address.isDefault ? null : (
                      <div key={address.id} className="bg-muted/50 space-y-3 rounded-xl border p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium">{address.label || "Address"}</p>
                          {address.isDefault ? <Badge variant="success">Default</Badge> : null}
                        </div>
                        {details.length > 0 ? <DetailGrid items={details} /> : null}
                      </div>
                    ),
                  )}
                </div>
              </section>
            ) : null}
          </div>
        ) : null}
      </FormDialog>
    </div>
  );
}
