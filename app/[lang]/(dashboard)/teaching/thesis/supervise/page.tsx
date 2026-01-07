import { PageHeader } from "@/components/layout/page-header";
import { createServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { isTeacher } from "@/lib/auth/roles";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { EmptySupervisionState } from "./empty-supervision-state";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function getSupervisedTheses(teacherId: string) {
  const supabase = await createServerClient();

  const { data: theses } = await supabase
    .from("theses")
    .select(`
      *,
      topic:thesis_topics(id, title, faculty, department),
      milestones:thesis_milestones(*)
    `)
    .eq("supervisor_id", teacherId)
    .order("created_at", { ascending: false });

  if (!theses) return [];

  // Fetch student profiles and submissions for each thesis
  const thesesWithData = await Promise.all(
    theses.map(async (thesis) => {
      const { data: student } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .eq("id", thesis.student_id)
        .single();

      const { data: submissions } = await supabase
        .from("thesis_milestone_submissions")
        .select("*")
        .eq("student_id", thesis.student_id);

      return {
        ...thesis,
        student,
        submissions: submissions || [],
      };
    })
  );

  return thesesWithData;
}

export default async function TeacherSupervisionPage() {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const hasTeacherRole = await isTeacher(user.id);
  if (!hasTeacherRole) {
    redirect("/");
  }

  const theses = await getSupervisedTheses(user.id);

  if (theses.length === 0) {
    return (
      <>
        <PageHeader title="Supervised Theses" />
        <EmptySupervisionState />
      </>
    );
  }

  const statusColors = {
    in_progress: "default",
    submitted: "secondary",
    defended: "default",
    archived: "secondary",
  } as const;

  return (
    <>
      <PageHeader title="Supervised Theses" />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {theses.map((thesis: any) => {
          const completedMilestones = thesis.submissions?.filter(
            (s: any) => s.status === "accepted"
          ).length || 0;
          const totalMilestones = thesis.milestones?.length || 0;
          const progress = totalMilestones > 0 ? (completedMilestones / totalMilestones) * 100 : 0;

          return (
            <Card key={thesis.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base line-clamp-2">
                      {thesis.title}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {thesis.student?.full_name}
                    </CardDescription>
                  </div>
                  <Badge variant={statusColors[thesis.status as keyof typeof statusColors]}>
                    {thesis.status.replace("_", " ")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-sm space-y-1">
                  <p className="text-muted-foreground">{thesis.topic?.faculty}</p>
                  <p className="text-muted-foreground">{thesis.topic?.department}</p>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-medium">
                      {completedMilestones}/{totalMilestones}
                    </span>
                  </div>
                  <Progress value={progress} />
                </div>

                <Button asChild className="w-full">
                  <Link href={`/teaching/thesis/${thesis.id}`}>
                    Manage Thesis
                  </Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}
