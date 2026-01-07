import { PageHeader } from "@/components/layout/page-header";
import { createServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { isStudent } from "@/lib/auth/roles";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, Clock, CheckCircle, FileText, Download } from "lucide-react";
import { notFound } from "next/navigation";
import { SubmitMilestoneDialog } from "./submit-milestone-dialog";
import { EditMetadataForm } from "./edit-metadata-form";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function getThesisDetails(thesisId: string, userId: string) {
  const supabase = await createServerClient();

  const { data: thesis } = await supabase
    .from("theses")
    .select(`
      *,
      topic:thesis_topics(id, title, faculty, department, degree_level),
      milestones:thesis_milestones(*)
    `)
    .eq("id", thesisId)
    .eq("student_id", userId)
    .single();

  if (!thesis) return null;

  // Fetch supervisor profile separately
  const { data: supervisor } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("id", thesis.supervisor_id)
    .single();

  // Fetch milestone submissions
  const { data: submissions } = await supabase
    .from("thesis_milestone_submissions")
    .select("*")
    .eq("student_id", userId);

  // Fetch files
  const { data: files } = await supabase
    .from("thesis_files")
    .select("*")
    .eq("thesis_id", thesisId);

  return {
    ...thesis,
    supervisor,
    submissions: submissions || [],
    files: files || [],
  };
}

export default async function StudentThesisDetailPage({
  params,
}: {
  params: Promise<{ thesisId: string; lang: Locale }>;
}) {
  const { thesisId, lang } = await params;
  const dict = await getDictionary(lang);
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const hasStudentRole = await isStudent(user.id);
  if (!hasStudentRole) {
    redirect("/");
  }

  const thesis = await getThesisDetails(thesisId, user.id);

  if (!thesis) {
    notFound();
  }

  // Calculate progress - count accepted submissions
  const approvedSubmissions = thesis.submissions?.filter(
    (s: any) => s.status === "accepted"
  ).length || 0;
  const totalMilestones = thesis.milestones?.length || 0;
  const progress = totalMilestones > 0 ? (approvedSubmissions / totalMilestones) * 100 : 0;

  const statusColors = {
    in_progress: "default",
    submitted: "secondary",
    defended: "default",
    archived: "secondary",
  } as const;

  return (
    <>
      <PageHeader title={thesis.title} />

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">{dict.thesis.overview}</TabsTrigger>
          <TabsTrigger value="milestones">{dict.thesis.milestones}</TabsTrigger>
          <TabsTrigger value="settings">{dict.thesis.settings}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Thesis Overview */}
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle>{dict.thesis.thesisInformation}</CardTitle>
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
                    {thesis.supervisor?.full_name}
                  </p>
                  <p className="text-xs text-muted-foreground">{thesis.supervisor?.email}</p>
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
                    {approvedSubmissions}/{totalMilestones} {dict.thesis.milestonesCompleted}
                  </span>
                </div>
                <Progress value={progress} />
              </div>
            </CardContent>
          </Card>

          {/* Thesis Metadata */}
          {(thesis.abstract || thesis.keywords || thesis.primary_lang || thesis.secondary_lang) && (
            <Card>
              <CardHeader>
                <CardTitle>{dict.thesis.thesisDetails}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {thesis.abstract && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">{dict.thesis.abstract}</p>
                    <p className="text-sm leading-relaxed">{thesis.abstract}</p>
                  </div>
                )}

                {thesis.keywords && thesis.keywords.length > 0 && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">{dict.thesis.keywords}</p>
                    <div className="flex flex-wrap gap-2">
                      {thesis.keywords.map((keyword: string) => (
                        <Badge key={keyword} variant="secondary">
                          {keyword}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {(thesis.primary_lang || thesis.secondary_lang) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {thesis.primary_lang && (
                      <div>
                        <p className="text-sm text-muted-foreground">{dict.thesis.primaryLanguage}</p>
                        <p className="font-medium">{thesis.primary_lang}</p>
                      </div>
                    )}
                    {thesis.secondary_lang && (
                      <div>
                        <p className="text-sm text-muted-foreground">{dict.thesis.secondaryLanguage}</p>
                        <p className="font-medium">{thesis.secondary_lang}</p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="milestones" className="space-y-6">
          {/* Milestones */}
          <Card>
            <CardHeader>
              <CardTitle>{dict.thesis.milestones}</CardTitle>
              <CardDescription>{dict.thesis.trackProgress}</CardDescription>
            </CardHeader>
            <CardContent>
              {thesis.milestones && thesis.milestones.length > 0 ? (
                <div className="space-y-4">
                  {thesis.milestones
                    .sort((a: any, b: any) => a.order_index - b.order_index)
                    .map((milestone: any) => {
                      const isPast = milestone.due_at && new Date(milestone.due_at) < new Date();
                      const submission = thesis.submissions?.find(
                        (s: any) => s.milestone_id === milestone.id
                      );
                      const milestoneFiles = thesis.files?.filter(
                        (f: any) => f.milestone_id === milestone.id
                      );

                      return (
                        <div
                          key={milestone.id}
                          className="flex items-start gap-4 p-4 border rounded-lg"
                        >
                          <div className="mt-1">
                            {submission?.status === "accepted" ? (
                              <CheckCircle className="h-5 w-5 text-green-600" />
                            ) : (
                              <Clock className="h-5 w-5 text-muted-foreground" />
                            )}
                          </div>
                          <div className="flex-1 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h4 className="font-medium">{milestone.name}</h4>
                                <div className="flex items-center gap-2 mt-1">
                                  {milestone.required && (
                                    <Badge variant="outline">{dict.thesis.required}</Badge>
                                  )}
                                  {submission && (
                                    <Badge
                                      variant={
                                        submission.status === "accepted"
                                          ? "default"
                                          : submission.status === "pending"
                                          ? "secondary"
                                          : "destructive"
                                      }
                                    >
                                      {submission.status === "accepted" ? dict.thesis.approved.toLowerCase() : submission.status === "changes_requested" ? dict.thesis.changesRequested : submission.status}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Calendar className="h-4 w-4" />
                              <span>
                                {milestone.due_at ? `${dict.thesis.due}: ${new Date(milestone.due_at).toLocaleDateString()}` : dict.thesis.noDueDate}
                              </span>
                              {isPast && !submission?.status && (
                                <Badge variant="destructive" className="ml-2">
                                  {dict.thesis.overdue}
                                </Badge>
                              )}
                            </div>
                            {submission?.note && (
                              <p className="text-sm text-muted-foreground mt-2 p-2 bg-muted rounded">
                                <span className="font-medium">{dict.thesis.yourNote}:</span> {submission.note}
                              </p>
                            )}
                            
                            {submission?.teacher_feedback && (
                              <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded">
                                <p className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-1">{dict.thesis.teacherFeedback}:</p>
                                <p className="text-sm text-blue-800 dark:text-blue-200">{submission.teacher_feedback}</p>
                              </div>
                            )}
                            
                            {milestoneFiles && milestoneFiles.length > 0 && (
                              <div className="mt-3">
                                <p className="text-sm font-medium mb-2">{dict.thesis.yourFiles} ({milestoneFiles.length})</p>
                                <div className="space-y-2">
                                  {milestoneFiles.map((file: any) => (
                                    <div
                                      key={file.id}
                                      className="flex items-center justify-between p-2 bg-muted rounded text-sm"
                                    >
                                      <div className="flex items-center gap-2">
                                        <FileText className="h-4 w-4" />
                                        <span className="truncate">{file.title}</span>
                                        <span className="text-xs text-muted-foreground">
                                          ({(file.size_bytes / 1024).toFixed(1)} KB)
                                        </span>
                                      </div>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        asChild
                                      >
                                        <a
                                          href={`/api/thesis/download?path=${encodeURIComponent(file.file_path)}`}
                                          download
                                        >
                                          <Download className="h-4 w-4" />
                                        </a>
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            <SubmitMilestoneDialog
                              milestoneId={milestone.id}
                              thesisId={thesis.id}
                              milestoneName={milestone.name}
                              hasSubmission={!!submission}
                              submissionStatus={submission?.status}
                              dict={dict}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  {dict.thesis.noMilestonesDefined}
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <EditMetadataForm 
            thesis={{
              id: thesis.id,
              abstract: thesis.abstract,
              keywords: thesis.keywords,
              primary_lang: thesis.primary_lang,
              secondary_lang: thesis.secondary_lang,
            }}
            dict={dict}
          />
        </TabsContent>
      </Tabs>
    </>
  );
}
