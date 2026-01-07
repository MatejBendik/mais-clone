"use server";

import { createServerClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth/roles";
import {
  fulfillOfficialCopySchema,
  updateRequestStatusSchema,
} from "@/lib/validators/certificates";
import { uploadFile } from "@/lib/supabase/storage-helpers";

/**
 * Fulfill official copy request (admin only)
 */
export async function fulfillOfficialCopy(formData: FormData) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  // Verify admin role
  const hasAdminRole = await isAdmin(user.id);
  if (!hasAdminRole) {
    return { success: false, error: "Unauthorized - Admin access required" };
  }

  const requestId = formData.get("request_id") as string;
  const notes = formData.get("notes") as string;
  const file = formData.get("file") as File;

  // Validate
  const validation = fulfillOfficialCopySchema.safeParse({
    request_id: requestId,
    notes: notes || undefined,
  });

  if (!validation.success) {
    return { success: false, error: validation.error.errors[0].message };
  }

  if (!file || file.size === 0) {
    return { success: false, error: "Official document file is required" };
  }

  // Verify request exists and is in correct status
  const { data: request, error: fetchError } = await supabase
    .from("certificate_requests")
    .select("id, status, user_id")
    .eq("id", requestId)
    .single();

  if (fetchError || !request) {
    return { success: false, error: "Request not found" };
  }

  if (request.status !== "requested_official") {
    return { success: false, error: "Request must be in 'requested_official' status" };
  }

  // Upload official document to storage: official-certificates/{request_id}.pdf
  const filePath = `${requestId}.pdf`;
  const uploadResult = await uploadFile(
    "official-certificates",
    filePath,
    file,
    "application/pdf"
  );

  if (!uploadResult.path) {
    return { success: false, error: uploadResult.error || "Failed to upload official document" };
  }

  // Update request
  const { error: updateError } = await supabase
    .from("certificate_requests")
    .update({
      status: "fulfilled",
      official_file_path: filePath,
      fulfilled_at: new Date().toISOString(),
      fulfilled_by: user.id,
      notes: notes || null,
    })
    .eq("id", requestId);

  if (updateError) {
    console.error("Error fulfilling request:", updateError);
    return { success: false, error: "Failed to update request" };
  }

  revalidatePath("/admin/certificates/requests");
  revalidatePath("/certificates");
  return { success: true };
}

/**
 * Update request status and notes (admin only)
 */
export async function updateRequestStatus(
  requestId: string,
  status: string,
  notes?: string
) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  // Verify admin role
  const hasAdminRole = await isAdmin(user.id);
  if (!hasAdminRole) {
    return { success: false, error: "Unauthorized - Admin access required" };
  }

  // Validate
  const validation = updateRequestStatusSchema.safeParse({
    request_id: requestId,
    status,
    notes,
  });

  if (!validation.success) {
    return { success: false, error: validation.error.errors[0].message };
  }

  // Update request
  const { error } = await supabase
    .from("certificate_requests")
    .update({
      status,
      notes: notes || null,
    })
    .eq("id", requestId);

  if (error) {
    console.error("Error updating request status:", error);
    return { success: false, error: "Failed to update request status" };
  }

  revalidatePath("/admin/certificates/requests");
  revalidatePath("/certificates");
  return { success: true };
}

/**
 * Get all certificate requests (admin only)
 */
export async function getAllCertificateRequests(filters?: {
  status?: string;
  type?: string;
  academic_year?: string;
  user_id?: string;
}) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated", data: [] };
  }

  // Verify admin role
  const hasAdminRole = await isAdmin(user.id);
  if (!hasAdminRole) {
    return { success: false, error: "Unauthorized", data: [] };
  }

  let query = supabase
    .from("certificate_requests")
    .select(`
      *,
      user:profiles!certificate_requests_user_id_fkey(id, full_name, email),
      fulfilled_by_user:profiles!certificate_requests_fulfilled_by_fkey(id, full_name)
    `)
    .order("created_at", { ascending: false });

  if (filters?.status) {
    query = query.eq("status", filters.status);
  }

  if (filters?.type) {
    query = query.eq("type", filters.type);
  }

  if (filters?.academic_year) {
    query = query.eq("academic_year", filters.academic_year);
  }

  if (filters?.user_id) {
    query = query.eq("user_id", filters.user_id);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching certificate requests:", error);
    return { success: false, error: "Failed to fetch requests", data: [] };
  }

  return { success: true, data: data || [] };
}
