"use client";

import { useMemo, useState, type FormEvent } from "react";
import { PlusIcon, SearchIcon } from "lucide-react";
import { toast } from "sonner";

import { DEMO_ADMIN } from "@/components/admin/admin-auth";
import { ADMIN_NAV } from "@/components/admin/admin-nav";
import { Field, PageHead } from "@/components/admin/kit";
import { FormDialog } from "@/components/shared/form-dialog";
import { Badge } from "@/components/ui/badge";
import { RecordViewDialog, onRowActivate, useRecordView } from "@/components/shared/record-view-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { SearchClearButton } from "@/components/tables/search-clear-button";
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
import { cn } from "@/lib/utils";
import type { AdminUser } from "@/types/commerce";

/**
 * Menu options are read from the live Admin Panel sidebar so the checkbox list
 * always matches the available menus. No menu names are invented here.
 */
export const ADMIN_MENU_OPTIONS = ADMIN_NAV.flatMap((group) =>
  group.items.map((item) => ({ value: item.href, label: item.label })),
);

export type UserFormMode = "create" | "edit";

export interface UserFormDraft {
  userName: string;
  password: string;
  menuAccess: string[];
}

export type UserFormErrors = Partial<Record<keyof UserFormDraft, string>>;

/** Frontend-only validation for the documented Add/Edit Admin User fields. */
export function validateUserForm(
  draft: UserFormDraft,
  mode: UserFormMode,
  existingEmails: readonly string[] = [],
  passwordRequired: boolean = mode === "create",
): UserFormErrors {
  const errors: UserFormErrors = {};

  if (draft.userName.trim() === "") {
    errors.userName = "Email is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.userName.trim())) {
    errors.userName = "Enter a valid email address.";
  } else if (existingEmails.some((email) => email.toLowerCase() === draft.userName.trim().toLowerCase())) {
    errors.userName = "An Admin User with this email already exists.";
  }
  if (passwordRequired && draft.password === "") {
    errors.password = mode === "create" ? "Password is required when adding a user." : "Set a password so this user can sign in.";
  }
  if (draft.menuAccess.length === 0) {
    errors.menuAccess = "Select at least one menu.";
  }

  return errors;
}

interface ManagedUser {
  id: string;
  userName: string;
  menuAccess: string[];
  hasPassword: boolean;
  /** The built-in Super Admin always has every menu and cannot be restricted. */
  superAdmin: boolean;
}

const MENU_LABELS = new Map(ADMIN_MENU_OPTIONS.map((option) => [option.value, option.label]));
const menuLabel = (value: string) => MENU_LABELS.get(value) ?? value;

const EMPTY_DRAFT: UserFormDraft = { userName: "", password: "", menuAccess: [] };
const FORM_ID = "user-management-form";

/**
 * Module 1.1 - User Management (frontend only).
 *
 * Admin Users are saved in browser storage. Menu Access chosen here is enforced
 * by the admin shell: a signed-in user only sees and can open the assigned menus.
 */
export function UserManagementWorkspace() {
  const { items, create, patch } = useCollection<AdminUser>(COLLECTIONS.adminUsers);
  const [editing, setEditing] = useState<ManagedUser | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<UserFormDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<UserFormErrors>({});
  const [search, setSearch] = useState("");

  const rows = useMemo<ManagedUser[]>(
    () =>
      items.map((user) => {
        const superAdmin = user.email.toLowerCase() === DEMO_ADMIN.email;
        return {
          id: user.id,
          userName: user.email,
          menuAccess: superAdmin ? ADMIN_MENU_OPTIONS.map((o) => o.value) : (user.menuAccess ?? []),
          hasPassword: superAdmin || Boolean(user.password),
          superAdmin,
        };
      }),
    [items],
  );

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (row) =>
        row.userName.toLowerCase().includes(q) ||
        row.menuAccess.some((value) => menuLabel(value).toLowerCase().includes(q)),
    );
  }, [rows, search]);

  const mode: UserFormMode = editing ? "edit" : "create";

  const record = useRecordView(rows);

  function closeForm() {
    setCreating(false);
    setEditing(null);
    setDraft(EMPTY_DRAFT);
    setErrors({});
    record.resume();
  }

  function openCreate() {
    setEditing(null);
    setDraft(EMPTY_DRAFT);
    setErrors({});
    setCreating(true);
  }

  function openEdit(row: ManagedUser) {
    setCreating(false);
    setEditing(row);
    setDraft({
      userName: row.userName,
      // A password is never displayed or stored; it is optional while editing.
      password: "",
      menuAccess: row.menuAccess.filter((value) => MENU_LABELS.has(value)),
    });
    setErrors({});
  }

  function setField<K extends keyof UserFormDraft>(field: K, value: UserFormDraft[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function toggleMenu(value: string, checked: boolean) {
    setDraft((current) => ({
      ...current,
      menuAccess: checked
        ? current.menuAccess.includes(value)
          ? current.menuAccess
          : [...current.menuAccess, value]
        : current.menuAccess.filter((selected) => selected !== value),
    }));
    setErrors((current) => ({ ...current, menuAccess: undefined }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const others = rows.filter((row) => row.id !== editing?.id).map((row) => row.userName);
    const problems = validateUserForm(draft, mode, others, mode === "create" || editing?.hasPassword === false);
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;

    const userName = draft.userName.trim();
    if (editing) {
      patch(editing.id, {
        email: userName,
        menuAccess: draft.menuAccess,
        ...(draft.password ? { password: draft.password } : {}),
      });
      toast.success("Admin User updated successfully.");
    } else {
      create("USR-", {
        name: userName,
        email: userName,
        phone: "",
        roleId: "",
        branchId: "",
        status: "Active",
        lastLogin: "",
        password: draft.password,
        menuAccess: draft.menuAccess,
      });
      toast.success("Admin User created successfully.");
    }
    closeForm();
  }

  const viewItems = (row: ManagedUser) => [
    { label: "User Name", value: row.userName },
    { label: "Menu Access", value: row.superAdmin ? "All menus (Super Admin)" : row.menuAccess.map(menuLabel).join(", ") },
  ];

  return (
    <div className="space-y-6">
      <PageHead
        title="User Management"
        description="Create internal Admin Users and choose the Admin Panel menus each user may access."
        actions={
          <Button onClick={openCreate}>
            <PlusIcon /> Add User
          </Button>
        }
      />

      <div className="relative max-w-sm">
        <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <Input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by email or menu"
          aria-label="Search Admin Users"
          className="pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden"
        />
        <SearchClearButton values={[search]} onClear={() => setSearch("")} />
      </div>

      <Card className="overflow-hidden">
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Email</TableHead>
                <TableHead>Menu Access</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={2} className="text-muted-foreground py-8 text-center text-sm">
                    {search ? "No Admin Users match your search." : "No Admin Users to display."}
                  </TableCell>
                </TableRow>
              ) : (
                visibleRows.map((row) => (
                  <TableRow key={row.id} className="cursor-pointer" onClick={(e) => onRowActivate(e, () => record.view(row))}>
                    <TableCell className="font-medium">{row.userName}</TableCell>
                    <TableCell>
                      {row.superAdmin ? (
                        <span className="text-sm">All menus (Super Admin)</span>
                      ) : row.menuAccess.length === 0 ? (
                        <span className="text-muted-foreground text-sm">Not assigned</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {row.menuAccess.map((value) => (
                            <Badge key={value} variant="outline">
                              {menuLabel(value)}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <FormDialog
        open={creating || editing !== null}
        onOpenChange={(open) => {
          if (!open) closeForm();
        }}
        title={editing ? "Edit Admin User" : "Add Admin User"}
        description="Enter the Email and Password, then select the menus this Admin User may access."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={closeForm}>
              Cancel
            </Button>
            <Button type="submit" form={FORM_ID}>
              Save
            </Button>
          </>
        }
      >
        <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="grid gap-4">
          <Field label="Email" required error={errors.userName}>
            <Input
              id={`${FORM_ID}-user-name`}
              name="userName"
              type="email"
              autoComplete="off"
              value={draft.userName}
              aria-label="Email"
              aria-invalid={Boolean(errors.userName)}
              onChange={(event) => setField("userName", event.target.value)}
            />
          </Field>

          <Field
            label="Password"
            required={mode === "create" || editing?.hasPassword === false}
            error={errors.password}
            hint={
              mode === "create" || editing?.hasPassword === false
                ? "Required so the Admin User can sign in. Stored in this browser only (frontend demo)."
                : "Leave blank to keep the current password."
            }
          >
            <Input
              id={`${FORM_ID}-password`}
              name="password"
              type="password"
              autoComplete="new-password"
              value={draft.password}
              aria-label="Password"
              aria-invalid={Boolean(errors.password)}
              onChange={(event) => setField("password", event.target.value)}
            />
          </Field>

          <Field
            label="Menu Access"
            required
            error={errors.menuAccess}
            hint={`${draft.menuAccess.length} of ${ADMIN_MENU_OPTIONS.length} menus selected.`}
          >
            <div
              role="group"
              aria-label="Menu Access"
              className="border-border max-h-60 space-y-1.5 overflow-y-auto rounded-lg border p-2"
            >
              {ADMIN_MENU_OPTIONS.map((option) => {
                const checked = draft.menuAccess.includes(option.value);
                return (
                  <label
                    key={option.value}
                    data-selected={checked}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-md border px-2.5 py-2 text-sm transition-colors",
                      checked
                        ? "border-primary bg-primary/10 text-foreground"
                        : "bg-muted/30 text-muted-foreground hover:bg-accent border-transparent",
                    )}
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(value) => toggleMenu(option.value, value === true)}
                      aria-label={option.label}
                    />
                    <span className="min-w-0 flex-1">{option.label}</span>
                    {checked ? (
                      <span className="text-primary text-[11px] font-medium">Selected</span>
                    ) : null}
                  </label>
                );
              })}
            </div>
          </Field>
        </form>
      </FormDialog>

      <RecordViewDialog
        open={record.record !== null}
        onClose={record.close}
        title="Admin User details"
        description={record.record?.id}
        items={record.record ? viewItems(record.record) : []}
        onEdit={
          record.record && !record.record.superAdmin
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
