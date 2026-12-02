import { redirect } from "next/navigation";

// Branch management is disabled.
export default function BranchesPage() {
  redirect("/admin-ui/dashboard");
}
