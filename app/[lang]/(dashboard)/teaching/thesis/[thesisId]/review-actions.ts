"use server";

import { createServerClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { isTeacher } from "@/lib/auth/roles";

export async function approveSubmission(submissionId: string, thesisId: string, feedback?: string) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Not authenticated" };
  }

  const hasTeacherRole = await isTeacher(user.id);
  if (!hasTeacherRole) {
    return { ok: false, message: "Unauthorized" };
  }

  // Verify teacher supervises this thesis
  const { data: thesis } = await supabase
    .from("theses")
    .select("supervisor_id")
    .eq("id", thesisId)
    .single();

  if (!thesis || thesis.supervisor_id !== user.id) {
    return { ok: false, message: "Unauthorized" };
  }

  const { error } = await supabase
    .from("thesis_milestone_submissions")
    .update({ 
      status: "accepted",
      teacher_feedback: feedback || null
    })
    .eq("id", submissionId);

  if (error) {
    console.error("Failed to approve submission:", error);
    return { ok: false, message: "Failed to approve submission" };
  }

  revalidatePath(`/teaching/thesis/${thesisId}`);
  revalidatePath(`/thesis/${thesisId}`);
  return { ok: true, message: "Submission approved" };
}

export async function rejectSubmission(submissionId: string, thesisId: string, feedback: string) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Not authenticated" };
  }

  const hasTeacherRole = await isTeacher(user.id);
  if (!hasTeacherRole) {
    return { ok: false, message: "Unauthorized" };
  }

  // Verify teacher supervises this thesis
  const { data: thesis } = await supabase
    .from("theses")
    .select("supervisor_id")
    .eq("id", thesisId)
    .single();

  if (!thesis || thesis.supervisor_id !== user.id) {
    return { ok: false, message: "Unauthorized" };
  }

  const { error } = await supabase
    .from("thesis_milestone_submissions")
    .update({ 
      status: "changes_requested",
      teacher_feedback: feedback || null
    })
    .eq("id", submissionId);

  if (error) {
    console.error("Failed to reject submission:", error);
    return { ok: false, message: "Failed to reject submission" };
  }

  revalidatePath(`/teaching/thesis/${thesisId}`);
  revalidatePath(`/thesis/${thesisId}`);
  return { ok: true, message: "Submission rejected" };
}
