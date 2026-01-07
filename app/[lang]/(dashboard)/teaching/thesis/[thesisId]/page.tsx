import { PageHeader } from "@/components/layout/page-header";
import { createServerClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import { isTeacher } from "@/lib/auth/roles";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, Plus, Clock, FileText, Download } from "lucide-react";
import { CreateMilestoneDialog } from "./create-milestone-dialog";
import { EditMilestoneDialog } from "./edit-milestone-dialog";
import { DeleteMilestoneButton } from "./delete-milestone-button";
import { ReviewSubmissionButtons } from "./review-submission-buttons";
import { getSignedUrls } from "@/lib/supabase/signed-urls";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function getThesisDetails(thesisId: string, teacherId: string) {
  const supabase = await createServerClient();

  const { data: thesis } = await supabase
    .from("theses")
    .select(`
      *,
      topic:thesis_topics(id, title, faculty, department),
      milestones:thesis_milestones(*)
    `)
    .eq("id", thesisId)
    .eq("supervisor_id", teacherId)
    .single();

  if (!thesis) return null;

  // Fetch student profile
  const { data: student } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("id", thesis.student_id)
    .single();

  // Fetch milestone submissions with files
  const { data: submissions } = await supabase
    .from("thesis_milestone_submissions")
    .select("*")
    .eq("student_id", thesis.student_id);

  // Fetch files for each submission
  const { data: files } = await supabase
    .from("thesis_files")
    .select("*")
    .eq("thesis_id", thesisId);

  return {
    ...thesis,
    student,
    submissions: submissions || [],
    files: files || [],
  };
}

export default async function TeacherThesisDetailPage({
  params,
}: {
  params: Promise<{ thesisId: string }>;
}) {
  const { thesisId } = await params;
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

  const thesis = await getThesisDetails(thesisId, user.id);

  if (!thesis) {
    notFound();
  }

  const statusColors = {
    in_progress: "default",
    submitted: "secondary",
    defended: "default",
    archived: "secondary",
  } as const;

  const sortedMilestones = thesis.milestones?.sort((a: any, b: any) => a.order_index - b.order_index) || [];

  return (
    <>
      <PageHeader title={thesis.title} />

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="milestones">Milestones</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle>Thesis Information</CardTitle>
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
                  <p className="text-sm text-muted-foreground">Student</p>
                  <p className="font-medium">
                    {thesis.student?.full_name}
                  </p>
                  <p className="text-xs text-muted-foreground">{thesis.student?.email}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Started</p>
                  <p className="font-medium">
                    {new Date(thesis.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {thesis.final_grade && (
                <div>
                  <p className="text-sm text-muted-foreground">Final Grade</p>
                  <p className="text-2xl font-bold">{thesis.final_grade}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Thesis Metadata */}
          {(thesis.abstract || thesis.keywords || thesis.primary_lang || thesis.secondary_lang) && (
            <Card>
              <CardHeader>
                <CardTitle>Thesis Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {thesis.abstract && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Abstract</p>
                    <p className="text-sm leading-relaxed">{thesis.abstract}</p>
                  </div>
                )}

                {thesis.keywords && thesis.keywords.length > 0 && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Keywords</p>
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
                        <p className="text-sm text-muted-foreground">Primary Language</p>
                        <p className="font-medium">{thesis.primary_lang}</p>
                      </div>
                    )}
                    {thesis.secondary_lang && (
                      <div>
                        <p className="text-sm text-muted-foreground">Secondary Language</p>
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
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-semibold">Milestones</h3>
              <p className="text-sm text-muted-foreground">
                Manage thesis milestones and track student progress
              </p>
            </div>
            <CreateMilestoneDialog thesisId={thesis.id} nextOrderNum={sortedMilestones.length + 1} />
          </div>

          {sortedMilestones.length > 0 ? (
            <div className="space-y-4">
              {sortedMilestones.map((milestone: any) => {
                const isPast = milestone.due_at && new Date(milestone.due_at) < new Date();
                const submission = thesis.submissions?.find(
                  (s: any) => s.milestone_id === milestone.id
                );
                const milestoneFiles = thesis.files?.filter(
                  (f: any) => f.milestone_id === milestone.id
                );

                return (
                  <Card key={milestone.id}>
                    <CardHeader>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-3 flex-1">
                          <Clock className="h-5 w-5 mt-1 text-muted-foreground" />
                          <div className="flex-1">
                            <CardTitle className="text-base">{milestone.name}</CardTitle>
                            <div className="flex items-center gap-2 mt-1">
                              {milestone.required && (
                                <Badge variant="outline">Required</Badge>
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
                                  {submission.status === "accepted" ? "approved" : submission.status === "changes_requested" ? "changes requested" : submission.status}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="h-4 w-4" />
                          <span>
                            {milestone.due_at ? `Due: ${new Date(milestone.due_at).toLocaleDateString()}` : "No due date"}
                          </span>
                          {isPast && !submission && (
                            <Badge variant="destructive" className="ml-2">
                              Overdue
                            </Badge>
                          )}
                        </div>

                        {submission && (
                          <div className="border-t pt-4 space-y-3">
                            <div>
                              <p className="text-sm font-medium mb-1">Submission Details</p>
                              <p className="text-xs text-muted-foreground">
                                Submitted: {new Date(submission.submitted_at).toLocaleString()}
                              </p>
                              {submission.note && (
                                <p className="text-sm mt-2 p-2 bg-muted rounded">
                                  <span className="font-medium">Note:</span> {submission.note}
                                </p>
                              )}
                            </div>

                            {submission.teacher_feedback && (
                              <div className="p-3 bg-blue-50 border border-blue-200 rounded">
                                <p className="text-sm font-medium text-blue-900 mb-1">Your Feedback:</p>
                                <p className="text-sm text-blue-800">{submission.teacher_feedback}</p>
                              </div>
                            )}

                            {milestoneFiles && milestoneFiles.length > 0 && (
                              <div>
                                <p className="text-sm font-medium mb-2">Uploaded Files ({milestoneFiles.length})</p>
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

                            <ReviewSubmissionButtons
                              submissionId={submission.id}
                              thesisId={thesis.id}
                              status={submission.status}
                            />
                          </div>
                        )}

                        {!submission && (
                          <div className="flex gap-2">
                            <EditMilestoneDialog milestone={milestone} />
                            <DeleteMilestoneButton milestoneId={milestone.id} />
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <p className="text-muted-foreground mb-4">
                  No milestones yet. Create milestones to track student progress.
                </p>
                <CreateMilestoneDialog thesisId={thesis.id} nextOrderNum={1} />
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </>
  );
}
