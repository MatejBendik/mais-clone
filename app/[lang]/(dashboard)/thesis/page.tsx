import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { isTeacher, isStudent } from "@/lib/auth/roles";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, BookOpen, Calendar } from "lucide-react";
import Link from "next/link";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function getStudentThesisData(userId: string) {
  const supabase = await createServerClient();

  // Get thesis
  const { data: thesis } = await supabase
    .from("theses")
    .select(`
      *,
      topic:thesis_topics(id, title, faculty, department, degree_level),
      milestones:thesis_milestones(*)
    `)
    .eq("student_id", userId)
    .single();

  if (!thesis) return { thesis: null, supervisor: null, submissions: [] };

  // Get supervisor
  const { data: supervisor } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("id", thesis.supervisor_id)
    .single();

  // Get submissions
  const { data: submissions } = await supabase
    .from("thesis_milestone_submissions")
    .select("*")
    .eq("student_id", userId);

  return { thesis, supervisor, submissions: submissions || [] };
}

async function getAvailableTopics() {
  const supabase = await createServerClient();

  const { data: topics } = await supabase
    .from("thesis_topics")
    .select("*")
    .eq("published", true)
    .order("created_at", { ascending: false })
    .limit(6);

  return topics || [];
}

export default async function ThesisPage({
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

  const hasTeacherRole = await isTeacher(user.id);
  const hasStudentRole = await isStudent(user.id);

  // Teachers go to thesis management dashboard
  if (hasTeacherRole) {
    redirect("/teaching/thesis");
  }

  // Students without thesis see topics only
  if (!hasStudentRole) {
    redirect("/");
  }

  const { thesis, supervisor, submissions } = await getStudentThesisData(user.id);
  const availableTopics = await getAvailableTopics();

  // If no thesis, redirect to topics browsing
  if (!thesis) {
    redirect(`/${lang}/thesis/topics`);
  }

  // Calculate progress based on accepted submissions
  const completedMilestones = submissions.filter(
    (s: any) => s.status === "accepted"
  ).length;
  const totalMilestones = thesis.milestones?.length || 0;
  const progress = totalMilestones > 0 ? (completedMilestones / totalMilestones) * 100 : 0;

  const statusColors = {
    in_progress: "default",
    submitted: "secondary",
    defended: "default",
    archived: "secondary",
  } as const;

  return (
    <>
      <PageHeader title={dict.thesis.title} />

      <Tabs defaultValue="my-thesis" className="space-y-6">
        <TabsList>
          <TabsTrigger value="my-thesis">
            <FileText className="mr-2 h-4 w-4" />
            {dict.thesis.myThesis}
          </TabsTrigger>
          <TabsTrigger value="available-topics">
            <BookOpen className="mr-2 h-4 w-4" />
            {dict.thesis.availableTopics}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="my-thesis" className="space-y-6">
          {/* Thesis Overview Card */}
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle>{thesis.title}</CardTitle>
                  <CardDescription>
                    {thesis.topic?.faculty} • {thesis.topic?.department}
                  </CardDescription>
                </div>
                <Badge variant={statusColors[thesis.status as keyof typeof statusColors]}>
                  {thesis.status.replace("_", " ").toUpperCase()}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">{dict.thesis.supervisor}</p>
                  <p className="font-medium">
                    {supervisor?.first_name} {supervisor?.last_name}
                  </p>
                  <p className="text-xs text-muted-foreground">{supervisor?.email}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{dict.thesis.degreeLevel}</p>
                  <p className="font-medium">{thesis.topic?.degree_level || "N/A"}</p>
                </div>
              </div>

              {thesis.final_grade && (
                <div>
                  <p className="text-sm text-muted-foreground">{dict.thesis.finalGrade}</p>
                  <p className="text-2xl font-bold">{thesis.final_grade}</p>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{dict.thesis.progress}</span>
                  <span className="font-medium">
                    {completedMilestones}/{totalMilestones} {dict.thesis.milestonesCompleted}
                  </span>
                </div>
                <Progress value={progress} />
              </div>

              <Button asChild className="w-full">
                <Link href={`/${lang}/thesis/${thesis.id}`}>
                  <FileText className="mr-2 h-4 w-4" />
                  {dict.thesis.viewFullDetails}
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Recent Milestones */}
          <Card>
            <CardHeader>
              <CardTitle>{dict.thesis.upcomingMilestones}</CardTitle>
              <CardDescription>{dict.thesis.nextDeadlines}</CardDescription>
            </CardHeader>
            <CardContent>
              {thesis.milestones && thesis.milestones.length > 0 ? (
                <div className="space-y-3">
                  {thesis.milestones
                    .sort((a: any, b: any) => a.order_index - b.order_index)
                    .slice(0, 3)
                    .map((milestone: any) => (
                      <div
                        key={milestone.id}
                        className="flex items-center justify-between p-3 border rounded-lg"
                      >
                        <div>
                          <p className="font-medium">{milestone.name}</p>
                          <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                            <Calendar className="h-3 w-3" />
                            {milestone.due_at ? new Date(milestone.due_at).toLocaleDateString() : dict.thesis.noDueDate}
                          </p>
                        </div>
                        {milestone.required && (
                          <Badge variant="outline">{dict.thesis.required}</Badge>
                        )}
                      </div>
                    ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-4">
                  {dict.thesis.noMilestonesYet}
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="available-topics" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{dict.thesis.otherAvailableTopics}</CardTitle>
              <CardDescription>
                {dict.thesis.browseOtherTopics}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {availableTopics.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {availableTopics.map((topic) => (
                    <Card key={topic.id}>
                      <CardHeader>
                        <CardTitle className="text-base line-clamp-2">
                          {topic.title}
                        </CardTitle>
                        <CardDescription>
                          {topic.faculty} • {topic.department}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                          {topic.summary}
                        </p>
                        {topic.tags && topic.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-3">
                            {topic.tags.slice(0, 3).map((tag: string) => (
                              <Badge key={tag} variant="outline" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {dict.thesis.degree}: {topic.degree_level}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  {dict.thesis.noTopicsAvailable}
                </p>
              )}

              <div className="mt-6 text-center">
                <Button asChild variant="outline">
                  <Link href={`/${lang}/thesis/topics`}>
                    <BookOpen className="mr-2 h-4 w-4" />
                    {dict.thesis.browseTopics}
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </>
  );
}
