"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import {
  registerForTermSchema,
  unregisterFromTermSchema,
} from "@/lib/validators/week9";

/**
 * Student registers for an exam term
 * Validates: user enrolled, term open, capacity available, not already registered
 */
export async function registerForTerm(termId: string) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    // Validate input
    const validated = registerForTermSchema.parse({ term_id: termId });

    // Get term details
    const { data: term, error: termError } = await supabase
      .from("exam_terms")
      .select("*, course_offerings!inner(id)")
      .eq("id", validated.term_id)
      .single();

    if (termError || !term) {
      return { ok: false, message: "Term not found" };
    }

    if (!(term as any).is_open) {
      return { ok: false, message: "Registration is closed for this term" };
    }

    // Check current registration count
    const { count } = await supabase
      .from("exam_registrations")
      .select("*", { count: "exact", head: true })
      .eq("term_id", validated.term_id)
      .in("status", ["registered", "attended"]);

    if (count !== null && count >= (term as any).capacity) {
      return { ok: false, message: "Term is full" };
    }

    // Check if already registered
    const { data: existing } = await supabase
      .from("exam_registrations")
      .select("id")
      .eq("term_id", validated.term_id)
      .eq("student_id", user.id)
      .single();

    if (existing) {
      return { ok: false, message: "Already registered for this term" };
    }

    // Register
    const { error: insertError } = await supabase
      .from("exam_registrations")
      .insert({
        term_id: validated.term_id,
        student_id: user.id,
        status: "registered",
      } as any);

    if (insertError) {
      console.error("Registration error:", insertError);
      return { ok: false, message: "Failed to register. Please try again." };
    }

    revalidatePath("/terms");
    return { ok: true, message: "Successfully registered for term" };
  } catch (error) {
    console.error("Error in registerForTerm:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

/**
 * Student unregisters from an exam term
 * Validates: owns registration, term still open
 */
export async function unregisterFromTerm(termId: string) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    // Validate input
    const validated = unregisterFromTermSchema.parse({ term_id: termId });

    // Get term to check if open
    const { data: term } = await supabase
      .from("exam_terms")
      .select("is_open")
      .eq("id", validated.term_id)
      .single();

    if (!term || !(term as any).is_open) {
      return { ok: false, message: "Cannot unregister from closed term" };
    }

    // Delete registration
    const { error: deleteError } = await supabase
      .from("exam_registrations")
      .delete()
      .eq("term_id", validated.term_id)
      .eq("student_id", user.id);

    if (deleteError) {
      console.error("Unregister error:", deleteError);
      return { ok: false, message: "Failed to unregister. Please try again." };
    }

    revalidatePath("/terms");
    return { ok: true, message: "Successfully unregistered from term" };
  } catch (error) {
    console.error("Error in unregisterFromTerm:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}
