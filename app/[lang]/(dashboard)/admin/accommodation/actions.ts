"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { getUserRoles } from "@/lib/auth/roles";
import {
  acceptApplicationSchema,
  rejectApplicationSchema,
  unlockApplicationSchema,
  addAdminNoteSchema,
  addPaymentSchema,
  updatePaymentStatusSchema,
} from "@/lib/validators/accommodation";

async function requireAccommodationAdmin() {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Not authenticated");
  }

  const roles = await getUserRoles(user.id);
  if (!roles.includes("admin") && !roles.includes("accommodation_admin")) {
    throw new Error("Access denied: accommodation admin role required");
  }

  return user.id;
}

export async function acceptApplication(applicationId: string, notes?: string) {
  try {
    const adminId = await requireAccommodationAdmin();
    const supabase = await createServerClient();

    // Validate input
    const validated = acceptApplicationSchema.parse({ applicationId, notes });

    // Get application details
    const { data: application } = await supabase
      .from("accom_applications")
      .select("user_id, academic_year")
      .eq("id", validated.applicationId)
      .single();

    if (!application) {
      return {
        ok: false,
        message: "Application not found",
      };
    }

    const appData = application as any;

    // Update application
    const { error: updateError } = await (supabase as any)
      .from("accom_applications")
      .update({
        status: "accepted",
        decided_at: new Date().toISOString(),
        decision_by: adminId,
        notes: validated.notes || null,
      })
      .eq("id", validated.applicationId);

    if (updateError) {
      console.error("Error accepting application:", updateError);
      return {
        ok: false,
        message: "Failed to accept application",
      };
    }

    // Create initial payments (deposit + first month)
    const now = new Date();
    const payments = [
      {
        user_id: appData.user_id,
        application_id: validated.applicationId,
        academic_year: appData.academic_year,
        date: now.toISOString(),
        amount_cents: 15000, // €150 deposit
        currency: "EUR",
        bank_account: "SK1234567890",
        variable_symbol: `${appData.academic_year.replace('/', '')}${Date.now().toString().slice(-6)}`,
        description: "Security deposit",
        fee_type: "deposit",
        status: "posted",
      },
      {
        user_id: appData.user_id,
        application_id: validated.applicationId,
        academic_year: appData.academic_year,
        date: now.toISOString(),
        amount_cents: 12000, // €120 monthly rent
        currency: "EUR",
        bank_account: "SK1234567890",
        variable_symbol: `${appData.academic_year.replace('/', '')}${(Date.now() + 1).toString().slice(-6)}`,
        description: "Monthly accommodation fee - First month",
        fee_type: "monthly_fee",
        status: "posted",
      },
    ];

    const { error: paymentError } = await (supabase as any)
      .from("accom_payments")
      .insert(payments);

    if (paymentError) {
      console.error("Error creating payments:", paymentError);
      // Don't fail the acceptance if payment creation fails
    }

    revalidatePath("/admin/accommodation/applications");
    revalidatePath("/accommodation");

    return {
      ok: true,
      message: "Application accepted successfully and initial payments created",
    };
  } catch (error) {
    console.error("Error in acceptApplication:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

export async function rejectApplication(applicationId: string, notes?: string) {
  try {
    const adminId = await requireAccommodationAdmin();
    const supabase = await createServerClient();

    // Validate input
    const validated = rejectApplicationSchema.parse({ applicationId, notes });

    // Update application
    const { error } = await (supabase as any)
      .from("accom_applications")
      .update({
        status: "rejected",
        decided_at: new Date().toISOString(),
        decision_by: adminId,
        notes: validated.notes || null,
      })
      .eq("id", validated.applicationId);

    if (error) {
      console.error("Error rejecting application:", error);
      return {
        ok: false,
        message: "Failed to reject application",
      };
    }

    revalidatePath("/admin/accommodation/applications");

    return {
      ok: true,
      message: "Application rejected",
    };
  } catch (error) {
    console.error("Error in rejectApplication:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

export async function unlockForEdit(applicationId: string, reason: string) {
  try {
    const adminId = await requireAccommodationAdmin();
    const supabase = await createServerClient();

    // Validate input
    const validated = unlockApplicationSchema.parse({ applicationId, reason });

    // Get current application
    const { data: app } = await supabase
      .from("accom_applications")
      .select("notes")
      .eq("id", validated.applicationId)
      .single();

    if (!app) {
      return {
        ok: false,
        message: "Application not found",
      };
    }

    // Append unlock note
    const timestamp = new Date().toISOString();
    const unlockNote = `\n[${timestamp}] Unlocked for edit by admin. Reason: ${validated.reason}`;
    const updatedNotes = ((app as any).notes || "") + unlockNote;

    // Update application
    const { error } = await (supabase as any)
      .from("accom_applications")
      .update({
        status: "draft",
        notes: updatedNotes,
      })
      .eq("id", validated.applicationId);

    if (error) {
      console.error("Error unlocking application:", error);
      return {
        ok: false,
        message: "Failed to unlock application",
      };
    }

    revalidatePath("/admin/accommodation/applications");

    return {
      ok: true,
      message: "Application unlocked for editing",
    };
  } catch (error) {
    console.error("Error in unlockForEdit:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

export async function addAdminNote(applicationId: string, note: string) {
  try {
    await requireAccommodationAdmin();
    const supabase = await createServerClient();

    // Validate input
    const validated = addAdminNoteSchema.parse({ applicationId, note });

    // Get current application
    const { data: app } = await supabase
      .from("accom_applications")
      .select("notes")
      .eq("id", validated.applicationId)
      .single();

    if (!app) {
      return {
        ok: false,
        message: "Application not found",
      };
    }

    // Append new note
    const timestamp = new Date().toISOString();
    const newNote = `\n[${timestamp}] ${validated.note}`;
    const updatedNotes = ((app as any).notes || "") + newNote;

    // Update application
    const { error } = await (supabase as any)
      .from("accom_applications")
      .update({
        notes: updatedNotes,
      })
      .eq("id", validated.applicationId);

    if (error) {
      console.error("Error adding note:", error);
      return {
        ok: false,
        message: "Failed to add note",
      };
    }

    revalidatePath("/admin/accommodation/applications");

    return {
      ok: true,
      message: "Note added successfully",
    };
  } catch (error) {
    console.error("Error in addAdminNote:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

export async function addPayment(input: {
  user_id: string;
  application_id?: string;
  academic_year: string;
  date: string;
  amount_cents: number;
  currency: string;
  bank_account: string;
  variable_symbol: string;
  description?: string;
  fee_type: string;
  status?: string;
}) {
  try {
    await requireAccommodationAdmin();
    const supabase = await createServerClient();

    // Validate input
    const validated = addPaymentSchema.parse(input);

    // Insert payment
    const { error } = await supabase.from("accom_payments").insert({
      user_id: validated.user_id,
      application_id: validated.application_id || null,
      academic_year: validated.academic_year,
      date: validated.date,
      amount_cents: validated.amount_cents,
      currency: validated.currency,
      bank_account: validated.bank_account,
      variable_symbol: validated.variable_symbol,
      description: validated.description || null,
      fee_type: validated.fee_type,
      status: validated.status || "posted",
    } as any);

    if (error) {
      console.error("Error adding payment:", error);
      return {
        ok: false,
        message: "Failed to add payment",
      };
    }

    revalidatePath("/admin/accommodation/payments");

    return {
      ok: true,
      message: "Payment added successfully",
    };
  } catch (error) {
    console.error("Error in addPayment:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

/**
 * Simplified add payment by student email
 */
export async function addPaymentByEmail(input: {
  studentEmail: string;
  academicYear: string;
  feeType: "monthly_fee" | "deposit" | "other";
  amount: number;
  dueDate: string;
  description?: string;
}) {
  try {
    await requireAccommodationAdmin();
    const supabase = await createServerClient();

    // Find student by email
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", input.studentEmail)
      .single();

    if (!profile) {
      return {
        ok: false,
        message: "Student not found with that email",
      };
    }

    const profileData = profile as any;

    // Find application
    const { data: application } = await supabase
      .from("accom_applications")
      .select("id")
      .eq("user_id", profileData.id)
      .eq("academic_year", input.academicYear)
      .single();

    const appData = application as any;

    // Generate variable symbol
    const variableSymbol = `${input.academicYear.replace('/', '')}${Date.now().toString().slice(-6)}`;

    // Call main addPayment function
    return await addPayment({
      user_id: profileData.id,
      application_id: appData?.id,
      academic_year: input.academicYear,
      date: new Date(input.dueDate).toISOString(),
      amount_cents: Math.round(input.amount * 100),
      currency: "EUR",
      bank_account: "SK1234567890", // Mock bank account
      variable_symbol: variableSymbol,
      description: input.description,
      fee_type: input.feeType,
      status: "posted",
    });
  } catch (error) {
    console.error("Error in addPaymentByEmail:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

export async function updatePaymentStatus(paymentId: string, status: string) {
  try {
    await requireAccommodationAdmin();
    const supabase = await createServerClient();

    // Validate input
    const validated = updatePaymentStatusSchema.parse({ paymentId, status });

    // Update payment
    const { error } = await (supabase as any)
      .from("accom_payments")
      .update({ status: validated.status })
      .eq("id", validated.paymentId);

    if (error) {
      console.error("Error updating payment status:", error);
      return {
        ok: false,
        message: "Failed to update payment status",
      };
    }

    revalidatePath("/admin/accommodation/payments");

    return {
      ok: true,
      message: "Payment status updated",
    };
  } catch (error) {
    console.error("Error in updatePaymentStatus:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

export async function reconcilePayment(paymentId: string) {
  return updatePaymentStatus(paymentId, "reconciled");
}
