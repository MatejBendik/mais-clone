import { PageHeader } from "@/components/layout/page-header";
import { createServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DataList } from "@/components/data/data-list";
import { ApproveRequestButton } from "./approve-request-button";
import { RejectRequestButton } from "./reject-request-button";
import { EmptyRequestsState } from "./empty-requests-state";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function getPendingRequests(teacherId: string) {
  const supabase = await createServerClient();

  // Get pending requests with topic info
  const { data: requests, error } = await supabase
    .from("thesis_assignment_requests")
    .select(`
      *,
      topic:thesis_topics!inner(id, title, faculty, department, capacity, created_by)
    `)
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching requests:", error);
    return [];
  }

  if (!requests) return [];

  // Filter by teacher and fetch student profiles
  const teacherRequests = requests.filter(
    (req) => req.topic?.created_by === teacherId
  );

  // Fetch student profiles separately
  const requestsWithStudents = await Promise.all(
    teacherRequests.map(async (request) => {
      const { data: student } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .eq("id", request.student_id)
        .single();

      return {
        ...request,
        student,
      };
    })
  );

  return requestsWithStudents;
}

export default async function TeacherRequestsPage() {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const requests = await getPendingRequests(user.id);

  if (requests.length === 0) {
    return (
      <>
        <PageHeader title="Assignment Requests" />
        <EmptyRequestsState />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Assignment Requests" />

      <div className="space-y-6">
        {requests.map((request) => {
          const student = request.student;
          const topic = request.topic;

          return (
            <Card key={request.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle>
                      {student?.first_name} {student?.last_name}
                    </CardTitle>
                    <CardDescription>{student?.email}</CardDescription>
                  </div>
                  <Badge>Pending</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-medium mb-1">Requested Topic</h4>
                  <p className="text-sm text-muted-foreground">
                    {topic?.title}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {topic?.faculty} • {topic?.department}
                  </p>
                </div>

                <div>
                  <h4 className="font-medium mb-1">Motivation</h4>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {request.motivation_text}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    Submitted {new Date(request.created_at).toLocaleDateString()} at{" "}
                    {new Date(request.created_at).toLocaleTimeString()}
                  </p>
                </div>

                <div className="flex gap-2 pt-2">
                  <ApproveRequestButton requestId={request.id} />
                  <RejectRequestButton requestId={request.id} />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}
