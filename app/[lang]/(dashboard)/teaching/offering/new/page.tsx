/**
 * Create New Course Offering Page
 * Reference: https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations
 */

import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { isTeacher } from "@/lib/auth/roles";
import { PageHeader } from "@/components/layout/page-header";
import { CreateOfferingForm } from "./create-offering-form";

export default async function NewOfferingPage() {
  const supabase = await createServerClient();

  // Check authentication
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Check teacher permission
  const teacher = await isTeacher(user.id);
  if (!teacher) {
    redirect("/");
  }

  // Fetch available courses
  const { data: courses } = await supabase
    .from("courses")
    .select("id, code, name, credits, type")
    .order("code");

  // Fetch available programs
  const { data: programs } = await supabase
    .from("programs")
    .select("id, code, name, degree_level")
    .order("code");

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <PageHeader
        title="Create Course Offering"
        breadcrumbs={[
          { href: "/teaching", label: "Teaching" },
          { label: "New Offering" },
        ]}
      />

      <CreateOfferingForm
        courses={courses || []}
        programs={programs || []}
      />
    </div>
  );
}
