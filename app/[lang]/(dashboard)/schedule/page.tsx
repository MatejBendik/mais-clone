/**
 * Student Schedule/Timetable Page
 * Reference: https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations
 */

import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { ScheduleView } from "./schedule-view";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/config";

export default async function SchedulePage({
  params,
}: {
  params: Promise<{ lang: Locale }>;
}) {
  const { lang } = await params;
  const dict = await getDictionary(lang);
  const supabase = await createServerClient();

  // Check authentication
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch student's class registrations with all related data
  const { data: registrations, error: registrationsError } = await supabase
    .from("class_registrations")
    .select(`
      id,
      created_at,
      section_id,
      class_sections!inner (
        id,
        name,
        offering_id,
        course_offerings (
          id,
          term,
          academic_year,
          courses (
            code,
            name,
            credits
          )
        )
      )
    `)
    .eq("student_id", user.id);

  if (registrationsError) {
    console.error("Error fetching registrations:", registrationsError);
  }

  // Now fetch meetings for the registered sections separately
  const registeredSectionIds = registrations?.map((r: any) => r.section_id) || [];
  let registrationMeetings: any[] = [];

  if (registeredSectionIds.length > 0) {
    const { data: meetingsData } = await supabase
      .from("class_meetings")
      .select("*")
      .in("section_id", registeredSectionIds);
    
    registrationMeetings = meetingsData || [];
  }

  // Merge meetings into registrations
  const enrichedRegistrations = (registrations || []).map((reg: any) => ({
    ...reg,
    class_meetings: registrationMeetings.filter((m: any) => m.section_id === reg.section_id),
  }));

  // Fetch student's enrollments to find which offerings they can register sections for
  const { data: enrollments } = await supabase
    .from("enrollments")
    .select("offering_id")
    .eq("student_id", user.id);

  const enrolledOfferingIds = enrollments?.map((e) => e.offering_id) || [];

  // Fetch available sections from enrolled offerings that have meetings
  let availableSections: any[] = [];
  let availableMeetings: any[] = [];

  if (enrolledOfferingIds.length > 0) {
    const { data: sectionsData, error: sectionsError } = await supabase
      .from("class_sections")
      .select(`
        id,
        name,
        offering_id,
        course_offerings!inner (
          id,
          term,
          academic_year,
          is_open,
          courses (
            code,
            name,
            credits
          ),
          programs (
            code,
            name
          )
        )
      `)
      .in("offering_id", enrolledOfferingIds)
      .eq("course_offerings.is_open", true);

    if (sectionsError) {
      console.error("Error fetching sections:", sectionsError);
    }

    // Filter out already registered sections
    availableSections = (sectionsData || []).filter(
      (section: any) => !registeredSectionIds.includes(section.id)
    );

    // Get meetings for available sections
    const sectionIds = availableSections?.map((s) => s.id) || [];
    
    if (sectionIds.length > 0) {
      const { data: meetingsData, error: meetingsError } = await supabase
        .from("class_meetings")
        .select("*")
        .in("section_id", sectionIds);
      
      if (meetingsError) {
        console.error("Error fetching meetings:", meetingsError);
      }
      
      availableMeetings = meetingsData || [];
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title={dict.schedule.title} />

      <ScheduleView
        registrations={enrichedRegistrations}
        availableSections={availableSections}
        availableMeetings={availableMeetings}
        dict={dict}
      />
    </div>
  );
}
