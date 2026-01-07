"use server";

/**
 * Student Enrollment Actions
 * Reference: https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations
 */

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { enrollmentSchema, unenrollmentSchema } from "@/lib/validators/week7";

export async function enrollInOffering(formData: FormData) {
  const supabase = await createServerClient();

  // Check authentication
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const offeringId = formData.get("offering_id") as string;

  const validation = enrollmentSchema.safeParse({ offering_id: offeringId });

  if (!validation.success) {
    return {
      error: validation.error.issues[0]?.message || "Invalid input",
    };
  }

  // Check if offering is open and has capacity
  const { data: offering } = await supabase
    .from("course_offerings")
    .select("is_open, capacity, enrollments(count)")
    .eq("id", validation.data.offering_id)
    .single();

  if (!offering) {
    return { error: "Offering not found" };
  }

  if (!(offering as any).is_open) {
    return { error: "This offering is closed for enrollment" };
  }

  // Check capacity
  if ((offering as any).capacity) {
    const enrollmentCount = (offering as any).enrollments?.[0]?.count || 0;
    if (enrollmentCount >= (offering as any).capacity) {
      return { error: "This offering is full" };
    }
  }

  // Insert enrollment
  const { error } = await supabase
    .from("enrollments")
    .insert({
      offering_id: validation.data.offering_id,
      student_id: user.id,
    } as any);

  if (error) {
    if (error.code === '23505') {
      return { error: "You are already enrolled in this offering" };
    }
    return { error: error.message };
  }

  revalidatePath("/enrollment");
  return { success: true };
}

export async function unenrollFromOffering(formData: FormData) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const enrollmentId = formData.get("enrollment_id") as string;

  const validation = unenrollmentSchema.safeParse({ enrollment_id: enrollmentId });

  if (!validation.success) {
    return {
      error: validation.error.issues[0]?.message || "Invalid input",
    };
  }

  // Delete enrollment (RLS will ensure student_id matches)
  const { error } = await supabase
    .from("enrollments")
    .delete()
    .eq("id", validation.data.enrollment_id)
    .eq("student_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/enrollment");
  return { success: true };
}
