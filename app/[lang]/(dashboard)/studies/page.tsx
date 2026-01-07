import { redirect } from "next/navigation";
import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { GraduationCap, BookOpen, Award, TrendingUp } from "lucide-react";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// Calculate GPA from final grades
function calculateGPA(finalGrades: any[], credits: Record<string, number>) {
  const gradeScale = {
    A: 4.0,
    B: 3.0,
    C: 2.0,
    D: 1.0,
    E: 0.0,
    FX: 0.0,
  };

  let totalPoints = 0;
  let totalCredits = 0;

  finalGrades.forEach((fg) => {
    const gpa = gradeScale[fg.letter as keyof typeof gradeScale] || 0;
    const courseCredits = credits[fg.offering_id] || 0;
    totalPoints += gpa * courseCredits;
    totalCredits += courseCredits;
  });

  return totalCredits > 0 ? totalPoints / totalCredits : 0;
}

async function getStudiesData(userId: string) {
  const supabase = await createServerClient();

  // Get all enrollments
  const { data: enrollments } = await supabase
    .from("enrollments")
    .select(`
      *,
      course_offerings!inner(
        id,
        term,
        academic_year,
        courses!inner(code, name, credits, type)
      )
    `)
    .eq("student_id", userId);

  if (!enrollments || enrollments.length === 0) {
    return {
      enrollments: [],
      finalGrades: [],
      gpa: 0,
      totalCredits: 0,
      earnedCredits: 0,
      progressMap: {},
    };
  }

  const offeringIds = enrollments.map((e: any) => e.offering_id);

  // Get final grades (published only)
  const { data: finalGrades } = await supabase
    .from("final_grades")
    .select("*")
    .in("offering_id", offeringIds)
    .eq("student_id", userId)
    .not("published_at", "is", null);

  // Get components and grades for progress
  const { data: components } = await supabase
    .from("assessment_components")
    .select("id, offering_id, weight_pct")
    .in("offering_id", offeringIds);

  const { data: componentGrades } = await supabase
    .from("component_grades")
    .select("component_id")
    .eq("student_id", userId);

  // Build credits map
  const creditsMap: Record<string, number> = {};
  enrollments.forEach((e: any) => {
    creditsMap[e.offering_id] = e.course_offerings.courses.credits;
  });

  // Calculate GPA
  const gpa = calculateGPA(finalGrades || [], creditsMap);

  // Calculate credits
  const totalCredits = Object.values(creditsMap).reduce((sum, c) => sum + c, 0);
  const earnedCredits = (finalGrades || [])
    .filter((fg: any) => !["FX", "E"].includes(fg.letter))
    .reduce((sum: number, fg: any) => sum + (creditsMap[fg.offering_id] || 0), 0);

  // Calculate progress
  const progressMap: Record<string, number> = {};
  offeringIds.forEach((offeringId) => {
    const offeringComponents = (components || []).filter(
      (c: any) => c.offering_id === offeringId
    );
    const totalWeight = offeringComponents.reduce((sum: number, c: any) => sum + c.weight_pct, 0);
    const gradedWeight = offeringComponents
      .filter((c: any) =>
        componentGrades?.some((cg: any) => cg.component_id === c.id)
      )
      .reduce((sum: number, c: any) => sum + c.weight_pct, 0);
    progressMap[offeringId] = totalWeight > 0 ? (gradedWeight / totalWeight) * 100 : 0;
  });

  return {
    enrollments,
    finalGrades: finalGrades || [],
    gpa,
    totalCredits,
    earnedCredits,
    progressMap,
  };
}

function getGradeBadgeVariant(letter: string) {
  if (["A", "B"].includes(letter)) return "default";
  if (["C", "D", "E"].includes(letter)) return "secondary";
  return "destructive";
}

export default async function StudiesPage({
  params,
}: {
  params: Promise<{ lang: Locale }>;
}) {
  const { lang } = await params;
  const dict = await getDictionary(lang);
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const data = await getStudiesData(user.id);

  return (
    <div>
      <PageHeader
        title={dict.studies.title}
        breadcrumbs={[{ label: dict.common.home, href: `/${lang}` }, { label: dict.studies.title }]}
      />

      {/* KPI Cards */}
      <div className="grid gap-6 md:grid-cols-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{dict.studies.gpa}</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.gpa.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">{dict.studies.outOf} 4.00</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{dict.studies.earnedCredits}</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.earnedCredits}</div>
            <p className="text-xs text-muted-foreground">{dict.studies.of} {data.totalCredits} {dict.studies.total}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{dict.studies.enrolledCourses}</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.enrollments.length}</div>
            <p className="text-xs text-muted-foreground">{dict.studies.thisSemester}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{dict.studies.completion}</CardTitle>
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {data.totalCredits > 0
                ? Math.round((data.earnedCredits / data.totalCredits) * 100)
                : 0}
              %
            </div>
            <p className="text-xs text-muted-foreground">{dict.studies.creditsEarned}</p>
          </CardContent>
        </Card>
      </div>

      {/* Courses Table */}
      <Card>
        <CardHeader>
          <CardTitle>{dict.studies.enrolledCourses}</CardTitle>
          <CardDescription>{dict.studies.currentCourses}</CardDescription>
        </CardHeader>
        <CardContent>
          {data.enrollments.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">{dict.studies.noEnrollments}</h3>
              <p className="text-muted-foreground">
                {dict.studies.notEnrolledYet}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {data.enrollments.map((enrollment: any) => {
                const offering = enrollment.course_offerings;
                const course = offering.courses;
                const finalGrade = data.finalGrades.find(
                  (fg: any) => fg.offering_id === enrollment.offering_id
                );
                const progress = data.progressMap[enrollment.offering_id] || 0;

                return (
                  <Link
                    key={enrollment.id}
                    href={`/studies/${enrollment.offering_id}`}
                    className="block rounded-lg border p-4 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-lg">
                            {course.code} - {course.name}
                          </span>
                          <Badge variant="outline">{course.type}</Badge>
                          <Badge variant="outline">{course.credits} {dict.studies.credits}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {offering.term} {offering.academic_year}
                        </p>
                      </div>
                      {finalGrade && (
                        <Badge
                          variant={getGradeBadgeVariant(finalGrade.letter)}
                          className="text-lg px-3"
                        >
                          {finalGrade.letter}
                        </Badge>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{dict.studies.progress}</span>
                        <span className="font-medium">{Math.round(progress)}%</span>
                      </div>
                      <Progress value={progress} />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
