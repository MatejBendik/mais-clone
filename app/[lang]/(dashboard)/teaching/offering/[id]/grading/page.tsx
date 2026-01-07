import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle2, XCircle, Plus, Eye, EyeOff } from "lucide-react";
import { CreateComponentDialog } from "./create-component-dialog";
import { GradingTable } from "./grading-table";
import { publishGrades } from "./actions";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function getGradingData(offeringId: string, userId: string) {
  const supabase = await createServerClient();

  // Verify ownership
  const { data: offering } = await supabase
    .from("course_offerings")
    .select("*, courses!inner(code, name), programs!inner(code)")
    .eq("id", offeringId)
    .eq("teacher_id", userId)
    .single();

  if (!offering) {
    return null;
  }

  // Get assessment components
  const { data: components } = await supabase
    .from("assessment_components")
    .select("*")
    .eq("offering_id", offeringId)
    .order("order_index", { ascending: true });

  // Get enrolled students
  const { data: enrollments, error: enrollmentsError } = await supabase
    .from("enrollments")
    .select("student_id")
    .eq("offering_id", offeringId);

  if (enrollmentsError) {
    console.error("Enrollments error:", enrollmentsError);
  }

  console.log("Enrollments found:", enrollments?.length || 0);

  // Get student profiles separately
  let studentsWithProfiles: any[] = [];
  if (enrollments && enrollments.length > 0) {
    const studentIds = enrollments.map((e: any) => e.student_id);
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, email")
      .in("id", studentIds);

    studentsWithProfiles = enrollments.map((enr: any) => ({
      student_id: enr.student_id,
      profiles: profiles?.find((p: any) => p.id === enr.student_id) || { full_name: "Unknown", email: "" },
    }));
  }

  // Get all grades for this offering
  const componentIds = (components || []).map((c) => c.id);
  let grades: any[] = [];
  
  if (componentIds.length > 0) {
    const { data: gradesData } = await supabase
      .from("component_grades")
      .select("*")
      .in("component_id", componentIds);
    grades = gradesData || [];
  }

  // Get final grades
  const { data: finalGrades } = await supabase
    .from("final_grades")
    .select("*")
    .eq("offering_id", offeringId);

  // Check if any grades are published
  const arePublished = finalGrades?.some((fg) => fg.published_at !== null) || false;

  return {
    offering,
    components: components || [],
    enrollments: studentsWithProfiles,
    grades,
    finalGrades: finalGrades || [],
    arePublished,
  };
}

async function handlePublishToggle(offeringId: string, currentlyPublished: boolean) {
  "use server";
  const result = await publishGrades(offeringId, !currentlyPublished);
  return result;
}

export default async function GradingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { id: offeringId } = await params;
  const data = await getGradingData(offeringId, user.id);

  if (!data) {
    redirect("/teaching");
  }

  const { offering, components, enrollments, grades, finalGrades, arePublished } = data;
  const courseInfo = `${(offering as any).courses.code} - ${(offering as any).courses.name}`;

  // Calculate total weight
  const totalWeight = components.reduce((sum, c) => sum + c.weight_pct, 0);
  const weightsValid = totalWeight === 100;

  return (
    <div>
            <PageHeader
        title="Grading"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Teaching", href: "/teaching" },
          { label: courseInfo, href: `/teaching/offering/${offeringId}` },
          { label: "Grading" },
        ]}
      />

      {/* Components Overview */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Assessment Components</CardTitle>
              <CardDescription>
                {components.length} component{components.length !== 1 ? "s" : ""} • Total
                weight: {totalWeight}%
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {weightsValid ? (
                <Badge className="bg-green-600">
                  <CheckCircle2 className="mr-1 h-3 w-3" />
                  Valid (100%)
                </Badge>
              ) : (
                <Badge variant="destructive">
                  <XCircle className="mr-1 h-3 w-3" />
                  Invalid ({totalWeight}%)
                </Badge>
              )}
              <CreateComponentDialog offeringId={offeringId} />
            </div>
          </div>
        </CardHeader>
        {components.length > 0 && (
          <CardContent>
            <div className="space-y-2">
              {components.map((comp: any) => (
                <div
                  key={comp.id}
                  className="flex items-center justify-between p-3 rounded-lg border"
                >
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="capitalize">
                      {comp.kind}
                    </Badge>
                    <span className="font-medium">{comp.name}</span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>{comp.weight_pct}%</span>
                    <span>Max: {comp.max_points} pts</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        )}
      </Card>

      {/* Publication Status */}
      {weightsValid && finalGrades.length > 0 && (
        <Alert className="mb-6">
          <AlertDescription className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {arePublished ? (
                <>
                  <Eye className="h-4 w-4" />
                  <span>Grades are currently published and visible to students</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-4 w-4" />
                  <span>Grades are not published. Students cannot see them yet.</span>
                </>
              )}
            </div>
            <form
              action={async () => {
                "use server";
                await publishGrades(offeringId, !arePublished);
              }}
            >
              <Button type="submit" size="sm" variant={arePublished ? "outline" : "default"}>
                {arePublished ? "Unpublish Grades" : "Publish Grades"}
              </Button>
            </form>
          </AlertDescription>
        </Alert>
      )}

      {/* Grading Table */}
      {components.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Plus className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No Components Yet</h3>
            <p className="text-muted-foreground mb-4">
              Create assessment components to start grading students.
            </p>
            <CreateComponentDialog offeringId={offeringId} triggerLabel="Create First Component" />
          </CardContent>
        </Card>
      ) : !weightsValid ? (
        <Alert variant="destructive">
          <AlertDescription>
            Component weights must sum to exactly 100% before you can enter grades. Current
            total: {totalWeight}%
          </AlertDescription>
        </Alert>
      ) : enrollments.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <h3 className="text-lg font-medium mb-2">No Students Enrolled</h3>
            <p className="text-muted-foreground">
              There are no students enrolled in this offering yet.
            </p>
          </CardContent>
        </Card>
      ) : (
        <GradingTable
          components={components}
          enrollments={enrollments}
          grades={grades}
          finalGrades={finalGrades}
        />
      )}
    </div>
  );
}
