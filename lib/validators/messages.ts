import { z } from "zod";

export const sendMessageSchema = z.object({
  to: z.array(z.string().uuid()).min(1, "At least one recipient is required"),
  cc: z.array(z.string().uuid()).optional(),
  subject: z.string().min(1, "Subject is required").max(200, "Subject is too long"),
  body: z.string().min(1, "Message body is required").max(10000, "Message is too long"),
});

export const markReadSchema = z.object({
  message_id: z.string().uuid(),
});

export const toggleArchiveSchema = z.object({
  message_id: z.string().uuid(),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type MarkReadInput = z.infer<typeof markReadSchema>;
export type ToggleArchiveInput = z.infer<typeof toggleArchiveSchema>;
