"use server";

import { createServerClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function submitMilestone(formData: FormData) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Not authenticated" };
  }

  const milestoneId = formData.get("milestone_id") as string;
  const thesisId = formData.get("thesis_id") as string;
  const note = formData.get("note") as string;
  const files = formData.getAll("files") as File[];

  if (!milestoneId || !thesisId) {
    return { ok: false, message: "Missing required fields" };
  }

  if (!files || files.length === 0) {
    return { ok: false, message: "Please upload at least one file" };
  }

  // Verify student owns this thesis
  const { data: thesis } = await supabase
    .from("theses")
    .select("student_id")
    .eq("id", thesisId)
    .single();

  if (!thesis || thesis.student_id !== user.id) {
    return { ok: false, message: "Unauthorized" };
  }

  // Check if submission already exists
  const { data: existingSubmission } = await supabase
    .from("thesis_milestone_submissions")
    .select("id, status")
    .eq("milestone_id", milestoneId)
    .eq("student_id", user.id)
    .single();

  if (existingSubmission && existingSubmission.status !== "changes_requested") {
    return { ok: false, message: "Milestone already submitted" };
  }

  // If resubmitting, delete old files from storage and database
  if (existingSubmission && existingSubmission.status === "changes_requested") {
    const { data: oldFiles } = await supabase
      .from("thesis_files")
      .select("id, file_path")
      .eq("milestone_id", milestoneId)
      .eq("owner_id", user.id);

    if (oldFiles && oldFiles.length > 0) {
      // Delete from storage
      const filePaths = oldFiles.map(f => f.file_path);
      await supabase.storage.from("thesis-docs").remove(filePaths);

      // Delete from database
      await supabase
        .from("thesis_files")
        .delete()
        .eq("milestone_id", milestoneId)
        .eq("owner_id", user.id);
    }
  }

  // Upload files to storage
  const uploadedFiles = [];
  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
  for (const file of files) {
    if (file.size === 0) continue;
    
    if (file.size > MAX_FILE_SIZE) {
      return { ok: false, message: `File "${file.name}" exceeds 10MB limit` };
    }

    const fileExt = file.name.split(".").pop();
    const fileName = `${thesisId}/${milestoneId}/${Date.now()}_${file.name}`;

    const { error: uploadError } = await supabase.storage
      .from("thesis-docs")
      .upload(fileName, file, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("Failed to upload file:", uploadError);
      continue;
    }

    uploadedFiles.push({
      path: fileName,
      name: file.name,
      size: file.size,
    });
  }

  if (uploadedFiles.length === 0) {
    return { ok: false, message: "Failed to upload files" };
  }

  // Create or update submission
  const { error } = await supabase
    .from("thesis_milestone_submissions")
    .upsert({
      milestone_id: milestoneId,
      student_id: user.id,
      status: "pending",
      note: note || null,
      submitted_at: new Date().toISOString(),
    }, {
      onConflict: "milestone_id,student_id"
    });

  if (error) {
    console.error("Failed to submit milestone:", error);
    return { ok: false, message: "Failed to submit milestone" };
  }

  // Save file records
  const fileRecords = uploadedFiles.map((file) => ({
    thesis_id: thesisId,
    milestone_id: milestoneId,
    owner_id: user.id,
    file_path: file.path,
    title: file.name,
    size_bytes: file.size,
  }));

  const { error: filesError } = await supabase
    .from("thesis_files")
    .insert(fileRecords);

  if (filesError) {
    console.error("Failed to save file records:", filesError);
  }

  revalidatePath(`/thesis/${thesisId}`);
  revalidatePath(`/teaching/thesis/${thesisId}`);
  return { ok: true, message: "Milestone submitted successfully" };
}

export async function updateThesisMetadata({
  thesisId,
  abstract,
  keywords,
  primary_lang,
  secondary_lang,
}: {
  thesisId: string;
  abstract: string | null;
  keywords: string[] | null;
  primary_lang: string | null;
  secondary_lang: string | null;
}) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  // Verify student owns this thesis
  const { data: thesis, error: thesisError } = await supabase
    .from("theses")
    .select("student_id")
    .eq("id", thesisId)
    .single();

  if (thesisError || !thesis || thesis.student_id !== user.id) {
    return { success: false, error: "Unauthorized" };
  }

  // Update thesis metadata
  const { error: updateError } = await supabase
    .from("theses")
    .update({
      abstract,
      keywords,
      primary_lang,
      secondary_lang,
    })
    .eq("id", thesisId);

  if (updateError) {
    console.error("Failed to update thesis metadata:", updateError);
    return { success: false, error: "Failed to update metadata" };
  }

  revalidatePath(`/thesis/${thesisId}`);
  return { success: true };
}
