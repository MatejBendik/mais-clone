/**
 * Student Enrollment Page
 * Browse and enroll in open course offerings
 */

import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { EnrollmentList } from "./enrollment-list";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/config";

export default async function EnrollmentPage({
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

  // Fetch open offerings with course and program details
  const { data: offerings } = await supabase
    .from("course_offerings")
    .select(`
      id,
      term,
      academic_year,
      capacity,
      is_open,
      courses (id, code, name, credits, type),
      programs (id, code, name, degree_level)
    `)
    .eq("is_open", true)
    .order("academic_year", { ascending: false })
    .order("term", { ascending: false });

  // Fetch user's enrollments
  const { data: userEnrollments } = await supabase
    .from("enrollments")
    .select("id, offering_id")
    .eq("student_id", user.id);

  // Get enrollment counts for each offering
  const offeringIds = offerings?.map((o: any) => o.id) || [];
  const { data: enrollmentCounts } = await supabase
    .from("enrollments")
    .select("offering_id")
    .in("offering_id", offeringIds);

  // Count enrollments per offering
  const countsMap: Record<string, number> = {};
  enrollmentCounts?.forEach((e: any) => {
    countsMap[e.offering_id] = (countsMap[e.offering_id] || 0) + 1;
  });

  return (
    <div className="space-y-6">
      <PageHeader title={dict.enrollment.title} breadcrumbs={[{ label: dict.common.home, href: `/${lang}` }, { label: dict.enrollment.title }]} />

      <p className="text-muted-foreground">
        {dict.enrollment.browseAndEnroll}
      </p>

      <EnrollmentList
        offerings={offerings || []}
        userEnrollments={userEnrollments || []}
        enrollmentCounts={countsMap}
        dict={dict}
        lang={lang}
      />
    </div>
  );
}
