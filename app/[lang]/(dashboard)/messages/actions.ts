"use server";

import { createServerClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import {
  sendMessageSchema,
  markReadSchema,
  toggleArchiveSchema,
  type SendMessageInput,
} from "@/lib/validators/messages";
import { uploadFile } from "@/lib/supabase/storage-helpers";

/**
 * Send a new message with optional attachments
 */
export async function sendMessage(formData: FormData) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  // Parse form data
  const to = JSON.parse(formData.get("to") as string) as string[];
  const cc = formData.get("cc") ? JSON.parse(formData.get("cc") as string) as string[] : [];
  const subject = formData.get("subject") as string;
  const body = formData.get("body") as string;
  const files = formData.getAll("files") as File[];

  // Validate
  const validation = sendMessageSchema.safeParse({
    to,
    cc: cc.length > 0 ? cc : undefined,
    subject,
    body,
  });

  if (!validation.success) {
    return { success: false, error: validation.error.errors[0].message };
  }

  // Create message
  const { data: message, error: messageError } = (await supabase
    .from("messages")
    .insert({
      sender_id: user.id,
      subject,
      body_md: body,
      has_attachments: files.length > 0 && files.some(f => f.size > 0),
    })
    .select()
    .single()) as { data: any; error: any };

  if (messageError || !message) {
    console.error("Error creating message:", messageError);
    return { success: false, error: "Failed to send message" };
  }

  // Create recipient records
  const allRecipients = [...new Set([...to, ...cc])]; // Deduplicate
  const recipientRecords = allRecipients.map((recipientId) => ({
    message_id: message.id,
    recipient_id: recipientId,
  }));

  const { error: recipientsError } = (await supabase
    .from("message_recipients")
    .insert(recipientRecords)) as { error: any };

  if (recipientsError) {
    console.error("Error creating message recipients:", recipientsError);
    // Message created but recipients failed - still return success
  }

  // Upload attachments if any
  if (files.length > 0) {
    const attachmentRecords = [];

    for (const file of files) {
      if (file.size === 0) continue;

      // Check file size (10MB max)
      const MAX_SIZE = 10 * 1024 * 1024;
      if (file.size > MAX_SIZE) {
        console.warn(`File ${file.name} exceeds 10MB limit, skipping`);
        continue;
      }

      // Upload to storage: messages/{message_id}/{filename}
      const filePath = `messages/${message.id}/${Date.now()}_${file.name}`;
      const uploadResult = await uploadFile(
        "messages-attachments",
        filePath,
        file,
        file.type
      );

      if (uploadResult.path) {
        attachmentRecords.push({
          message_id: message.id,
          file_path: uploadResult.path,
          filename: file.name,
          size_bytes: file.size,
          mime: file.type,
        });
      }
    }

    if (attachmentRecords.length > 0) {
      const { error: attachmentsError } = (await supabase
        .from("message_attachments")
        .insert(attachmentRecords)) as { error: any };

      if (attachmentsError) {
        console.error("Error creating message attachments:", attachmentsError);
      }
    }
  }

  revalidatePath("/messages");
  return { success: true, messageId: message.id };
}

/**
 * Mark message as read
 */
export async function markMessageRead(messageId: string) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  // Validate
  const validation = markReadSchema.safeParse({ message_id: messageId });
  if (!validation.success) {
    return { success: false, error: validation.error.issues[0].message };
  }

  // Update recipient record
  const { error } = (await supabase
    .from("message_recipients")
    .update({ read_at: new Date().toISOString() } as any)
    .eq("message_id", messageId)
    .eq("recipient_id", user.id)
    .is("read_at", null)) as { error: any }; // Only update if not already read

  if (error) {
    console.error("Error marking message as read:", error);
    return { success: false, error: "Failed to mark message as read" };
  }

  revalidatePath("/messages");
  return { success: true };
}

/**
 * Toggle message archived status
 */
export async function toggleMessageArchive(messageId: string) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  // Validate
  const validation = toggleArchiveSchema.safeParse({ message_id: messageId });
  if (!validation.success) {
    return { success: false, error: validation.error.issues[0].message };
  }

  // Get current archived status
  const { data: recipient } = (await supabase
    .from("message_recipients")
    .select("archived")
    .eq("message_id", messageId)
    .eq("recipient_id", user.id)
    .single()) as { data: { archived: boolean } | null };

  if (!recipient) {
    return { success: false, error: "Message not found" };
  }

  // Toggle archived
  const { error } = (await supabase
    .from("message_recipients")
    .update({ archived: !recipient.archived } as any)
    .eq("message_id", messageId)
    .eq("recipient_id", user.id)) as { error: any };

  if (error) {
    console.error("Error toggling archive:", error);
    return { success: false, error: "Failed to toggle archive status" };
  }

  revalidatePath("/messages");
  return { success: true, archived: !recipient.archived };
}

/**
 * Get unread message count
 */
export async function getUnreadCount() {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, count: 0 };
  }

  const { count, error } = await supabase
    .from("message_recipients")
    .select("*", { count: "exact", head: true })
    .eq("recipient_id", user.id)
    .is("read_at", null)
    .eq("archived", false);

  if (error) {
    console.error("Error fetching unread count:", error);
    return { success: false, count: 0 };
  }

  return { success: true, count: count || 0 };
}

/**
 * Get signed URL for message attachment download
 */
export async function getAttachmentSignedUrl(
  attachmentId: string
): Promise<{ success: boolean; url?: string; error?: string }> {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  // Get attachment details
  const { data: attachment, error: fetchError } = (await supabase
    .from("message_attachments")
    .select("file_path, message_id")
    .eq("id", attachmentId)
    .single()) as { data: { file_path: string; message_id: string } | null; error: any };

  if (fetchError || !attachment) {
    return { success: false, error: "Attachment not found" };
  }

  // Verify user has access (sender or recipient)
  const { data: message } = (await supabase
    .from("messages")
    .select("sender_id")
    .eq("id", attachment.message_id)
    .single()) as { data: { sender_id: string } | null };

  const isSender = message?.sender_id === user.id;

  const { data: recipient } = await supabase
    .from("message_recipients")
    .select("recipient_id")
    .eq("message_id", attachment.message_id)
    .eq("recipient_id", user.id)
    .single();

  const isRecipient = !!recipient;

  if (!isSender && !isRecipient) {
    return { success: false, error: "Access denied" };
  }

  // Generate signed URL
  const { data, error } = await supabase.storage
    .from("messages-attachments")
    .createSignedUrl(attachment.file_path, 3600);

  if (error || !data) {
    console.error("Error generating signed URL:", error);
    return { success: false, error: "Failed to generate download link" };
  }

  return { success: true, url: data.signedUrl };
}
