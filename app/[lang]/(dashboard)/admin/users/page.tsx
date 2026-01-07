/**
 * Admin Panel - User Management
 * Reference: https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations
 */

import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/auth/roles";
import { PageHeader } from "@/components/layout/page-header";
import { UserRolesTable } from "./user-roles-table";

export default async function AdminUsersPage() {
  const supabase = await createServerClient();

  // Check authentication
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Check admin permission
  const admin = await isAdmin(user.id);
  if (!admin) {
    redirect("/");
  }

  // Fetch all users from auth.users (via admin API or profiles as proxy)
  // Note: In production, you'd use the admin API. For this demo, we'll query profiles.
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, email, full_name, created_at")
    .order("created_at", { ascending: false });

  // Fetch all user roles
  const { data: userRoles } = await supabase
    .from("user_roles")
    .select("user_id, role_id");

  // Fetch all available roles
  const { data: roles } = await supabase
    .from("roles")
    .select("id")
    .order("id");

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Admin", href: "/admin" },
          { label: "User Management" },
        ]}
      />
      
      <p className="text-muted-foreground">
        Manage user roles and permissions
      </p>

      <UserRolesTable
        users={profiles || []}
        userRoles={userRoles || []}
        availableRoles={roles || []}
      />
    </div>
  );
}
