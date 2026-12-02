"use client";

import { Pill } from "@/components/admin/kit";
import { ResourceManager } from "@/components/admin/resource-manager";
import { useCollection } from "@/hooks/use-collection";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import type { Role } from "@/types/commerce";

export default function RolesPage() {
  const { items: users } = useCollection(COLLECTIONS.adminUsers);
  const holders = (id: string) => users.filter((u) => u.roleId === id).length;

  return (
    <ResourceManager<Role>
      title="Roles"
      singular="Role"
      description="Group permissions into roles. Edit the matrix under Role Permissions."
      collection={COLLECTIONS.roles}
      idPrefix="ROLE-"
      statusKey="status"
      defaults={{ name: "", description: "", isSuperAdmin: false, permissions: [], status: "Active" }}
      fields={[
        { name: "name", label: "Role name", type: "text", required: true },
        { name: "description", label: "Description", type: "textarea" },
        { name: "status", label: "Status", type: "select", required: true, options: ["Active", "Inactive"] },
      ]}
      validate={(d, mode, all) =>
        all.some((r) => r.name.toLowerCase() === d.name.toLowerCase() && (mode === "create" || r.id !== d.id))
          ? "A role with this name already exists."
          : null
      }
      columns={[
        { id: "name", header: "Role", sortValue: (r) => r.name, cell: (r) => (<div><p className="font-medium">{r.name}</p><p className="text-muted-foreground text-xs">{r.description}</p></div>) },
        { id: "perms", header: "Permissions", hideBelow: "md", cell: (r) => (r.isSuperAdmin ? "All" : r.permissions.length) },
        { id: "users", header: "Users", hideBelow: "md", cell: (r) => holders(r.id) },
        { id: "status", header: "Status", cell: (r) => <Pill value={r.status} /> },
      ]}
      filters={[{ id: "status", label: "Status", options: ["Active", "Inactive"], get: (r) => r.status }]}
      searchText={(r) => `${r.name} ${r.description}`}
      blockDelete={(r) =>
        r.isSuperAdmin ? "The Super Admin role cannot be deleted." : holders(r.id) > 0 ? `${holders(r.id)} user(s) still hold this role.` : null
      }
      exportName="roles"
      exportRow={(r) => ({ ID: r.id, Name: r.name, Permissions: r.permissions.length, Status: r.status })}
    />
  );
}
