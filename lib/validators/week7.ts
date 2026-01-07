/**
 * Zod schemas for Week 7: Roles, Enrollment, Timetable
 * Reference: https://zod.dev
 */

import { z } from "zod";

// =====================================================
// Role Management Schemas
// =====================================================

export const grantRoleSchema = z.object({
  userId: z.string().uuid("Invalid user ID"),
  roleId: z.enum(['admin', 'teacher', 'student'], {
    message: "Role must be admin, teacher, or student",
  }),
});

export type GrantRoleFormData = z.infer<typeof grantRoleSchema>;

export const revokeRoleSchema = z.object({
  userId: z.string().uuid("Invalid user ID"),
  roleId: z.enum(['admin', 'teacher', 'student'], {
    message: "Role must be admin, teacher, or student",
  }),
});

export type RevokeRoleFormData = z.infer<typeof revokeRoleSchema>;

// =====================================================
// Program & Course Schemas
// =====================================================

export const programSchema = z.object({
  code: z.string().min(1, "Code is required").max(10),
  name: z.string().min(1, "Name is required").max(255),
  degree_level: z.enum(['bachelor', 'master', 'phd']),
});

export type ProgramFormData = z.infer<typeof programSchema>;

export const courseSchema = z.object({
  code: z.string().min(1, "Code is required").max(20),
  name: z.string().min(1, "Name is required").max(255),
  credits: z.number().int().min(1, "Credits must be at least 1"),
  type: z.enum(['Mandatory', 'Elective']),
});

export type CourseFormData = z.infer<typeof courseSchema>;

// =====================================================
// Course Offering Schemas
// =====================================================

export const courseOfferingSchema = z.object({
  course_id: z.string().uuid("Invalid course ID"),
  program_id: z.string().uuid("Invalid program ID"),
  term: z.enum(['Fall', 'Spring', 'Summer']),
  academic_year: z.string().regex(/^\d{4}-\d{4}$/, "Format must be YYYY-YYYY"),
  capacity: z.number().int().min(1).nullable().optional(),
  is_open: z.boolean().default(true),
});

export type CourseOfferingFormData = z.infer<typeof courseOfferingSchema>;

// =====================================================
// Enrollment Schemas
// =====================================================

export const enrollmentSchema = z.object({
  offering_id: z.string().uuid({ message: "Invalid offering ID" }),
});

export type EnrollmentInput = z.infer<typeof enrollmentSchema>;

export const unenrollmentSchema = z.object({
  enrollment_id: z.string().uuid({ message: "Invalid enrollment ID" }),
});

export type UnenrollmentInput = z.infer<typeof unenrollmentSchema>;

// =====================================================
// Class Section Schemas
// =====================================================

export const classSectionSchema = z.object({
  offering_id: z.string().uuid("Invalid offering ID"),
  name: z.string().min(1, "Section name is required").max(100),
});

export type ClassSectionFormData = z.infer<typeof classSectionSchema>;

// =====================================================
// Class Meeting Schemas
// =====================================================

export const classMeetingSchema = z.object({
  section_id: z.string().uuid("Invalid section ID"),
  name: z.string().max(100).optional().nullable(),
  day_of_week: z.number().int().min(1, "Day must be 1-7").max(7, "Day must be 1-7"),
  start_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Format must be HH:MM or HH:MM:SS"),
  end_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Format must be HH:MM or HH:MM:SS"),
  room: z.string().max(50).optional().nullable(),
}).refine((data) => {
  // Ensure start_time < end_time
  const start = data.start_time.padEnd(8, ':00');
  const end = data.end_time.padEnd(8, ':00');
  return start < end;
}, {
  message: "Start time must be before end time",
  path: ["end_time"],
});

export type ClassMeetingFormData = z.infer<typeof classMeetingSchema>;

// =====================================================
// Class Registration Schemas
// =====================================================

export const classRegistrationSchema = z.object({
  section_id: z.string().uuid("Invalid section ID"),
});

export type ClassRegistrationFormData = z.infer<typeof classRegistrationSchema>;

export const unregisterSchema = z.object({
  registration_id: z.string().uuid("Invalid registration ID"),
});

export type UnregisterFormData = z.infer<typeof unregisterSchema>;
