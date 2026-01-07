import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { ApplicationForm } from "./application-form";

async function getAcademicYears() {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("academic_years")
    .select("id, label")
    .order("id", { ascending: false });
  return (data || []) as Array<{ id: string; label: string }>;
}

async function getApplication(userId: string, academicYear: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("accom_applications")
    .select("*")
    .eq("user_id", userId)
    .eq("academic_year", academicYear)
    .single();
  return data as any;
}

async function getEvaluations(applicationId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("accom_evaluations")
    .select("*")
    .eq("application_id", applicationId);
  return (data || []) as any[];
}

async function getCriteria() {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("accom_eval_criteria")
    .select("*")
    .eq("active", true)
    .order("order_index");
  return (data || []) as any[];
}

export default async function ApplyPage({
  searchParams,
}: {
  searchParams: { year?: string };
}) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const academicYears = await getAcademicYears();
  const currentYear = searchParams.year || academicYears[0]?.id || "2025/2026";

  const application = await getApplication(user.id, currentYear);
  const criteria = await getCriteria();
  
  let evaluations: any[] = [];
  if (application) {
    evaluations = await getEvaluations(application.id);
  }

  return (
    <ApplicationForm
      academicYear={currentYear}
      academicYears={academicYears}
      application={application}
      criteria={criteria}
      evaluations={evaluations}
    />
  );
}
