"use server";

/**
 * Teaching Area Actions
 * Reference: https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations
 */

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { isTeacher } from "@/lib/auth/roles";
import {
  courseOfferingSchema,
  classSectionSchema,
  classMeetingSchema,
} from "@/lib/validators/week7";

export async function createOffering(formData: FormData) {
  const supabase = await createServerClient();

  // Check authentication
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  // Check teacher permission
  const teacher = await isTeacher(user.id);
  if (!teacher) {
    return { error: "Unauthorized: Teacher access required" };
  }

  // Extract and validate data
  const courseId = formData.get("course_id") as string;
  const programId = formData.get("program_id") as string;
  const term = formData.get("term") as string;
  const academicYear = formData.get("academic_year") as string;
  const capacityStr = formData.get("capacity") as string;
  const isOpenStr = formData.get("is_open") as string;

  const capacity = capacityStr ? parseInt(capacityStr, 10) : null;
  const isOpen = isOpenStr === "true";

  const validation = courseOfferingSchema.safeParse({
    course_id: courseId,
    program_id: programId,
    term,
    academic_year: academicYear,
    capacity,
    is_open: isOpen,
  });

  if (!validation.success) {
    return {
      error: validation.error.issues[0]?.message || "Invalid input",
    };
  }

  // Insert offering with teacher_id set to current user
  const { data, error } = await supabase
    .from("course_offerings")
    .insert({
      ...validation.data,
      teacher_id: user.id,
    } as any)
    .select()
    .single();

  if (error) {
    return { error: error.message };
  }

  // Revalidate and redirect
  revalidatePath("/teaching");
  redirect(`/teaching/offering/${(data as any).id}`);
}

export async function createSection(formData: FormData) {
  const supabase = await createServerClient();

  // Check authentication
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const offeringId = formData.get("offering_id") as string;
  const sectionCode = formData.get("section_code") as string;
  const maxCapacityStr = formData.get("max_capacity") as string;

  const validation = classSectionSchema.safeParse({
    offering_id: offeringId,
    name: sectionCode, // Map section_code to name
  });

  if (!validation.success) {
    return {
      error: validation.error.issues[0]?.message || "Invalid input",
    };
  }

  // Verify ownership via RLS
  const { error } = await supabase
    .from("class_sections")
    .insert(validation.data as any);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/teaching/offering/${offeringId}`);
  return { success: true };
}

export async function createMeeting(formData: FormData) {
  const supabase = await createServerClient();

  // Check authentication
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const sectionId = formData.get("section_id") as string;
  const name = formData.get("name") as string || null;
  const dayOfWeek = parseInt(formData.get("day_of_week") as string, 10);
  const startTime = formData.get("start_time") as string;
  const endTime = formData.get("end_time") as string;
  const room = formData.get("room") as string || null;
  const offeringId = formData.get("offering_id") as string; // for revalidation

  const validation = classMeetingSchema.safeParse({
    section_id: sectionId,
    name,
    day_of_week: dayOfWeek,
    start_time: startTime,
    end_time: endTime,
    room,
  });

  if (!validation.success) {
    return {
      error: validation.error.issues[0]?.message || "Invalid input",
    };
  }

  // Check for room/time conflicts if room is provided
  if (room && room.trim() !== "") {
    const { data: conflictingMeetings } = await supabase
      .from("class_meetings")
      .select("id, start_time, end_time, section_id")
      .eq("day_of_week", dayOfWeek)
      .eq("room", room.trim());

    if (conflictingMeetings && conflictingMeetings.length > 0) {
      // Check for time overlap
      for (const existing of conflictingMeetings) {
        const existingStart = existing.start_time;
        const existingEnd = existing.end_time;
        const newStart = startTime;
        const newEnd = endTime;

        // Time overlap check: (newStart < existingEnd) AND (newEnd > existingStart)
        if (newStart < existingEnd && newEnd > existingStart) {
          return {
            error: `Room ${room} is already booked on this day from ${existingStart.slice(0, 5)} to ${existingEnd.slice(0, 5)}`,
          };
        }
      }
    }
  }

  // Insert meeting (RLS will check ownership)
  const { error } = await supabase
    .from("class_meetings")
    .insert(validation.data as any);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/teaching/offering/${offeringId}`);
  return { success: true };
}

export async function updateMeeting(formData: FormData) {
  const supabase = await createServerClient();

  // Check authentication
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const meetingId = formData.get("meeting_id") as string;
  const name = formData.get("name") as string || null;
  const dayOfWeek = parseInt(formData.get("day_of_week") as string, 10);
  const startTime = formData.get("start_time") as string;
  const endTime = formData.get("end_time") as string;
  const room = formData.get("room") as string || null;
  const offeringId = formData.get("offering_id") as string;

  if (!meetingId) {
    return { error: "Meeting ID is required" };
  }

  // Validate time format and logic
  const timeRegex = /^\d{2}:\d{2}(:\d{2})?$/;
  if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
    return { error: "Invalid time format" };
  }

  if (startTime >= endTime) {
    return { error: "Start time must be before end time" };
  }

  // Check for room/time conflicts if room is provided (excluding current meeting)
  if (room && room.trim() !== "") {
    const { data: conflictingMeetings } = await supabase
      .from("class_meetings")
      .select("id, start_time, end_time")
      .eq("day_of_week", dayOfWeek)
      .eq("room", room.trim())
      .neq("id", meetingId);

    if (conflictingMeetings && conflictingMeetings.length > 0) {
      for (const existing of conflictingMeetings) {
        const existingStart = existing.start_time;
        const existingEnd = existing.end_time;

        if (startTime < existingEnd && endTime > existingStart) {
          return {
            error: `Room ${room} is already booked on this day from ${existingStart.slice(0, 5)} to ${existingEnd.slice(0, 5)}`,
          };
        }
      }
    }
  }

  // Update meeting
  const { error } = await supabase
    .from("class_meetings")
    .update({
      name,
      day_of_week: dayOfWeek,
      start_time: startTime,
      end_time: endTime,
      room,
    } as any)
    .eq("id", meetingId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/teaching/offering/${offeringId}`);
  return { success: true };
}

export async function deleteSection(formData: FormData) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const sectionId = formData.get("section_id") as string;
  const offeringId = formData.get("offering_id") as string;

  const { error } = await supabase
    .from("class_sections")
    .delete()
    .eq("id", sectionId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/teaching/offering/${offeringId}`);
  return { success: true };
}

export async function deleteMeeting(formData: FormData) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const meetingId = formData.get("meeting_id") as string;
  const offeringId = formData.get("offering_id") as string;

  const { error } = await supabase
    .from("class_meetings")
    .delete()
    .eq("id", meetingId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/teaching/offering/${offeringId}`);
  return { success: true };
}
