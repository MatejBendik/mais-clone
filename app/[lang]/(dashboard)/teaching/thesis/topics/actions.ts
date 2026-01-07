"use server";

/**
 * Server Actions for Teacher Thesis Topics Management
 * References:
 * - Next.js Server Actions: https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations
 * - Supabase RLS: https://supabase.com/docs/guides/auth/row-level-security
 */

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import {
  createTopicSchema,
  updateTopicSchema,
  deleteTopicSchema,
  publishTopicSchema,
} from "@/lib/validators/thesis";
import type { ThesisTopicInsert, ThesisTopicUpdate } from "@/types/db";

type ActionResult = {
  ok: boolean;
  message?: string;
};

/**
 * Create a new thesis topic
 */
export async function createTopic(
  formData: FormData
): Promise<ActionResult> {
  try {
    const supabase = await createServerClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    // Parse and validate
    const rawData = {
      title: formData.get("title") as string,
      summary: formData.get("summary") as string | null,
      faculty: formData.get("faculty") as string | null,
      department: formData.get("department") as string | null,
      degree_level: formData.get("degree_level") as string | null,
      tags: formData.get("tags")
        ? (formData.get("tags") as string).split(",").map((t) => t.trim())
        : [],
      capacity: formData.get("capacity")
        ? parseInt(formData.get("capacity") as string, 10)
        : 1,
      published: formData.get("published") === "true",
    };

    const validated = createTopicSchema.parse(rawData);

    const topicData: ThesisTopicInsert = {
      ...validated,
      created_by: user.id,
    };

    const { error } = await supabase
      .from("thesis_topics")
      .insert(topicData);

    if (error) {
      console.error("Error creating topic:", error);
      return { ok: false, message: "Failed to create topic" };
    }

    revalidatePath("/teaching/thesis/topics");
    return { ok: true, message: "Topic created successfully" };
  } catch (err) {
    console.error("Exception in createTopic:", err);
    return { ok: false, message: "An error occurred" };
  }
}

/**
 * Update an existing thesis topic
 */
export async function updateTopic(
  formData: FormData
): Promise<ActionResult> {
  try {
    const supabase = await createServerClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    const rawData = {
      id: formData.get("id") as string,
      title: formData.get("title") as string | undefined,
      summary: formData.get("summary") as string | null | undefined,
      faculty: formData.get("faculty") as string | null | undefined,
      department: formData.get("department") as string | null | undefined,
      degree_level: formData.get("degree_level") as string | null | undefined,
      tags: formData.get("tags")
        ? (formData.get("tags") as string).split(",").map((t) => t.trim())
        : undefined,
      capacity: formData.get("capacity")
        ? parseInt(formData.get("capacity") as string, 10)
        : undefined,
      published: formData.get("published") !== undefined
        ? formData.get("published") === "true"
        : undefined,
    };

    const validated = updateTopicSchema.parse(rawData);
    const { id, ...updates } = validated;

    // Verify ownership
    const { data: topic } = await supabase
      .from("thesis_topics")
      .select("created_by")
      .eq("id", id)
      .single();

    if (!topic || topic.created_by !== user.id) {
      return { ok: false, message: "Unauthorized" };
    }

    const updateData: ThesisTopicUpdate = updates;

    const { error } = await supabase
      .from("thesis_topics")
      .update(updateData)
      .eq("id", id);

    if (error) {
      console.error("Error updating topic:", error);
      return { ok: false, message: "Failed to update topic" };
    }

    revalidatePath("/teaching/thesis/topics");
    return { ok: true, message: "Topic updated successfully" };
  } catch (err) {
    console.error("Exception in updateTopic:", err);
    return { ok: false, message: "An error occurred" };
  }
}

/**
 * Delete a thesis topic
 */
export async function deleteTopic(topicId: string): Promise<ActionResult> {
  try {
    const supabase = await createServerClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    const validated = deleteTopicSchema.parse({ id: topicId });

    // Verify ownership
    const { data: topic } = await supabase
      .from("thesis_topics")
      .select("created_by")
      .eq("id", validated.id)
      .single();

    if (!topic || topic.created_by !== user.id) {
      return { ok: false, message: "Unauthorized" };
    }

    // Check if topic has active thesis assignments
    const { data: theses } = await supabase
      .from("theses")
      .select("id")
      .eq("topic_id", validated.id)
      .limit(1);

    if (theses && theses.length > 0) {
      return {
        ok: false,
        message: "Cannot delete topic with active thesis assignments",
      };
    }

    const { error } = await supabase
      .from("thesis_topics")
      .delete()
      .eq("id", validated.id);

    if (error) {
      console.error("Error deleting topic:", error);
      return { ok: false, message: "Failed to delete topic" };
    }

    revalidatePath("/teaching/thesis/topics");
    return { ok: true, message: "Topic deleted successfully" };
  } catch (err) {
    console.error("Exception in deleteTopic:", err);
    return { ok: false, message: "An error occurred" };
  }
}

/**
 * Toggle publish status of a topic
 */
export async function togglePublish(
  topicId: string,
  published: boolean
): Promise<ActionResult> {
  try {
    const supabase = await createServerClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return { ok: false, message: "Not authenticated" };
    }

    const validated = publishTopicSchema.parse({ id: topicId, published });

    // Verify ownership
    const { data: topic } = await supabase
      .from("thesis_topics")
      .select("created_by")
      .eq("id", validated.id)
      .single();

    if (!topic || topic.created_by !== user.id) {
      return { ok: false, message: "Unauthorized" };
    }

    const { error } = await supabase
      .from("thesis_topics")
      .update({ published: validated.published })
      .eq("id", validated.id);

    if (error) {
      console.error("Error toggling publish status:", error);
      return { ok: false, message: "Failed to update publish status" };
    }

    revalidatePath("/teaching/thesis/topics");
    return {
      ok: true,
      message: published ? "Topic published" : "Topic unpublished",
    };
  } catch (err) {
    console.error("Exception in togglePublish:", err);
    return { ok: false, message: "An error occurred" };
  }
}
