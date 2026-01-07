import { z } from "zod";

// =====================================================
// EXAM TERMS
// =====================================================

export const termTypeSchema = z.enum(["final", "practical", "presentation"]);

export const createTermSchema = z.object({
  offering_id: z.string().uuid(),
  type: termTypeSchema,
  starts_at: z.string().datetime(),
  duration_min: z.number().int().positive(),
  room: z.string().min(1).max(100),
  capacity: z.number().int().positive(),
  is_open: z.boolean().default(true),
  component_id: z.string().uuid().optional(),
});

export const updateTermSchema = z.object({
  id: z.string().uuid(),
  type: termTypeSchema.optional(),
  starts_at: z.string().datetime().optional(),
  duration_min: z.number().int().positive().optional(),
  room: z.string().min(1).max(100).optional(),
  capacity: z.number().int().positive().optional(),
  is_open: z.boolean().optional(),
  component_id: z.string().uuid().optional().nullable(),
});

export const deleteTermSchema = z.object({
  id: z.string().uuid(),
});

// =====================================================
// EXAM REGISTRATIONS
// =====================================================

export const registrationStatusSchema = z.enum([
  "registered",
  "attended",
  "no_show",
  "cancelled",
]);

export const registerForTermSchema = z.object({
  term_id: z.string().uuid(),
});

export const unregisterFromTermSchema = z.object({
  term_id: z.string().uuid(),
});

export const updateRegistrationStatusSchema = z.object({
  registration_id: z.string().uuid(),
  status: registrationStatusSchema,
});

// =====================================================
// ASSESSMENT COMPONENTS
// =====================================================

export const componentKindSchema = z.enum(["continuous", "final"]);

export const createComponentSchema = z.object({
  offering_id: z.string().uuid(),
  name: z.string().min(1).max(200),
  weight_pct: z.number().int().min(1).max(100),
  kind: componentKindSchema,
  max_points: z.number().int().positive(),
  order_index: z.number().int().min(0).default(0),
});

export const updateComponentSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(200).optional(),
  weight_pct: z.number().int().min(1).max(100).optional(),
  kind: componentKindSchema.optional(),
  max_points: z.number().int().positive().optional(),
  order_index: z.number().int().min(0).optional(),
});

export const deleteComponentSchema = z.object({
  id: z.string().uuid(),
});

// Validate that weights sum to 100 for an offering
export const validateComponentWeightsSchema = z.object({
  offering_id: z.string().uuid(),
});

// =====================================================
// COMPONENT GRADES
// =====================================================

export const upsertGradeSchema = z.object({
  component_id: z.string().uuid(),
  student_id: z.string().uuid(),
  points_earned: z.number().min(0),
});

export const bulkUpsertGradesSchema = z.object({
  grades: z.array(upsertGradeSchema),
});

// =====================================================
// FINAL GRADES
// =====================================================

export const publishGradesSchema = z.object({
  offering_id: z.string().uuid(),
  publish: z.boolean(),
});

// =====================================================
// MATERIALS
// =====================================================

export const createMaterialSchema = z.object({
  offering_id: z.string().uuid(),
  file_path: z.string().min(1),
  title: z.string().min(1).max(200),
  size_bytes: z.number().int().positive(),
});

export const deleteMaterialSchema = z.object({
  id: z.string().uuid(),
});

export const getMaterialSignedUrlSchema = z.object({
  material_id: z.string().uuid(),
});

// =====================================================
// TYPE EXPORTS
// =====================================================

export type TermType = z.infer<typeof termTypeSchema>;
export type CreateTermInput = z.infer<typeof createTermSchema>;
export type UpdateTermInput = z.infer<typeof updateTermSchema>;
export type RegistrationStatus = z.infer<typeof registrationStatusSchema>;
export type ComponentKind = z.infer<typeof componentKindSchema>;
export type CreateComponentInput = z.infer<typeof createComponentSchema>;
export type UpdateComponentInput = z.infer<typeof updateComponentSchema>;
export type UpsertGradeInput = z.infer<typeof upsertGradeSchema>;
export type CreateMaterialInput = z.infer<typeof createMaterialSchema>;
