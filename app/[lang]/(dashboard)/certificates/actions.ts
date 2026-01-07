"use server";

import { createServerClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import {
  createCertificateRequestSchema,
  type CreateCertificateRequestInput,
} from "@/lib/validators/certificates";
import { generateCertificateHTML, htmlToPDF } from "@/lib/pdf/generator";
import { uploadFile, getSignedUrl } from "@/lib/supabase/storage-helpers";

/**
 * Create a new certificate request (draft)
 */
export async function createCertificateRequest(input: CreateCertificateRequestInput) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  // Validate input
  const validation = createCertificateRequestSchema.safeParse(input);
  if (!validation.success) {
    return { success: false, error: validation.error.errors[0].message };
  }

  const { type, language, purpose, academic_year } = validation.data;

  // Create draft request
  const { data: request, error } = await supabase
    .from("certificate_requests")
    .insert({
      user_id: user.id,
      type,
      language,
      purpose,
      academic_year,
      status: "draft",
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating certificate request:", error);
    return { success: false, error: "Failed to create request" };
  }

  revalidatePath("/certificates");
  return { success: true, data: request };
}

/**
 * Preview certificate HTML (without generating PDF)
 */
export async function previewCertificate(requestId: string) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated", html: null };
  }

  // Fetch request
  const { data: request, error } = await supabase
    .from("certificate_requests")
    .select("*")
    .eq("id", requestId)
    .eq("user_id", user.id)
    .single();

  if (error || !request) {
    return { success: false, error: "Request not found", html: null };
  }

  // Fetch user profile data
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, birth_date, address_permanent, phone")
    .eq("id", user.id)
    .single();

  if (profileError) {
    console.error("Error fetching profile:", profileError);
  }

  // Ensure user has a full_name in their profile
  if (!profile?.full_name) {
    return { 
      success: false, 
      error: "Please update your profile with your full name before generating certificates. Go to Profile page to add your name.", 
      html: null 
    };
  }

  // Fetch enrollment data if study confirmation
  let programme = "";
  let studyForm = "";
  let duration = "";

  if (request.type === "study_confirmation") {
    const { data: enrollment } = await supabase
      .from("enrollments")
      .select(`
        *,
        course:courses(name, credits)
      `)
      .eq("student_id", user.id)
      .eq("academic_year", request.academic_year)
      .limit(1)
      .single();

    if (enrollment) {
      programme = enrollment.course?.name || "Information Technology";
      studyForm = "Full-time";
      duration = "3 years";
    }
  }

  // Fetch accommodation data if accommodation contract
  let dormitory = "";
  let block = "";
  let room = "";

  if (request.type === "accommodation_contract") {
    const { data: accommodation } = await supabase
      .from("accommodation_applications")
      .select("dormitory, block, room_number")
      .eq("student_id", user.id)
      .eq("status", "approved")
      .limit(1)
      .single();

    if (accommodation) {
      dormitory = accommodation.dormitory || "";
      block = accommodation.block || "";
      room = accommodation.room_number || "";
    }
  }

  // Generate HTML
  const html = generateCertificateHTML(request.type, request.language, {
    full_name: profile.full_name,
    birth_date: profile?.birth_date || undefined,
    programme,
    academic_year: request.academic_year,
    study_form: studyForm,
    duration,
    purpose: request.purpose || "",
    address: profile?.address_permanent || undefined,
    dormitory,
    block,
    room,
    contact: profile?.phone || undefined,
  });

  return { success: true, html };
}

/**
 * Generate PDF and upload to storage
 */
export async function generateCertificatePDF(requestId: string) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  // First, get the preview HTML
  const previewResult = await previewCertificate(requestId);
  if (!previewResult.success || !previewResult.html) {
    return { success: false, error: "Failed to generate certificate content" };
  }

  // Convert HTML to PDF
  const pdfBuffer = await htmlToPDF(previewResult.html);

  // Upload to storage: certificates/{user_id}/{request_id}.pdf
  const filePath = `${user.id}/${requestId}.pdf`;
  const uploadResult = await uploadFile(
    "certificates",
    filePath,
    pdfBuffer,
    "application/pdf"
  );

  if (!uploadResult.path) {
    return { success: false, error: uploadResult.error || "Failed to upload PDF" };
  }

  // Update request status and file path
  const { error: updateError } = await supabase
    .from("certificate_requests")
    .update({
      status: "generated",
      generated_file_path: filePath,
      generated_at: new Date().toISOString(),
    })
    .eq("id", requestId)
    .eq("user_id", user.id);

  if (updateError) {
    console.error("Error updating certificate request:", updateError);
    return { success: false, error: "Failed to update request status" };
  }

  revalidatePath("/certificates");
  return { success: true };
}

/**
 * Request official copy (signed/stamped)
 */
export async function requestOfficialCopy(requestId: string) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  // Verify request exists and is in 'generated' status
  const { data: request, error: fetchError } = await supabase
    .from("certificate_requests")
    .select("status")
    .eq("id", requestId)
    .eq("user_id", user.id)
    .single();

  if (fetchError || !request) {
    return { success: false, error: "Request not found" };
  }

  if (request.status !== "generated") {
    return { success: false, error: "Certificate must be generated first" };
  }

  // Update status
  const { error: updateError } = await supabase
    .from("certificate_requests")
    .update({
      status: "requested_official",
    })
    .eq("id", requestId)
    .eq("user_id", user.id);

  if (updateError) {
    console.error("Error requesting official copy:", updateError);
    return { success: false, error: "Failed to request official copy" };
  }

  revalidatePath("/certificates");
  return { success: true };
}

/**
 * Download certificate (get signed URL)
 */
export async function downloadCertificate(requestId: string, isOfficial: boolean = false) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated", url: null };
  }

  // Fetch request
  const { data: request, error } = await supabase
    .from("certificate_requests")
    .select("generated_file_path, official_file_path, user_id")
    .eq("id", requestId)
    .single();

  if (error || !request) {
    return { success: false, error: "Request not found", url: null };
  }

  // Verify ownership (or admin)
  const { data: roles } = await supabase
    .from("user_roles")
    .select("role_id")
    .eq("user_id", user.id);

  const isAdmin = roles?.some((r) => r.role_id === "admin");

  if (request.user_id !== user.id && !isAdmin) {
    return { success: false, error: "Unauthorized", url: null };
  }

  const filePath = isOfficial ? request.official_file_path : request.generated_file_path;

  if (!filePath) {
    return { success: false, error: "File not available", url: null };
  }

  const bucket = isOfficial ? "official-certificates" : "certificates";
  const { url, error: signError } = await getSignedUrl(bucket, filePath, 3600);

  if (signError || !url) {
    return { success: false, error: "Failed to generate download link", url: null };
  }

  return { success: true, url };
}
