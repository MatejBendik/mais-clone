"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import {
  createComponentSchema,
  updateComponentSchema,
  deleteComponentSchema,
  upsertGradeSchema,
  publishGradesSchema,
} from "@/lib/validators/week9";

/**
 * Teacher creates an assessment component
 */
export async function createComponent(input: {
  offering_id: string;
  name: string;
  weight_pct: number;
  kind: string;
  max_points: number;
  order_index?: number;
}) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    const validated = createComponentSchema.parse(input);

    // Verify ownership
    const { data: offering } = await supabase
      .from("course_offerings")
      .select("teacher_id")
      .eq("id", validated.offering_id)
      .single();

    if (!offering || (offering as any).teacher_id !== user.id) {
      return { ok: false, message: "You do not teach this offering" };
    }

    // Check total weights don't exceed 100
    const { data: existing } = await supabase
      .from("assessment_components")
      .select("weight_pct")
      .eq("offering_id", validated.offering_id);

    const totalWeight = (existing || []).reduce(
      (sum: number, c: any) => sum + c.weight_pct,
      0
    );

    if (totalWeight + validated.weight_pct > 100) {
      return {
        ok: false,
        message: `Total weight would exceed 100% (current: ${totalWeight}%)`,
      };
    }

    const { error } = await supabase.from("assessment_components").insert({
      ...validated,
      created_by: user.id,
    } as any);

    if (error) {
      console.error("Create component error:", error);
      return { ok: false, message: "Failed to create component" };
    }

    revalidatePath(`/teaching/offering/${validated.offering_id}/grading`);
    revalidatePath(`/studies/${validated.offering_id}`);
    
    return { ok: true, message: "Component created successfully" };
  } catch (error) {
    console.error("Error in createComponent:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Teacher updates a component
 */
export async function updateComponent(input: {
  id: string;
  name?: string;
  weight_pct?: number;
  kind?: string;
  max_points?: number;
  order_index?: number;
}) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    const validated = updateComponentSchema.parse(input);
    const { id, ...updates } = validated;

    // Get component to verify ownership
    const { data: component } = await supabase
      .from("assessment_components")
      .select("offering_id, weight_pct, course_offerings!inner(teacher_id)")
      .eq("id", id)
      .single();

    if (!component || (component as any).course_offerings.teacher_id !== user.id) {
      return { ok: false, message: "Component not found or access denied" };
    }

    // If updating weight, check total
    if (updates.weight_pct !== undefined) {
      const { data: others } = await supabase
        .from("assessment_components")
        .select("weight_pct")
        .eq("offering_id", (component as any).offering_id)
        .neq("id", id);

      const otherTotal = (others || []).reduce(
        (sum: number, c: any) => sum + c.weight_pct,
        0
      );

      if (otherTotal + updates.weight_pct > 100) {
        return {
          ok: false,
          message: `Total weight would exceed 100% (others: ${otherTotal}%)`,
        };
      }
    }

    const { error } = await supabase
      .from("assessment_components")
      .update(updates as any)
      .eq("id", id);

    if (error) {
      console.error("Update component error:", error);
      return { ok: false, message: "Failed to update component" };
    }

    revalidatePath(`/teaching/offering/${(component as any).offering_id}/grading`);
    revalidatePath(`/studies/${(component as any).offering_id}`);
    
    return { ok: true, message: "Component updated successfully" };
  } catch (error) {
    console.error("Error in updateComponent:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Teacher deletes a component
 */
export async function deleteComponent(componentId: string) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    const validated = deleteComponentSchema.parse({ id: componentId });

    // Get component to verify ownership
    const { data: component } = await supabase
      .from("assessment_components")
      .select("offering_id, course_offerings!inner(teacher_id)")
      .eq("id", validated.id)
      .single();

    if (!component || (component as any).course_offerings.teacher_id !== user.id) {
      return { ok: false, message: "Component not found or access denied" };
    }

    const { error } = await supabase
      .from("assessment_components")
      .delete()
      .eq("id", validated.id);

    if (error) {
      console.error("Delete component error:", error);
      return { ok: false, message: "Failed to delete component" };
    }

    revalidatePath(`/teaching/offering/${(component as any).offering_id}/grading`);
    revalidatePath(`/studies/${(component as any).offering_id}`);
    
    return { ok: true, message: "Component deleted successfully" };
  } catch (error) {
    console.error("Error in deleteComponent:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Teacher upserts a grade
 */
export async function upsertGrade(input: {
  component_id: string;
  student_id: string;
  points_earned: number;
}) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    const validated = upsertGradeSchema.parse(input);

    // Verify component ownership and student enrollment
    const { data: component } = await supabase
      .from("assessment_components")
      .select("offering_id, max_points, course_offerings!inner(teacher_id)")
      .eq("id", validated.component_id)
      .single();

    if (!component || (component as any).course_offerings.teacher_id !== user.id) {
      return { ok: false, message: "Component not found or access denied" };
    }

    // Validate points
    if (validated.points_earned > (component as any).max_points) {
      return {
        ok: false,
        message: `Points cannot exceed max (${(component as any).max_points})`,
      };
    }

    // Check student is enrolled
    const { data: enrollment } = await supabase
      .from("enrollments")
      .select("id")
      .eq("offering_id", (component as any).offering_id)
      .eq("student_id", validated.student_id)
      .single();

    if (!enrollment) {
      return { ok: false, message: "Student not enrolled in this offering" };
    }

    // Upsert grade
    const { error } = await supabase.from("component_grades").upsert({
      component_id: validated.component_id,
      student_id: validated.student_id,
      points_earned: validated.points_earned,
      graded_by: user.id,
      graded_at: new Date().toISOString(),
    } as any, {
      onConflict: "component_id,student_id",
    });

    if (error) {
      console.error("Upsert grade error:", error);
      return { ok: false, message: "Failed to save grade" };
    }

    revalidatePath(`/teaching/offering/${(component as any).offering_id}/grading`);
    revalidatePath(`/studies`);
    revalidatePath(`/studies/${(component as any).offering_id}`);
    
    return { ok: true, message: "Grade saved successfully" };
  } catch (error) {
    console.error("Error in upsertGrade:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Teacher publishes/unpublishes final grades
 */
export async function publishGrades(offeringId: string, publish: boolean) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    const validated = publishGradesSchema.parse({ offering_id: offeringId, publish });

    // Verify ownership
    const { data: offering } = await supabase
      .from("course_offerings")
      .select("teacher_id")
      .eq("id", validated.offering_id)
      .single();

    if (!offering || (offering as any).teacher_id !== user.id) {
      return { ok: false, message: "You do not teach this offering" };
    }

    // Update all final grades for this offering
    const { error } = await supabase
      .from("final_grades")
      .update({
        published_at: publish ? new Date().toISOString() : null,
      } as any)
      .eq("offering_id", validated.offering_id);

    if (error) {
      console.error("Publish grades error:", error);
      return { ok: false, message: "Failed to update publication status" };
    }

    revalidatePath(`/teaching/offering/${validated.offering_id}/grading`);
    revalidatePath(`/studies`);
    revalidatePath(`/studies/${validated.offering_id}`);
    
    return {
      ok: true,
      message: publish ? "Grades published successfully" : "Grades unpublished",
    };
  } catch (error) {
    console.error("Error in publishGrades:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
