"use client";

import { useMemo, useState } from "react";
import { SaveIcon, RotateCcwIcon } from "lucide-react";
import { toast } from "sonner";

import { PageHead, Panel, SelectBox } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { PERMISSION_ACTIONS, PERMISSION_MODULES, permissionKey } from "@/data/mock-admin";
import { useCollection } from "@/hooks/use-collection";
import { COLLECTIONS } from "@/lib/frontend-services/collections";

export default function RolePermissionsPage() {
  const roles = useCollection(COLLECTIONS.roles);
  const [roleId, setRoleId] = useState("ROLE-002");
  const role = roles.items.find((r) => r.id === roleId) ?? roles.items[0];
  const [draft, setDraft] = useState<{ roleId: string; perms: Set<string> } | null>(null);

  const perms = useMemo(
    () => (draft && draft.roleId === role?.id ? draft.perms : new Set(role?.permissions ?? [])),
    [draft, role],
  );
  const dirty = draft !== null && draft.roleId === role?.id;

  if (!role) return null;
  const locked = role.isSuperAdmin;

  function toggle(key: string, on: boolean) {
    const next = new Set(perms);
    if (on) next.add(key);
    else next.delete(key);
    setDraft({ roleId: role!.id, perms: next });
  }

  function toggleRow(module: string, on: boolean) {
    const next = new Set(perms);
    PERMISSION_ACTIONS.forEach((a) => (on ? next.add(permissionKey(module, a)) : next.delete(permissionKey(module, a))));
    setDraft({ roleId: role!.id, perms: next });
  }

  return (
    <div className="space-y-6">
      <PageHead
        title="Role Permissions"
        description="Choose what each role can view, create, edit and delete."
        actions={
          <>
            <Button variant="outline" disabled={!dirty} onClick={() => setDraft(null)}>
              <RotateCcwIcon /> Discard
            </Button>
            <Button
              disabled={!dirty || locked}
              onClick={() => {
                roles.patch(role.id, { permissions: [...perms] });
                setDraft(null);
                toast.success(`Permissions saved for ${role.name}.`);
              }}
            >
              <SaveIcon /> Save changes
            </Button>
          </>
        }
      />
      <Panel>
        <div className="mb-4 max-w-xs">
          <SelectBox
            aria-label="Role"
            value={role.id}
            onChange={(v) => {
              setRoleId(v);
              setDraft(null);
            }}
            options={roles.items.map((r) => ({ value: r.id, label: r.name }))}
          />
        </div>
        {locked ? <p className="bg-muted text-muted-foreground mb-4 rounded-lg p-3 text-sm">Super Admin always has full access and cannot be edited.</p> : null}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-muted-foreground border-border border-b text-left text-xs">
                <th className="py-2 pr-4 font-medium">Module</th>
                {PERMISSION_ACTIONS.map((a) => (
                  <th key={a} className="px-3 py-2 text-center font-medium capitalize">
                    {a}
                  </th>
                ))}
                <th className="px-3 py-2 text-center font-medium">All</th>
              </tr>
            </thead>
            <tbody>
              {PERMISSION_MODULES.map((m) => {
                const all = PERMISSION_ACTIONS.every((a) => perms.has(permissionKey(m, a)));
                return (
                  <tr key={m} className="border-border/60 border-b last:border-0">
                    <td className="py-2.5 pr-4 font-medium">{m}</td>
                    {PERMISSION_ACTIONS.map((a) => (
                      <td key={a} className="px-3 py-2.5 text-center">
                        <Checkbox
                          checked={perms.has(permissionKey(m, a))}
                          disabled={locked}
                          onCheckedChange={(v) => toggle(permissionKey(m, a), v === true)}
                          aria-label={`${m} ${a}`}
                        />
                      </td>
                    ))}
                    <td className="px-3 py-2.5 text-center">
                      <Checkbox checked={all} disabled={locked} onCheckedChange={(v) => toggleRow(m, v === true)} aria-label={`${m} all`} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
