import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { isTeacher } from "@/lib/auth/roles";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus, Eye, EyeOff, Pencil, Trash2, ClipboardList } from "lucide-react";
import { CreateTopicDialog } from "./create-topic-dialog";
import { EditTopicDialog } from "./edit-topic-dialog";
import { DeleteTopicButton } from "./delete-topic-button";
import { TogglePublishButton } from "./toggle-publish-button";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface TopicWithStats {
  id: string;
  title: string;
  summary: string | null;
  faculty: string | null;
  department: string | null;
  degree_level: string | null;
  tags: string[];
  capacity: number;
  published: boolean;
  created_at: string;
  assigned_count: number;
  pending_requests: number;
}

async function getTeacherTopics(userId: string): Promise<TopicWithStats[]> {
  const supabase = await createServerClient();

  // Get topics created by this teacher
  const { data: topics } = await supabase
    .from("thesis_topics")
    .select("*")
    .eq("created_by", userId)
    .order("created_at", { ascending: false });

  if (!topics) return [];

  // For each topic, get assigned count and pending requests
  const topicsWithStats = await Promise.all(
    topics.map(async (topic) => {
      const { count: assignedCount } = await supabase
        .from("theses")
        .select("*", { count: "exact", head: true })
        .eq("topic_id", topic.id);

      const { count: pendingCount } = await supabase
        .from("thesis_assignment_requests")
        .select("*", { count: "exact", head: true })
        .eq("topic_id", topic.id)
        .eq("status", "pending");

      return {
        ...topic,
        assigned_count: assignedCount || 0,
        pending_requests: pendingCount || 0,
      };
    })
  );

  return topicsWithStats;
}

export default async function TeacherThesisTopicsPage() {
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

  const topics = await getTeacherTopics(user.id);
  const totalPendingRequests = topics.reduce((sum, topic) => sum + topic.pending_requests, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Thesis Topics"
        description="Manage thesis topics for students to request assignment"
        actions={<CreateTopicDialog />}
      />

      {totalPendingRequests > 0 && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="flex items-center justify-between py-4">
            <div>
              <p className="font-medium text-blue-900">
                You have {totalPendingRequests} pending assignment {totalPendingRequests === 1 ? 'request' : 'requests'}
              </p>
              <p className="text-sm text-blue-700">
                Review and approve student requests to assign thesis topics
              </p>
            </div>
            <Button asChild>
              <Link href="/teaching/thesis/requests">
                <ClipboardList className="mr-2 h-4 w-4" />
                Review Requests
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {topics.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground mb-4">
              No thesis topics yet. Create your first topic to get started.
            </p>
            <CreateTopicDialog />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {topics.map((topic) => (
            <Card key={topic.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-lg line-clamp-2">
                      {topic.title}
                    </CardTitle>
                    {topic.degree_level && (
                      <CardDescription className="mt-1">
                        {topic.degree_level}
                      </CardDescription>
                    )}
                  </div>
                  <Badge variant={topic.published ? "default" : "secondary"}>
                    {topic.published ? "Published" : "Draft"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {topic.summary && (
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {topic.summary}
                  </p>
                )}

                {(topic.faculty || topic.department) && (
                  <div className="text-sm space-y-1">
                    {topic.faculty && (
                      <p className="text-muted-foreground">{topic.faculty}</p>
                    )}
                    {topic.department && (
                      <p className="text-muted-foreground">{topic.department}</p>
                    )}
                  </div>
                )}

                {topic.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {topic.tags.slice(0, 3).map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                    {topic.tags.length > 3 && (
                      <Badge variant="outline" className="text-xs">
                        +{topic.tags.length - 3}
                      </Badge>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    Capacity: {topic.assigned_count}/{topic.capacity}
                  </span>
                  {topic.pending_requests > 0 && (
                    <Badge variant="destructive" className="text-xs">
                      {topic.pending_requests} pending
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <TogglePublishButton
                    topicId={topic.id}
                    currentlyPublished={topic.published}
                  />
                  <EditTopicDialog topic={topic} />
                  <DeleteTopicButton
                    topicId={topic.id}
                    hasAssignments={topic.assigned_count > 0}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
