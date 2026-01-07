import { redirect } from "next/navigation";
import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { getUserRoles } from "@/lib/auth/roles";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApplicationActions } from "./application-actions";
import { Users, Search } from "lucide-react";

type ApplicationStatus = "draft" | "submitted" | "under_review" | "accepted" | "rejected";

async function getApplications(filters: {
  year?: string;
  status?: string;
  minPoints?: number;
  maxPoints?: number;
  search?: string;
}) {
  const supabase = await createServerClient();
  
  // Get applications first
  let query = supabase
    .from("accom_applications")
    .select("*")
    .order("total_points", { ascending: false });

  // Only filter by year if explicitly provided
  if (filters.year && filters.year !== "all") {
    query = query.eq("academic_year", filters.year);
  }
  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters.minPoints !== undefined) {
    query = query.gte("total_points", filters.minPoints);
  }
  if (filters.maxPoints !== undefined) {
    query = query.lte("total_points", filters.maxPoints);
  }

  const { data: applications, error } = await query;
  
  if (error) {
    console.error("Error fetching applications:", error);
    return [];
  }
  
  if (!applications || applications.length === 0) {
    return [];
  }
  
  // Get user IDs from applications
  const userIds = applications.map((app: any) => app.user_id);
  
  // Fetch profiles separately
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .in("id", userIds);
  
  // Create a map of profiles by id
  const profilesMap = new Map(
    (profiles || []).map((profile: any) => [profile.id, profile])
  );
  
  // Merge applications with profiles
  let enrichedApplications = applications.map((app: any) => ({
    ...app,
    profiles: profilesMap.get(app.user_id) || null,
  }));

  // Client-side search filter
  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    enrichedApplications = enrichedApplications.filter((app: any) => 
      app.profiles?.full_name?.toLowerCase().includes(searchLower) ||
      app.profiles?.email?.toLowerCase().includes(searchLower) ||
      app.id.toLowerCase().includes(searchLower)
    );
  }

  return enrichedApplications;
}

async function getAcademicYears() {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("academic_years")
    .select("id, label")
    .order("id", { ascending: false });
  return (data || []) as Array<{ id: string; label: string }>;
}

function getStatusBadge(status: ApplicationStatus) {
  switch (status) {
    case "draft":
      return <Badge variant="outline">Draft</Badge>;
    case "submitted":
      return <Badge variant="secondary">Submitted</Badge>;
    case "under_review":
      return <Badge variant="default">Under Review</Badge>;
    case "accepted":
      return <Badge variant="default" className="bg-green-600">Accepted</Badge>;
    case "rejected":
      return <Badge variant="destructive">Rejected</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{
    year?: string;
    status?: string;
    minPoints?: string;
    maxPoints?: string;
    search?: string;
  }>;
}) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Check if user is admin
  const roles = await getUserRoles(user.id);
  if (!roles.includes("admin") && !roles.includes("accommodation_admin")) {
    redirect("/");
  }

  // Await searchParams (Next.js 15 requirement)
  const params = await searchParams;

  const academicYears = await getAcademicYears();
  const currentYear = params.year || academicYears[0]?.id || "2025/2026";

  const filters = {
    year: currentYear,
    status: params.status,
    minPoints: params.minPoints ? parseInt(params.minPoints) : undefined,
    maxPoints: params.maxPoints ? parseInt(params.maxPoints) : undefined,
    search: params.search,
  };

  const applications = await getApplications(filters);

  // Calculate stats
  const stats = {
    total: applications.length,
    submitted: applications.filter((a: any) => a.status === "submitted").length,
    underReview: applications.filter((a: any) => a.status === "under_review").length,
    accepted: applications.filter((a: any) => a.status === "accepted").length,
    rejected: applications.filter((a: any) => a.status === "rejected").length,
  };

  return (
    <div>
      <PageHeader
        title="Accommodation Applications"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Admin", href: "/admin" },
          { label: "Accommodation Applications" },
        ]}
      />

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-5 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total</CardDescription>
            <CardTitle className="text-3xl">{stats.total}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Submitted</CardDescription>
            <CardTitle className="text-3xl">{stats.submitted}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Under Review</CardDescription>
            <CardTitle className="text-3xl">{stats.underReview}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Accepted</CardDescription>
            <CardTitle className="text-3xl text-green-600">{stats.accepted}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Rejected</CardDescription>
            <CardTitle className="text-3xl text-destructive">{stats.rejected}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <form method="GET" className="grid gap-4 md:grid-cols-5">
            <div>
              <label className="text-sm font-medium mb-2 block">Academic Year</label>
              <Select name="year" defaultValue={currentYear}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {academicYears.map((year) => (
                    <SelectItem key={year.id} value={year.id}>
                      {year.label.replace("Academic Year ", "")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Status</label>
              <Select name="status" defaultValue={params.status || "all"}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="submitted">Submitted</SelectItem>
                  <SelectItem value="under_review">Under Review</SelectItem>
                  <SelectItem value="accepted">Accepted</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Min Points</label>
              <Input
                name="minPoints"
                type="number"
                placeholder="0"
                defaultValue={params.minPoints}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Max Points</label>
              <Input
                name="maxPoints"
                type="number"
                placeholder="200"
                defaultValue={params.maxPoints}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Search</label>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  name="search"
                  placeholder="Name or email..."
                  className="pl-8"
                  defaultValue={params.search}
                />
              </div>
            </div>
            <div className="flex items-end gap-2 md:col-span-5">
              <Button type="submit">Apply Filters</Button>
              <Button type="button" variant="outline" asChild>
                <Link href="/admin/accommodation/applications">Clear</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Applications Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Applications ({applications.length})
          </CardTitle>
          <CardDescription>
            Sorted by points (highest first)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {applications.length === 0 ? (
            <div className="text-center py-12">
              <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Applications Found</h3>
              <p className="text-muted-foreground">
                No applications match the selected filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Academic Year</TableHead>
                    <TableHead className="text-right">Points</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead>Decided</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {applications.map((app: any) => (
                    <TableRow key={app.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {app.profiles?.full_name || "Unknown"}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {app.profiles?.email}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{app.academic_year}</TableCell>
                      <TableCell className="text-right">
                        <span className="font-mono font-semibold">
                          {app.total_points}
                        </span>
                      </TableCell>
                      <TableCell>{getStatusBadge(app.status)}</TableCell>
                      <TableCell>
                        {app.submitted_at
                          ? new Date(app.submitted_at).toLocaleDateString()
                          : "-"}
                      </TableCell>
                      <TableCell>
                        {app.decided_at
                          ? new Date(app.decided_at).toLocaleDateString()
                          : "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        <ApplicationActions application={app} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
