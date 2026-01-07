"use server";

import { createServerClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { isTeacher } from "@/lib/auth/roles";

export async function approveRequest(requestId: string) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Not authenticated" };
  }

  // Verify teacher role
  const hasTeacherRole = await isTeacher(user.id);
  if (!hasTeacherRole) {
    return { ok: false, message: "Unauthorized" };
  }

  // Get request details
  const { data: request } = await supabase
    .from("thesis_assignment_requests")
    .select(`
      *,
      topic:thesis_topics(*)
    `)
    .eq("id", requestId)
    .single();

  if (!request) {
    return { ok: false, message: "Request not found" };
  }

  // Verify teacher owns the topic
  if (request.topic.created_by !== user.id) {
    return { ok: false, message: "Unauthorized" };
  }

  if (request.status !== "pending") {
    return { ok: false, message: "Request has already been processed" };
  }

  // Check capacity
  const { data: existingTheses, count } = await supabase
    .from("theses")
    .select("id", { count: "exact" })
    .eq("topic_id", request.topic_id);

  if (count && count >= request.topic.capacity) {
    return { ok: false, message: "Topic is at full capacity" };
  }

  // Create thesis with milestones
  const { data: thesis, error: thesisError } = await supabase
    .from("theses")
    .insert({
      topic_id: request.topic_id,
      student_id: request.student_id,
      supervisor_id: user.id,
      title: request.topic.title,
      status: "in_progress",
    })
    .select()
    .single();

  if (thesisError || !thesis) {
    console.error("Failed to create thesis:", thesisError);
    return { ok: false, message: "Failed to create thesis" };
  }

  // Create default milestones
  const defaultMilestones = [
    {
      thesis_id: thesis.id,
      name: "Topic Proposal",
      order_index: 1,
      due_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days from now
      required: true,
    },
    {
      thesis_id: thesis.id,
      name: "Literature Review",
      order_index: 2,
      due_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(), // 60 days
      required: true,
    },
    {
      thesis_id: thesis.id,
      name: "Implementation/Research",
      order_index: 3,
      due_at: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000).toISOString(), // 120 days
      required: true,
    },
    {
      thesis_id: thesis.id,
      name: "Final Thesis",
      order_index: 4,
      due_at: new Date(Date.now() + 150 * 24 * 60 * 60 * 1000).toISOString(), // 150 days
      required: true,
    },
  ];

  const { error: milestonesError } = await supabase
    .from("thesis_milestones")
    .insert(defaultMilestones);

  if (milestonesError) {
    console.error("Failed to create milestones:", milestonesError);
    // Continue anyway - milestones can be added later
  }

  // Update request status
  const { error: updateError } = await supabase
    .from("thesis_assignment_requests")
    .update({
      status: "approved",
      decided_by: user.id,
      decided_at: new Date().toISOString(),
    })
    .eq("id", requestId);

  if (updateError) {
    console.error("Failed to update request:", updateError);
    return { ok: false, message: "Failed to update request status" };
  }

  revalidatePath("/teaching/thesis/requests");
  revalidatePath("/teaching/thesis/topics");
  revalidatePath("/teaching/thesis/supervise");
  revalidatePath("/teaching/thesis");
  return { ok: true, message: "Request approved and thesis created" };
}

export async function rejectRequest(requestId: string) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Not authenticated" };
  }

  // Verify teacher role
  const hasTeacherRole = await isTeacher(user.id);
  if (!hasTeacherRole) {
    return { ok: false, message: "Unauthorized" };
  }

  // Get request details
  const { data: request } = await supabase
    .from("thesis_assignment_requests")
    .select(`
      *,
      topic:thesis_topics(created_by)
    `)
    .eq("id", requestId)
    .single();

  if (!request) {
    return { ok: false, message: "Request not found" };
  }

  // Verify teacher owns the topic
  if (request.topic.created_by !== user.id) {
    return { ok: false, message: "Unauthorized" };
  }

  if (request.status !== "pending") {
    return { ok: false, message: "Request has already been processed" };
  }

  // Update request status
  const { error } = await supabase
    .from("thesis_assignment_requests")
    .update({
      status: "rejected",
      decided_by: user.id,
      decided_at: new Date().toISOString(),
    })
    .eq("id", requestId);

  if (error) {
    console.error("Failed to reject request:", error);
    return { ok: false, message: "Failed to reject request" };
  }

  revalidatePath("/teaching/thesis/requests");
  revalidatePath("/teaching/thesis/topics");
  return { ok: true, message: "Request rejected" };
}
