"use server";

import { createServerClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { isTeacher } from "@/lib/auth/roles";

export async function createMilestone(formData: FormData) {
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

  const thesisId = formData.get("thesis_id") as string;
  const name = formData.get("name") as string;
  const dueAt = formData.get("due_at") as string;
  const orderIndex = parseInt(formData.get("order_index") as string);
  const required = formData.get("required") === "true";

  if (!thesisId || !name) {
    return { ok: false, message: "Missing required fields" };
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

  const { error } = await supabase.from("thesis_milestones").insert({
    thesis_id: thesisId,
    name,
    due_at: dueAt || null,
    order_index: orderIndex,
    required,
  });

  if (error) {
    console.error("Failed to create milestone:", error);
    return { ok: false, message: "Failed to create milestone" };
  }

  revalidatePath(`/teaching/thesis/${thesisId}`);
  return { ok: true, message: "Milestone created successfully" };
}

export async function updateMilestone(formData: FormData) {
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

  const milestoneId = formData.get("milestone_id") as string;
  const name = formData.get("name") as string;
  const dueAt = formData.get("due_at") as string;
  const required = formData.get("required") === "true";

  if (!milestoneId || !name) {
    return { ok: false, message: "Missing required fields" };
  }

  // Verify teacher supervises this thesis
  const { data: milestone } = await supabase
    .from("thesis_milestones")
    .select("thesis_id, theses!inner(supervisor_id)")
    .eq("id", milestoneId)
    .single();

  if (!milestone || (milestone.theses as any).supervisor_id !== user.id) {
    return { ok: false, message: "Unauthorized" };
  }

  const { error } = await supabase
    .from("thesis_milestones")
    .update({
      name,
      due_at: dueAt || null,
      required,
    })
    .eq("id", milestoneId);

  if (error) {
    console.error("Failed to update milestone:", error);
    return { ok: false, message: "Failed to update milestone" };
  }

  revalidatePath(`/teaching/thesis/${milestone.thesis_id}`);
  return { ok: true, message: "Milestone updated successfully" };
}

export async function deleteMilestone(milestoneId: string) {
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
  const { data: milestone } = await supabase
    .from("thesis_milestones")
    .select("thesis_id, theses!inner(supervisor_id)")
    .eq("id", milestoneId)
    .single();

  if (!milestone || (milestone.theses as any).supervisor_id !== user.id) {
    return { ok: false, message: "Unauthorized" };
  }

  const { error } = await supabase
    .from("thesis_milestones")
    .delete()
    .eq("id", milestoneId);

  if (error) {
    console.error("Failed to delete milestone:", error);
    return { ok: false, message: "Failed to delete milestone" };
  }

  revalidatePath(`/teaching/thesis/${milestone.thesis_id}`);
  return { ok: true, message: "Milestone deleted successfully" };
}
