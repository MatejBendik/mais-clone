import { z } from "zod";

// =====================================================
// ENUMS
// =====================================================

export const thesisStatusSchema = z.enum([
  "in_progress",
  "submitted",
  "defended",
  "archived",
]);

export const submissionStatusSchema = z.enum([
  "pending",
  "accepted",
  "changes_requested",
]);

export const reviewRoleSchema = z.enum(["leader", "opponent", "committee"]);

export const requestStatusSchema = z.enum(["pending", "approved", "rejected"]);

// =====================================================
// THESIS TOPICS
// =====================================================

export const createTopicSchema = z.object({
  title: z.string().min(3).max(500),
  summary: z.string().max(5000).optional().nullable(),
  faculty: z.string().max(200).optional().nullable(),
  department: z.string().max(200).optional().nullable(),
  degree_level: z.string().max(100).optional().nullable(),
  tags: z.array(z.string()).default([]),
  capacity: z.number().int().min(1).max(10).default(1),
  published: z.boolean().default(false),
});

export const updateTopicSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(3).max(500).optional(),
  summary: z.string().max(5000).optional().nullable(),
  faculty: z.string().max(200).optional().nullable(),
  department: z.string().max(200).optional().nullable(),
  degree_level: z.string().max(100).optional().nullable(),
  tags: z.array(z.string()).optional(),
  capacity: z.number().int().min(1).max(10).optional(),
  published: z.boolean().optional(),
});

export const deleteTopicSchema = z.object({
  id: z.string().uuid(),
});

export const publishTopicSchema = z.object({
  id: z.string().uuid(),
  published: z.boolean(),
});

// =====================================================
// THESIS ASSIGNMENT REQUESTS
// =====================================================

export const createRequestSchema = z.object({
  topic_id: z.string().uuid(),
  motivation_text: z.string().max(2000).optional().nullable(),
});

export const withdrawRequestSchema = z.object({
  request_id: z.string().uuid(),
});

export const decideRequestSchema = z.object({
  request_id: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
  note: z.string().max(1000).optional().nullable(),
});

// =====================================================
// THESES
// =====================================================

export const createThesisSchema = z.object({
  student_id: z.string().uuid(),
  topic_id: z.string().uuid().optional().nullable(),
  title: z.string().min(3).max(500),
  supervisor_id: z.string().uuid(),
  co_supervisor_id: z.string().uuid().optional().nullable(),
  opponent_id: z.string().uuid().optional().nullable(),
  abstract: z.string().max(5000).optional().nullable(),
  keywords: z.array(z.string()).default([]),
  primary_lang: z.string().max(50).optional().nullable(),
  secondary_lang: z.string().max(50).optional().nullable(),
  assigned_at: z.string().datetime().optional().nullable(),
});

export const updateThesisSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(3).max(500).optional(),
  status: thesisStatusSchema.optional(),
  co_supervisor_id: z.string().uuid().optional().nullable(),
  opponent_id: z.string().uuid().optional().nullable(),
  abstract: z.string().max(5000).optional().nullable(),
  keywords: z.array(z.string()).optional(),
  primary_lang: z.string().max(50).optional().nullable(),
  secondary_lang: z.string().max(50).optional().nullable(),
  defense_at: z.string().datetime().optional().nullable(),
});

export const setDefenseDateSchema = z.object({
  thesis_id: z.string().uuid(),
  defense_at: z.string().datetime().nullable(),
});

// =====================================================
// THESIS MILESTONES
// =====================================================

export const createMilestoneSchema = z.object({
  thesis_id: z.string().uuid(),
  name: z.string().min(3).max(200),
  order_index: z.number().int().min(0),
  due_at: z.string().datetime().optional().nullable(),
  required: z.boolean().default(true),
  weight_pct: z.number().min(0).max(100).optional().nullable(),
});

export const updateMilestoneSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(3).max(200).optional(),
  order_index: z.number().int().min(0).optional(),
  due_at: z.string().datetime().optional().nullable(),
  required: z.boolean().optional(),
  weight_pct: z.number().min(0).max(100).optional().nullable(),
});

export const deleteMilestoneSchema = z.object({
  id: z.string().uuid(),
});

// =====================================================
// THESIS MILESTONE SUBMISSIONS
// =====================================================

export const submitMilestoneSchema = z.object({
  milestone_id: z.string().uuid(),
  note: z.string().max(2000).optional().nullable(),
});

export const reviewSubmissionSchema = z.object({
  submission_id: z.string().uuid(),
  status: submissionStatusSchema,
  note: z.string().max(2000).optional().nullable(),
});

// =====================================================
// THESIS REVIEWS
// =====================================================

export const createReviewSchema = z.object({
  thesis_id: z.string().uuid(),
  role: reviewRoleSchema,
  score_pct: z.number().min(0).max(100).optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
});

export const updateReviewSchema = z.object({
  id: z.string().uuid(),
  score_pct: z.number().min(0).max(100).optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
  review_file_path: z.string().optional().nullable(),
});

// =====================================================
// THESIS GRADES
// =====================================================

export const setFinalGradeSchema = z.object({
  thesis_id: z.string().uuid(),
  final_grade_pct: z.number().min(0).max(100),
  publish: z.boolean().default(false),
});

export const publishGradeSchema = z.object({
  thesis_id: z.string().uuid(),
  published: z.boolean(),
});

// =====================================================
// FILE UPLOADS
// =====================================================

export const uploadFileMetadataSchema = z.object({
  thesis_id: z.string().uuid(),
  milestone_id: z.string().uuid().optional().nullable(),
  file_path: z.string().min(1),
  title: z.string().max(500).optional().nullable(),
  size_bytes: z.number().int().positive(),
});

export const deleteFileSchema = z.object({
  file_id: z.string().uuid(),
});

// File validation constraints
export const FILE_UPLOAD_CONSTRAINTS = {
  MAX_SIZE_MB: 50,
  ALLOWED_MIME_TYPES: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/zip",
    "text/plain",
  ],
} as const;
