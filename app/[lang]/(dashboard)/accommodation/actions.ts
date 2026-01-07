"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import {
  createApplicationSchema,
  saveEvaluationAnswersSchema,
  submitApplicationSchema,
} from "@/lib/validators/accommodation";

type EvaluationAnswer = {
  criterion_id: string;
  answer_boolean?: boolean;
  answer_number?: number;
  answer_text?: string;
};

export async function createOrUpdateApplication(academicYear: string) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    const userId = user.id;

    // Validate input
    const validated = createApplicationSchema.parse({ academic_year: academicYear });

    // Check if application already exists
    const { data: existing } = await supabase
      .from("accom_applications")
      .select("id, status")
      .eq("user_id", userId)
      .eq("academic_year", validated.academic_year)
      .single();

    if (existing) {
      // If exists and not draft, return error
      if ((existing as any).status !== "draft") {
        return {
          ok: false,
          message: "Application already submitted and cannot be edited",
        };
      }
      // Return existing draft
      return {
        ok: true,
        applicationId: (existing as any).id,
        message: "Draft application loaded",
      };
    }

    // Create new draft application
    const { data, error } = await supabase
      .from("accom_applications")
      .insert({
        user_id: userId,
        academic_year: validated.academic_year,
        status: "draft",
        total_points: 0,
      } as any)
      .select("id")
      .single();

    if (error) {
      console.error("Error creating application:", error);
      return {
        ok: false,
        message: "Failed to create application",
      };
    }

    revalidatePath("/accommodation");
    revalidatePath("/accommodation/apply");

    return {
      ok: true,
      applicationId: (data as any).id,
      message: "Draft application created",
    };
  } catch (error) {
    console.error("Error in createOrUpdateApplication:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

export async function saveEvaluationAnswers(
  applicationId: string,
  answers: EvaluationAnswer[]
) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    const userId = user.id;

    // Validate input
    const validated = saveEvaluationAnswersSchema.parse({ applicationId, answers });

    // Verify application belongs to user and is draft
    const { data: app } = await supabase
      .from("accom_applications")
      .select("user_id, status")
      .eq("id", validated.applicationId)
      .single();

    if (!app || (app as any).user_id !== userId) {
      return {
        ok: false,
        message: "Application not found or access denied",
      };
    }

    if ((app as any).status !== "draft") {
      return {
        ok: false,
        message: "Cannot edit submitted application",
      };
    }

    // Get criteria to calculate points
    const { data: criteria } = await supabase
      .from("accom_eval_criteria")
      .select("id, code, type, weight, max_points")
      .in(
        "id",
        validated.answers.map((a) => a.criterion_id)
      );

    if (!criteria) {
      return {
        ok: false,
        message: "Failed to load criteria",
      };
    }

    // Prepare evaluations with calculated points
    const evaluations = validated.answers.map((answer) => {
      const criterion = (criteria as any[]).find((c: any) => c.id === answer.criterion_id);
      if (!criterion) return null;

      let points_awarded = 0;

      // Calculate points based on criterion type
      if (criterion.type === "boolean" && answer.answer_boolean !== undefined && answer.answer_boolean !== null) {
        points_awarded = answer.answer_boolean ? criterion.max_points : 0;
      } else if (criterion.type === "number" && answer.answer_number !== undefined && answer.answer_number !== null) {
        // For GPA: normalize to max_points (assume 4.0 scale)
        if (criterion.code === "GPA") {
          points_awarded = Math.round((answer.answer_number / 4.0) * criterion.max_points);
        }
        // For DISTANCE: inverse relationship (closer = more points)
        else if (criterion.code === "DISTANCE_KM") {
          // Max points for 0km, decreasing linearly to 0 at 100km+
          const distance = Math.min(answer.answer_number, 100);
          points_awarded = Math.round(criterion.max_points * (1 - distance / 100));
        } else {
          // Default: direct proportion
          points_awarded = Math.round(answer.answer_number * criterion.weight);
        }
      } else if (criterion.type === "enum" && answer.answer_text) {
        // For social need: none=0, low=10, medium=25, high=40
        if (criterion.code === "SOCIAL_NEED") {
          const needMap: Record<string, number> = {
            none: 0,
            low: Math.round(criterion.max_points * 0.25),
            medium: Math.round(criterion.max_points * 0.625),
            high: criterion.max_points,
          };
          points_awarded = needMap[answer.answer_text] || 0;
        }
      }

      return {
        application_id: validated.applicationId,
        criterion_id: answer.criterion_id,
        answer_boolean: answer.answer_boolean || null,
        answer_number: answer.answer_number || null,
        answer_text: answer.answer_text || null,
        points_awarded,
      };
    }).filter(Boolean);

    // Upsert evaluations
    const { error } = await supabase.from("accom_evaluations").upsert(evaluations as any, {
      onConflict: "application_id,criterion_id",
    });

    if (error) {
      console.error("Error saving evaluations:", error);
      return {
        ok: false,
        message: "Failed to save answers",
      };
    }

    // Trigger will automatically update total_points
    revalidatePath("/accommodation");
    revalidatePath("/accommodation/apply");

    return {
      ok: true,
      message: "Answers saved successfully",
    };
  } catch (error) {
    console.error("Error in saveEvaluationAnswers:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

export async function submitApplication(applicationId: string) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    const userId = user.id;

    // Validate input
    const validated = submitApplicationSchema.parse({ applicationId });

    // Verify application belongs to user and is draft
    const { data: app } = await supabase
      .from("accom_applications")
      .select("user_id, status")
      .eq("id", validated.applicationId)
      .single();

    if (!app || (app as any).user_id !== userId) {
      return {
        ok: false,
        message: "Application not found or access denied",
      };
    }

    if ((app as any).status !== "draft") {
      return {
        ok: false,
        message: "Application already submitted",
      };
    }

    // Update application status to submitted
    const { error } = await (supabase as any)
      .from("accom_applications")
      .update({
        status: "submitted",
        submitted_at: new Date().toISOString(),
      })
      .eq("id", validated.applicationId);

    if (error) {
      console.error("Error submitting application:", error);
      return {
        ok: false,
        message: "Failed to submit application",
      };
    }

    revalidatePath("/accommodation");
    revalidatePath("/accommodation/apply");

    return {
      ok: true,
      message: "Application submitted successfully",
    };
  } catch (error) {
    console.error("Error in submitApplication:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

/**
 * Mock payment action - simulates student paying for a payment
 */
export async function mockPayPayment(paymentId: string) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    // Verify payment belongs to current user
    const { data: payment, error: fetchError } = await supabase
      .from("accom_payments")
      .select("*")
      .eq("id", paymentId)
      .single();

    if (fetchError) {
      console.error("Error fetching payment:", fetchError);
      return {
        ok: false,
        message: "Payment not found",
      };
    }

    if (!payment || (payment as any).user_id !== user.id) {
      console.error("Payment access denied:", { payment, userId: user.id });
      return {
        ok: false,
        message: "Payment not found or access denied",
      };
    }

    console.log(`Payment current status: ${(payment as any).status}`);

    if ((payment as any).status !== "posted") {
      return {
        ok: false,
        message: `Payment cannot be paid (current status: ${(payment as any).status})`,
      };
    }

    // Update payment to paid (simulating successful payment)
    // Note: updated_at will automatically track when the payment was paid
    const { data: updateData, error: updateError } = await (supabase as any)
      .from("accom_payments")
      .update({
        status: "paid",
        updated_at: new Date().toISOString(),
      })
      .eq("id", paymentId)
      .eq("user_id", user.id)
      .select();

    if (updateError) {
      console.error("Error updating payment:", updateError);
      return {
        ok: false,
        message: "Failed to process payment",
      };
    }

    if (!updateData || updateData.length === 0) {
      console.error("Payment update returned no data - possible RLS policy issue");
      return {
        ok: false,
        message: "Failed to update payment - please check permissions",
      };
    }

    console.log(`Payment ${paymentId} updated to 'paid' status successfully`, updateData);

    revalidatePath("/accommodation/payments");
    revalidatePath("/admin/accommodation/payments");

    return {
      ok: true,
      message: "Payment processed successfully",
    };
  } catch (error) {
    console.error("Error in mockPayPayment:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}
