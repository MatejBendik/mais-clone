import { z } from "zod";

export const createCertificateRequestSchema = z.object({
  type: z.enum(["study_confirmation", "accommodation_contract"]),
  language: z.enum(["en", "sk"]),
  purpose: z.string().min(1, "Purpose is required").max(500, "Purpose is too long"),
  academic_year: z.string().min(1, "Academic year is required"),
});

export const fulfillOfficialCopySchema = z.object({
  request_id: z.string().uuid(),
  notes: z.string().optional(),
});

export const updateRequestStatusSchema = z.object({
  request_id: z.string().uuid(),
  status: z.enum(["draft", "generated", "requested_official", "fulfilled", "failed"]),
  notes: z.string().optional(),
});

export type CreateCertificateRequestInput = z.infer<typeof createCertificateRequestSchema>;
export type FulfillOfficialCopyInput = z.infer<typeof fulfillOfficialCopySchema>;
export type UpdateRequestStatusInput = z.infer<typeof updateRequestStatusSchema>;
