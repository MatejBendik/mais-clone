"use server";

import { createServerClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const requestAssignmentSchema = z.object({
  topic_id: z.string().uuid(),
  motivation: z.string().min(50, "Motivation must be at least 50 characters"),
});

export async function requestAssignment(formData: FormData) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Nie ste prihlásený" };
  }

  // Parse and validate
  const result = requestAssignmentSchema.safeParse({
    topic_id: formData.get("topic_id"),
    motivation: formData.get("motivation"),
  });

  if (!result.success) {
    return {
      ok: false,
      message: result.error.errors[0].message,
    };
  }

  // Check if student already has a request or thesis
  const { data: existingRequest } = await supabase
    .from("thesis_assignment_requests")
    .select("id")
    .eq("student_id", user.id)
    .in("status", ["pending", "approved"])
    .single();

  if (existingRequest) {
    return {
      ok: false,
      message: "You already have an active topic assignment request",
    };
  }

  const { data: existingThesis } = await supabase
    .from("theses")
    .select("id")
    .eq("student_id", user.id)
    .single();

  if (existingThesis) {
    return {
      ok: false,
      message: "You already have an assigned thesis topic",
    };
  }

  // Check if topic has available capacity
  const { data: topic } = await supabase
    .from("thesis_topics")
    .select("capacity, theses:theses(count)")
    .eq("id", result.data.topic_id)
    .single();

  if (!topic) {
    return { ok: false, message: "Topic not found" };
  }

  const assignedCount = topic.theses?.[0]?.count || 0;
  if (assignedCount >= topic.capacity) {
    return { ok: false, message: "Topic is already at full capacity" };
  }

  // Create request
  const { error } = await supabase
    .from("thesis_assignment_requests")
    .insert({
      topic_id: result.data.topic_id,
      student_id: user.id,
      motivation_text: result.data.motivation,
      status: "pending",
    });

  if (error) {
    console.error("Failed to create request:", error);
    return { ok: false, message: "Failed to create request" };
  }

  revalidatePath("/thesis/topics");
  return { ok: true, message: "Request submitted successfully" };
}

export async function withdrawRequest(requestId: string) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Not authenticated" };
  }

  // Verify ownership and status
  const { data: request } = await supabase
    .from("thesis_assignment_requests")
    .select("*")
    .eq("id", requestId)
    .eq("student_id", user.id)
    .single();

  if (!request) {
    return { ok: false, message: "Request not found" };
  }

  if (request.status !== "pending") {
    return {
      ok: false,
      message: "Cannot withdraw an approved or rejected request",
    };
  }

  // Delete request
  const { error } = await supabase
    .from("thesis_assignment_requests")
    .delete()
    .eq("id", requestId);

  if (error) {
    console.error("Failed to withdraw request:", error);
    return { ok: false, message: "Failed to withdraw request" };
  }

  revalidatePath("/thesis/topics");
  return { ok: true, message: "Request withdrawn successfully" };
}
