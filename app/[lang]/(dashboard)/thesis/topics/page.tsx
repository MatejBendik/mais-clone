import { PageHeader } from "@/components/layout/page-header";
import { createServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RequestAssignmentDialog } from "./request-assignment-dialog";
import { EmptyState } from "@/components/EmptyState";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function getPublishedTopics() {
  const supabase = await createServerClient();

  const { data: topics } = await supabase
    .from("thesis_topics")
    .select(`
      *,
      theses:theses(count)
    `)
    .eq("published", true)
    .order("created_at", { ascending: false });

  return topics || [];
}

async function getMyRequest(userId: string) {
  const supabase = await createServerClient();

  const { data: request } = await supabase
    .from("thesis_assignment_requests")
    .select("*")
    .eq("student_id", userId)
    .in("status", ["pending", "approved"])
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  return request;
}

export default async function StudentTopicsPage() {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const [topics, myRequest] = await Promise.all([
    getPublishedTopics(),
    getMyRequest(user.id),
  ]);

  if (topics.length === 0) {
    return (
      <>
        <PageHeader
          title="Thesis Topics"
          description="Browse available thesis topics"
        />
        <EmptyState
          icon="book-open"
          title="No Topics"
          description="There are currently no published thesis topics available."
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Thesis Topics"
        description="Browse available thesis topics"
      />

      {myRequest && myRequest.status === "pending" && (
        <Card className="mb-6 border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-blue-900">Request Pending Approval</CardTitle>
            <CardDescription className="text-blue-700">
              Your topic request has been submitted and is awaiting supervisor approval.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {topics.map((topic) => {
          const assignedCount = topic.theses?.[0]?.count || 0;
          const isAvailable = assignedCount < topic.capacity;
          const hasRequestedThis = myRequest?.topic_id === topic.id;

          return (
            <Card key={topic.id} className={hasRequestedThis ? "border-blue-300" : ""}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base leading-tight">
                    {topic.title}
                  </CardTitle>
                  {isAvailable ? (
                    <Badge variant="default" className="shrink-0">Available</Badge>
                  ) : (
                    <Badge variant="secondary" className="shrink-0">Full</Badge>
                  )}
                </div>
                <CardDescription>
                  {topic.faculty} • {topic.department}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground line-clamp-3">
                  {topic.summary}
                </p>

                {topic.tags && topic.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {topic.tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{topic.degree_level}</span>
                  <span>
                    {assignedCount}/{topic.capacity} assigned
                  </span>
                </div>

                <RequestAssignmentDialog
                  topic={topic}
                  disabled={!isAvailable || !!myRequest}
                  hasRequested={hasRequestedThis}
                />
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}
