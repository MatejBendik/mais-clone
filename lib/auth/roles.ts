/**
 * Role helper utilities (Server-side only)
 * Reference: https://supabase.com/docs/guides/auth/row-level-security
 */

import { createServerClient } from "@/lib/supabase/server";
import type { UserRoleRow } from "@/types/db";

export type UserRole = 'admin' | 'teacher' | 'student';

/**
 * Get all roles for a user
 */
export async function getUserRoles(userId: string): Promise<string[]> {
  const supabase = await createServerClient();
  
  const { data, error } = await supabase
    .from("user_roles")
    .select("role_id")
    .eq("user_id", userId);

  if (error) {
    console.error("Error fetching user roles:", error);
    return [];
  }

  return (data as UserRoleRow[]).map((row) => row.role_id);
}

/**
 * Check if user is admin
 */
export async function isAdmin(userId: string): Promise<boolean> {
  const roles = await getUserRoles(userId);
  return roles.includes('admin');
}

/**
 * Check if user is teacher
 */
export async function isTeacher(userId: string): Promise<boolean> {
  const roles = await getUserRoles(userId);
  return roles.includes('teacher');
}

/**
 * Check if user is student
 */
export async function isStudent(userId: string): Promise<boolean> {
  const roles = await getUserRoles(userId);
  return roles.includes('student');
}

/**
 * Require admin role (throws/redirects if not admin)
 */
export async function requireAdmin(userId: string): Promise<void> {
  const admin = await isAdmin(userId);
  if (!admin) {
    throw new Error("Unauthorized: Admin access required");
  }
}

/**
 * Require teacher role (throws/redirects if not teacher)
 */
export async function requireTeacher(userId: string): Promise<void> {
  const teacher = await isTeacher(userId);
  if (!teacher) {
    throw new Error("Unauthorized: Teacher access required");
  }
}

/**
 * Require student role (throws/redirects if not student)
 */
export async function requireStudent(userId: string): Promise<void> {
  const student = await isStudent(userId);
  if (!student) {
    throw new Error("Unauthorized: Student access required");
  }
}
