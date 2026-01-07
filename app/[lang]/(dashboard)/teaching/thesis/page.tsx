import { PageHeader } from "@/components/layout/page-header";
import { createServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { isTeacher } from "@/lib/auth/roles";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookOpen, ClipboardList, Users, FileText } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function getTeacherStats(userId: string) {
  const supabase = await createServerClient();

  // Get total topics
  const { count: topicsCount } = await supabase
    .from("thesis_topics")
    .select("*", { count: "exact", head: true })
    .eq("created_by", userId);

  // Get published topics
  const { count: publishedCount } = await supabase
    .from("thesis_topics")
    .select("*", { count: "exact", head: true })
    .eq("created_by", userId)
    .eq("published", true);

  // Get pending requests
  const { count: pendingRequests } = await supabase
    .from("thesis_assignment_requests")
    .select(`
      *,
      topic:thesis_topics!inner(created_by)
    `, { count: "exact", head: true })
    .eq("status", "pending")
    .eq("thesis_topics.created_by", userId);

  // Get active theses supervised
  const { count: activeTheses } = await supabase
    .from("theses")
    .select("*", { count: "exact", head: true })
    .eq("supervisor_id", userId)
    .eq("status", "in_progress");

  return {
    topicsCount: topicsCount || 0,
    publishedCount: publishedCount || 0,
    pendingRequests: pendingRequests || 0,
    activeTheses: activeTheses || 0,
  };
}

export default async function TeacherThesisPage() {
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

  const stats = await getTeacherStats(user.id);

  return (
    <>
      <PageHeader
        title="Thesis Management"
        description="Manage thesis topics, review requests, and supervise student theses"
      />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Topics</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.topicsCount}</div>
            <p className="text-xs text-muted-foreground">
              {stats.publishedCount} published
            </p>
          </CardContent>
        </Card>

        <Link href="/teaching/thesis/requests" className="block">
          <Card className="hover:shadow-md transition-shadow cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
              <ClipboardList className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.pendingRequests}</div>
              <p className="text-xs text-muted-foreground">
                Awaiting your review
              </p>
            </CardContent>
          </Card>
        </Link>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Theses</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeTheses}</div>
            <p className="text-xs text-muted-foreground">
              Currently supervising
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Quick Actions</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">-</div>
            <p className="text-xs text-muted-foreground">
              Available soon
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mt-6">
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle>Manage Topics</CardTitle>
            <CardDescription>
              Create, edit, and publish thesis topics for students
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <Link href="/teaching/thesis/topics">
                <BookOpen className="mr-2 h-4 w-4" />
                View Topics
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle>Review Requests</CardTitle>
            <CardDescription>
              Approve or reject student assignment requests
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full" variant={stats.pendingRequests > 0 ? "default" : "outline"}>
              <Link href="/teaching/thesis/requests">
                <ClipboardList className="mr-2 h-4 w-4" />
                {stats.pendingRequests > 0 ? `Review ${stats.pendingRequests} Requests` : 'View Requests'}
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle>Supervise Theses</CardTitle>
            <CardDescription>
              Monitor progress and review student submissions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full" variant={stats.activeTheses > 0 ? "default" : "outline"}>
              <Link href="/teaching/thesis/supervise">
                <Users className="mr-2 h-4 w-4" />
                {stats.activeTheses > 0 ? `View ${stats.activeTheses} Theses` : 'View Theses'}
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
