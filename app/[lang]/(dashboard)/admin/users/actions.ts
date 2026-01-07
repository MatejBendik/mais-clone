"use server";

/**
 * Admin User Management Actions
 * Reference: https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations
 */

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/auth/roles";
import { grantRoleSchema, revokeRoleSchema } from "@/lib/validators/week7";

export async function grantRole(formData: FormData) {
  const supabase = await createServerClient();

  // Check authentication
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  // Check admin permission
  const admin = await isAdmin(user.id);
  if (!admin) {
    return { error: "Unauthorized: Admin access required" };
  }

  // Validate input
  const userId = formData.get("userId") as string;
  const roleId = formData.get("roleId") as string;

  const validation = grantRoleSchema.safeParse({ userId, roleId });

  if (!validation.success) {
    return {
      error: validation.error.issues[0]?.message || "Invalid input",
    };
  }

  // Insert role
  const { error } = await supabase
    .from("user_roles")
    .insert({
      user_id: validation.data.userId,
      role_id: validation.data.roleId,
    } as any);

  if (error) {
    // Check if it's a duplicate error
    if (error.code === '23505') {
      return { error: "User already has this role" };
    }
    return { error: error.message };
  }

  // Revalidate the admin users page
  revalidatePath("/admin/users");

  return { success: true };
}

export async function revokeRole(formData: FormData) {
  const supabase = await createServerClient();

  // Check authentication
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  // Check admin permission
  const admin = await isAdmin(user.id);
  if (!admin) {
    return { error: "Unauthorized: Admin access required" };
  }

  // Validate input
  const userId = formData.get("userId") as string;
  const roleId = formData.get("roleId") as string;

  const validation = revokeRoleSchema.safeParse({ userId, roleId });

  if (!validation.success) {
    return {
      error: validation.error.issues[0]?.message || "Invalid input",
    };
  }

  // Delete role
  const { error } = await supabase
    .from("user_roles")
    .delete()
    .eq("user_id", validation.data.userId)
    .eq("role_id", validation.data.roleId);

  if (error) {
    return { error: error.message };
  }

  // Revalidate the admin users page
  revalidatePath("/admin/users");

  return { success: true };
}
