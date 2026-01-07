/**
 * Server Actions for Student Schedule/Timetable
 */

"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { requireStudent } from "@/lib/auth/roles";
import { classRegistrationSchema } from "@/lib/validators/week7";

/**
 * Register for a class section
 */
export async function registerForSection(formData: FormData) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  await requireStudent(user.id);

  // Parse and validate
  const parsed = classRegistrationSchema.safeParse({
    section_id: formData.get("section_id"),
  });

  if (!parsed.success) {
    return { error: "Invalid data" };
  }

  const { section_id } = parsed.data;

  // Check if already registered
  const { data: existing } = await supabase
    .from("class_registrations")
    .select("id")
    .eq("student_id", user.id)
    .eq("section_id", section_id)
    .single();

  if (existing) {
    return { error: "Already registered for this section" };
  }

  // Get section with offering info
  const { data: sectionData, error: sectionError } = await supabase
    .from("class_sections")
    .select("id, offering_id")
    .eq("id", section_id)
    .single();

  if (sectionError || !sectionData) {
    return { error: "Section not found" };
  }

  const section = sectionData as any;

  // Check if enrolled in the offering
  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("id")
    .eq("student_id", user.id)
    .eq("offering_id", section.offering_id)
    .single();

  if (!enrollment) {
    return { error: "Must enroll in the offering first" };
  }

  // Note: Capacity checking removed since class_sections doesn't have max_capacity column
  // If you want capacity limits, add max_capacity to class_sections table

  // Check for schedule conflicts
  const { data: sectionMeetingsData } = await supabase
    .from("class_meetings")
    .select("day_of_week, start_time, end_time")
    .eq("section_id", section_id);

  const sectionMeetings = (sectionMeetingsData || []) as any[];

  if (sectionMeetings.length > 0) {
    // Get all student's registered sections
    const { data: myRegistrations } = await supabase
      .from("class_registrations")
      .select("section_id")
      .eq("student_id", user.id);

    if (myRegistrations && myRegistrations.length > 0) {
      const sectionIds = myRegistrations.map((r: any) => r.section_id);

      // Get all meetings for registered sections
      const { data: myMeetingsData } = await supabase
        .from("class_meetings")
        .select("day_of_week, start_time, end_time")
        .in("section_id", sectionIds);

      const myMeetings = (myMeetingsData || []) as any[];

      // Check for time conflicts
      for (const newMeeting of sectionMeetings) {
        for (const existingMeeting of myMeetings) {
          // Same day check
          if (newMeeting.day_of_week === existingMeeting.day_of_week) {
            // Time overlap check
            const newStart = newMeeting.start_time;
            const newEnd = newMeeting.end_time;
            const existingStart = existingMeeting.start_time;
            const existingEnd = existingMeeting.end_time;

            if (
              (newStart >= existingStart && newStart < existingEnd) ||
              (newEnd > existingStart && newEnd <= existingEnd) ||
              (newStart <= existingStart && newEnd >= existingEnd)
            ) {
              return { error: "Schedule conflict detected" };
            }
          }
        }
      }
    }
  }

  // Register
  const { error } = await supabase.from("class_registrations").insert({
    student_id: user.id,
    section_id,
  } as any);

  if (error) {
    console.error("Registration error:", error);
    return { error: "Failed to register" };
  }

  revalidatePath("/schedule");
  return { success: true };
}

/**
 * Unregister from a class section
 */
export async function unregisterFromSection(formData: FormData) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  await requireStudent(user.id);

  const registration_id = formData.get("registration_id") as string;

  if (!registration_id) {
    return { error: "Invalid data" };
  }

  // Delete registration
  const { error } = await supabase
    .from("class_registrations")
    .delete()
    .eq("id", registration_id)
    .eq("student_id", user.id);

  if (error) {
    console.error("Unregistration error:", error);
    return { error: "Failed to unregister" };
  }

  revalidatePath("/schedule");
  return { success: true };
}
