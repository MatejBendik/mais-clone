"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import {
  createTermSchema,
  updateTermSchema,
  deleteTermSchema,
  updateRegistrationStatusSchema,
} from "@/lib/validators/week9";

/**
 * Teacher creates a new exam term for their offering
 */
export async function createTerm(input: {
  offering_id: string;
  type: string;
  starts_at: string;
  duration_min: number;
  room: string;
  capacity: number;
  is_open?: boolean;
  component_id?: string;
}) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    // Validate input
    const validated = createTermSchema.parse(input);

    // Verify teacher owns the offering (RLS will also check)
    const { data: offering } = await supabase
      .from("course_offerings")
      .select("teacher_id")
      .eq("id", validated.offering_id)
      .single();

    if (!offering || (offering as any).teacher_id !== user.id) {
      return { ok: false, message: "You do not teach this offering" };
    }

    // Create term
    const { error } = await supabase.from("exam_terms").insert({
      ...validated,
      created_by: user.id,
    } as any);

    if (error) {
      console.error("Create term error:", error);
      return { ok: false, message: "Failed to create term" };
    }

    revalidatePath(`/teaching/offering/${validated.offering_id}`);
    revalidatePath(`/teaching/offering/${validated.offering_id}/terms`);
    revalidatePath("/terms");
    
    return { ok: true, message: "Term created successfully" };
  } catch (error) {
    console.error("Error in createTerm:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Teacher updates an exam term
 */
export async function updateTerm(input: {
  id: string;
  type?: string;
  starts_at?: string;
  duration_min?: number;
  room?: string;
  capacity?: number;
  is_open?: boolean;
}) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    // Validate input
    const validated = updateTermSchema.parse(input);
    const { id, ...updates } = validated;

    // Get term to verify ownership and get offering_id
    const { data: term } = await supabase
      .from("exam_terms")
      .select("offering_id, course_offerings!inner(teacher_id)")
      .eq("id", id)
      .single();

    if (!term || (term as any).course_offerings.teacher_id !== user.id) {
      return { ok: false, message: "Term not found or access denied" };
    }

    // Update term
    const { error } = await supabase
      .from("exam_terms")
      .update(updates as any)
      .eq("id", id);

    if (error) {
      console.error("Update term error:", error);
      return { ok: false, message: "Failed to update term" };
    }

    revalidatePath(`/teaching/offering/${(term as any).offering_id}/terms`);
    revalidatePath("/terms");
    
    return { ok: true, message: "Term updated successfully" };
  } catch (error) {
    console.error("Error in updateTerm:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Teacher deletes an exam term
 */
export async function deleteTerm(termId: string) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    // Validate input
    const validated = deleteTermSchema.parse({ id: termId });

    // Get term to verify ownership and check registrations
    const { data: term } = await supabase
      .from("exam_terms")
      .select("offering_id, course_offerings!inner(teacher_id)")
      .eq("id", validated.id)
      .single();

    if (!term || (term as any).course_offerings.teacher_id !== user.id) {
      return { ok: false, message: "Term not found or access denied" };
    }

    // Check if there are registrations
    const { count } = await supabase
      .from("exam_registrations")
      .select("*", { count: "exact", head: true })
      .eq("term_id", validated.id);

    if (count && count > 0) {
      return {
        ok: false,
        message: `Cannot delete term with ${count} registration(s). Close registration instead.`,
      };
    }

    // Delete term
    const { error } = await supabase
      .from("exam_terms")
      .delete()
      .eq("id", validated.id);

    if (error) {
      console.error("Delete term error:", error);
      return { ok: false, message: "Failed to delete term" };
    }

    revalidatePath(`/teaching/offering/${(term as any).offering_id}/terms`);
    revalidatePath("/terms");
    
    return { ok: true, message: "Term deleted successfully" };
  } catch (error) {
    console.error("Error in deleteTerm:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Teacher updates registration status (attendance marking)
 */
export async function updateRegistrationStatus(
  registrationId: string,
  status: string
) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    // Validate input
    const validated = updateRegistrationStatusSchema.parse({
      registration_id: registrationId,
      status,
    });

    // Verify teacher owns the term's offering
    const { data: registration } = await supabase
      .from("exam_registrations")
      .select("exam_terms!inner(offering_id, course_offerings!inner(teacher_id))")
      .eq("id", validated.registration_id)
      .single();

    if (
      !registration ||
      (registration as any).exam_terms.course_offerings.teacher_id !== user.id
    ) {
      return { ok: false, message: "Registration not found or access denied" };
    }

    // Update status
    const { error } = await supabase
      .from("exam_registrations")
      .update({ status: validated.status } as any)
      .eq("id", validated.registration_id);

    if (error) {
      console.error("Update registration status error:", error);
      return { ok: false, message: "Failed to update status" };
    }

    const offeringId = (registration as any).exam_terms.offering_id;
    revalidatePath(`/teaching/offering/${offeringId}/terms`);
    
    return { ok: true, message: "Status updated successfully" };
  } catch (error) {
    console.error("Error in updateRegistrationStatus:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
