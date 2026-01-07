import { z } from "zod";

// Academic year format: YYYY/YYYY
export const academicYearSchema = z.string().regex(/^\d{4}\/\d{4}$/, "Academic year must be in format YYYY/YYYY");

// Application status
export const applicationStatusSchema = z.enum(['draft', 'submitted', 'under_review', 'accepted', 'rejected']);

// Criterion types
export const criterionTypeSchema = z.enum(['boolean', 'number', 'enum']);

// Payment status and fee type  
export const paymentStatusSchema = z.enum(['posted', 'paid', 'reconciled', 'refunded']);
export const feeTypeSchema = z.enum(['monthly_fee', 'deposit', 'other']);

// ============================================
// Application Schemas
// ============================================

export const createApplicationSchema = z.object({
  academic_year: academicYearSchema,
});

export const updateApplicationSchema = z.object({
  status: applicationStatusSchema.optional(),
  notes: z.string().optional(),
});

export const submitApplicationSchema = z.object({
  applicationId: z.string().uuid(),
});

export const acceptApplicationSchema = z.object({
  applicationId: z.string().uuid(),
  notes: z.string().optional(),
});

export const rejectApplicationSchema = z.object({
  applicationId: z.string().uuid(),
  notes: z.string().optional(),
});

export const unlockApplicationSchema = z.object({
  applicationId: z.string().uuid(),
  reason: z.string().min(10, "Reason must be at least 10 characters"),
});

export const addAdminNoteSchema = z.object({
  applicationId: z.string().uuid(),
  note: z.string().min(1, "Note cannot be empty"),
});

// ============================================
// Evaluation Schemas
// ============================================

export const evaluationAnswerSchema = z.object({
  criterion_id: z.string().uuid(),
  answer_boolean: z.boolean().optional().nullable(),
  answer_number: z.number().optional().nullable(),
  answer_text: z.string().optional().nullable(),
});

export const saveEvaluationAnswersSchema = z.object({
  applicationId: z.string().uuid(),
  answers: z.array(evaluationAnswerSchema),
});

// Specific validation for criterion types
export const gpaSchema = z.number().min(1.0).max(4.0);
export const distanceSchema = z.number().min(0).max(500);

// ============================================
// Payment Schemas (MOCKED)
// ============================================

export const addPaymentSchema = z.object({
  user_id: z.string().uuid(),
  application_id: z.string().uuid().optional().nullable(),
  academic_year: academicYearSchema,
  date: z.string().datetime(),
  amount_cents: z.number().int().nonnegative(),
  currency: z.string().default('EUR'),
  bank_account: z.string().min(1, "Bank account is required"),
  variable_symbol: z.string().min(1, "Variable symbol is required"),
  description: z.string().optional().nullable(),
  fee_type: feeTypeSchema,
  status: paymentStatusSchema.default('posted'),
});

export const updatePaymentStatusSchema = z.object({
  paymentId: z.string().uuid(),
  status: paymentStatusSchema,
});

export const reconcilePaymentSchema = z.object({
  paymentId: z.string().uuid(),
});

// ============================================
// Dorm and Room Schemas
// ============================================

export const createDormSchema = z.object({
  name: z.string().min(1, "Dorm name is required"),
  code: z.string().min(1, "Dorm code is required"),
  address: z.string().min(1, "Address is required"),
  campus: z.string().optional().nullable(),
  active: z.boolean().default(true),
});

export const updateDormSchema = z.object({
  name: z.string().optional(),
  code: z.string().optional(),
  address: z.string().optional(),
  campus: z.string().optional().nullable(),
  active: z.boolean().optional(),
});

export const createRoomSchema = z.object({
  dorm_id: z.string().uuid(),
  block: z.string().optional().nullable(),
  room_number: z.string().min(1, "Room number is required"),
  floor: z.number().int().optional().nullable(),
  capacity: z.number().int().min(1).default(1),
  gender_policy: z.string().optional().nullable(),
  active: z.boolean().default(true),
});

// ============================================
// Type exports
// ============================================

export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>;
export type SubmitApplicationInput = z.infer<typeof submitApplicationSchema>;
export type AcceptApplicationInput = z.infer<typeof acceptApplicationSchema>;
export type RejectApplicationInput = z.infer<typeof rejectApplicationSchema>;
export type UnlockApplicationInput = z.infer<typeof unlockApplicationSchema>;
export type AddAdminNoteInput = z.infer<typeof addAdminNoteSchema>;

export type EvaluationAnswerInput = z.infer<typeof evaluationAnswerSchema>;
export type SaveEvaluationAnswersInput = z.infer<typeof saveEvaluationAnswersSchema>;

export type AddPaymentInput = z.infer<typeof addPaymentSchema>;
export type UpdatePaymentStatusInput = z.infer<typeof updatePaymentStatusSchema>;
export type ReconcilePaymentInput = z.infer<typeof reconcilePaymentSchema>;

export type CreateDormInput = z.infer<typeof createDormSchema>;
export type UpdateDormInput = z.infer<typeof updateDormSchema>;
export type CreateRoomInput = z.infer<typeof createRoomSchema>;
