import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Download, FileText, User } from "lucide-react";
import { MaterialDownloadButton } from "./material-download-button";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function getCourseDetail(offeringId: string, userId: string) {
  const supabase = await createServerClient();

  // Check enrollment
  const { data: enrollment, error: enrollmentError } = await supabase
    .from("enrollments")
    .select("*")
    .eq("offering_id", offeringId)
    .eq("student_id", userId)
    .single();

  if (enrollmentError) {
    console.error("Enrollment error:", enrollmentError);
  }

  if (!enrollment) {
    console.log("No enrollment found for user:", userId, "offering:", offeringId);
    return null;
  }

  // Get offering with course
  const { data: offering, error: offeringError } = await supabase
    .from("course_offerings")
    .select(`
      *,
      courses!inner(code, name, credits, type, description)
    `)
    .eq("id", offeringId)
    .single();

  if (offeringError) {
    console.error("Offering error:", offeringError);
  }

  if (!offering) {
    console.log("No offering found:", offeringId);
    return null;
  }

  // Get teachers
  const { data: teachers } = await supabase
    .from("course_offerings")
    .select("teacher_id")
    .eq("id", offeringId);

  const teacherIds = teachers?.map((t: any) => t.teacher_id) || [];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, email, avatar_path")
    .in("id", teacherIds);

  // Get assessment components
  const { data: components } = await supabase
    .from("assessment_components")
    .select("*")
    .eq("offering_id", offeringId)
    .order("weight_pct", { ascending: false });

  // Get final grade first to check if grades are published
  const { data: finalGrade } = await supabase
    .from("final_grades")
    .select("*")
    .eq("offering_id", offeringId)
    .eq("student_id", userId)
    .not("published_at", "is", null)
    .single();

  // Only fetch component grades if final grade is published
  const componentIds = components?.map((c: any) => c.id) || [];
  let componentGrades = null;
  
  if (finalGrade) {
    const { data: grades } = await supabase
      .from("component_grades")
      .select("component_id, points_earned")
      .eq("student_id", userId)
      .in("component_id", componentIds);
    
    componentGrades = grades;
    console.log("Component grades found:", componentGrades);
  }

  const gradesMap = new Map(
    componentGrades?.map((cg: any) => [cg.component_id, cg.points_earned]) || []
  );

  // Get materials
  const { data: materials } = await supabase
    .from("materials")
    .select("*")
    .eq("offering_id", offeringId)
    .order("uploaded_at", { ascending: false });

  return {
    offering,
    course: offering.courses,
    teachers: profiles || [],
    components: components || [],
    gradesMap,
    finalGrade,
    materials: materials || [],
  };
}

function getGradeBadgeVariant(letter: string) {
  if (["A", "B"].includes(letter)) return "default";
  if (["C", "D", "E"].includes(letter)) return "secondary";
  return "destructive";
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ offeringId: string; lang: Locale }>;
}) {
  const { offeringId, lang } = await params;
  const dict = await getDictionary(lang);
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const data = await getCourseDetail(offeringId, user.id);

  if (!data) {
    console.error("Course detail not found. User ID:", user.id, "Offering ID:", offeringId);
    console.error("This usually means the user is not enrolled in this course offering.");
    notFound();
  }

  const { course, offering, teachers, components, gradesMap, finalGrade, materials } = data;

  return (
    <div>
      <PageHeader
        title={`${course.code} - ${course.name}`}
        breadcrumbs={[
          { label: dict.common.home, href: "/" },
          { label: dict.studies.title, href: "/studies" },
          { label: course.code },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Course Info */}
          <Card>
            <CardHeader>
              <CardTitle>{dict.studies.courseDetails}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-medium mb-1">{dict.studies.description}</h3>
                <p className="text-muted-foreground">
                  {course.description || dict.studies.noDescription}
                </p>
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="font-medium mb-1">{dict.common.type}</h3>
                  <Badge variant="outline">{course.type}</Badge>
                </div>
                <div>
                  <h3 className="font-medium mb-1">{dict.studies.credits}</h3>
                  <p className="text-muted-foreground">{course.credits}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Assessment Components */}
          <Card>
            <CardHeader>
              <CardTitle>{dict.studies.assessmentBreakdown}</CardTitle>
              <CardDescription>Grading breakdown and your scores</CardDescription>
            </CardHeader>
            <CardContent>
              {components.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">
                  {dict.studies.noComponents}
                </p>
              ) : (
                <div className="space-y-3">
                  {components.map((component: any) => {
                    const grade = gradesMap.get(component.id);
                    const hasGrade = grade !== undefined;

                    return (
                      <div
                        key={component.id}
                        className="flex items-center justify-between p-3 rounded-lg border"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{component.name}</span>
                            <Badge variant="outline">{component.kind}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {dict.studies.weight}: {component.weight_pct}% • Max Points: {component.max_points}
                          </p>
                        </div>
                        {hasGrade ? (
                          <Badge variant="secondary" className="text-lg px-3">
                            {grade}/{component.max_points}
                          </Badge>
                        ) : (
                          <Badge variant="outline">{dict.studies.notPublished}</Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Materials */}
          <Card>
            <CardHeader>
              <CardTitle>{dict.studies.courseMaterials}</CardTitle>
              <CardDescription>Course materials and resources</CardDescription>
            </CardHeader>
            <CardContent>
              {materials.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">
                  {dict.studies.noMaterials}
                </p>
              ) : (
                <div className="space-y-2">
                  {materials.map((material: any) => (
                    <div
                      key={material.id}
                      className="flex items-center justify-between p-3 rounded-lg border"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">{material.title}</p>
                          {material.description && (
                            <p className="text-sm text-muted-foreground">
                              {material.description}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">
                            Uploaded {new Date(material.uploaded_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <MaterialDownloadButton
                        materialId={material.id}
                        storagePath={material.storage_path}
                        title={material.title}
                      />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Final Grade */}
          {finalGrade && finalGrade.letter && finalGrade.percentage_score != null && (
            <Card>
              <CardHeader>
                <CardTitle>{dict.studies.finalGrade}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{dict.studies.grade}</span>
                  <Badge
                    variant={getGradeBadgeVariant(finalGrade.letter)}
                    className="text-xl px-4 py-1"
                  >
                    {finalGrade.letter}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Percentage</span>
                  <span className="font-medium">{finalGrade.percentage_score.toFixed(1)}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">GPA Points</span>
                  <span className="font-medium">{finalGrade.gpa_points.toFixed(2)}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Teachers */}
          <Card>
            <CardHeader>
              <CardTitle>{dict.studies.teachers}</CardTitle>
            </CardHeader>
            <CardContent>
              {teachers.length === 0 ? (
                <p className="text-sm text-muted-foreground">{dict.studies.noTeachers}</p>
              ) : (
                <div className="space-y-3">
                  {teachers.map((teacher: any) => (
                    <div key={teacher.id} className="flex items-start gap-3">
                      <Avatar className="h-10 w-10">
                        {teacher.avatar_path && (
                          <AvatarImage 
                            src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${teacher.avatar_path}`}
                            alt={teacher.full_name || "Teacher"}
                          />
                        )}
                        <AvatarFallback>
                          {teacher.full_name?.split(" ").map((n: string) => n[0]).join("") || <User className="h-5 w-5" />}
                        </AvatarFallback>
                      </Avatar>
                      <div className="space-y-1">
                        <p className="font-medium text-sm">{teacher.full_name}</p>
                        <p className="text-xs text-muted-foreground">{teacher.email}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
