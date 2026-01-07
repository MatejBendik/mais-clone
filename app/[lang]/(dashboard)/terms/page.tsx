import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, MapPin, Users, Filter } from "lucide-react";
import { TermActions } from "./term-actions";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type TermWithDetails = {
  id: string;
  type: string;
  starts_at: string;
  duration_min: number;
  room: string;
  capacity: number;
  is_open: boolean;
  offering_id: string;
  course_code: string;
  course_name: string;
  registration_count: number;
  user_registered: boolean;
};

async function getStudentTerms(userId: string, filters: {
  search?: string;
  type?: string;
  status?: string;
}) {
  const supabase = await createServerClient();

  // Get enrolled offering IDs for current semester (you can add semester filtering)
  const { data: enrollments } = await supabase
    .from("enrollments")
    .select("offering_id")
    .eq("student_id", userId);

  if (!enrollments || enrollments.length === 0) {
    return [];
  }

  const offeringIds = enrollments.map((e) => e.offering_id);

  // Get terms for enrolled offerings
  const { data: terms } = await supabase
    .from("exam_terms")
    .select(`
      *,
      course_offerings!inner(
        id,
        courses!inner(code, name)
      )
    `)
    .in("offering_id", offeringIds)
    .order("starts_at", { ascending: true });

  if (!terms) return [];

  // Get registration counts and user registrations
  const termIds = terms.map((t) => t.id);
  
  const { data: registrations } = await supabase
    .from("exam_registrations")
    .select("term_id, student_id, status")
    .in("term_id", termIds);

  // Process terms with counts
  const processedTerms: TermWithDetails[] = terms.map((term: any) => {
    const termRegs = registrations?.filter((r) => r.term_id === term.id) || [];
    const registrationCount = termRegs.filter((r) =>
      ["registered", "attended"].includes(r.status)
    ).length;
    const userRegistered = termRegs.some((r) => r.student_id === userId);

    return {
      id: term.id,
      type: term.type,
      starts_at: term.starts_at,
      duration_min: term.duration_min,
      room: term.room,
      capacity: term.capacity,
      is_open: term.is_open,
      offering_id: term.offering_id,
      course_code: term.course_offerings.courses.code,
      course_name: term.course_offerings.courses.name,
      registration_count: registrationCount,
      user_registered: userRegistered,
    };
  });

  // Apply filters
  let filtered = processedTerms;

  if (filters.search) {
    const search = filters.search.toLowerCase();
    filtered = filtered.filter(
      (t) =>
        t.course_code.toLowerCase().includes(search) ||
        t.course_name.toLowerCase().includes(search) ||
        t.room.toLowerCase().includes(search)
    );
  }

  if (filters.type && filters.type !== "all") {
    filtered = filtered.filter((t) => t.type === filters.type);
  }

  if (filters.status) {
    if (filters.status === "available") {
      filtered = filtered.filter(
        (t) => t.is_open && t.registration_count < t.capacity && !t.user_registered
      );
    } else if (filters.status === "registered") {
      filtered = filtered.filter((t) => t.user_registered);
    } else if (filters.status === "full") {
      filtered = filtered.filter((t) => t.registration_count >= t.capacity);
    } else if (filters.status === "closed") {
      filtered = filtered.filter((t) => !t.is_open);
    }
  }

  return filtered;
}

function getStatusBadge(term: TermWithDetails) {
  if (term.user_registered) {
    return <Badge className="bg-green-600">Registered</Badge>;
  }
  if (!term.is_open) {
    return <Badge variant="secondary">Closed</Badge>;
  }
  if (term.registration_count >= term.capacity) {
    return <Badge variant="destructive">Full</Badge>;
  }
  return <Badge variant="outline">Available</Badge>;
}

function formatDateTime(dateTime: string) {
  const date = new Date(dateTime);
  return {
    date: date.toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    }),
    time: date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

export default async function TermsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; type?: string; status?: string }>;
}) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const params = await searchParams;
  const terms = await getStudentTerms(user.id, params);

  return (
    <div>
            <PageHeader
        title="Exam Terms"
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Exam Terms" }]}
      />

      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="text-sm font-medium mb-2 block">Search</label>
              <Input
                placeholder="Search by course, room..."
                defaultValue={params.search}
                name="search"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Type</label>
              <Select defaultValue={params.type || "all"} name="type">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="final">Final Exam</SelectItem>
                  <SelectItem value="practical">Practical</SelectItem>
                  <SelectItem value="presentation">Presentation</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Status</label>
              <Select defaultValue={params.status || "all"} name="status">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="registered">Registered</SelectItem>
                  <SelectItem value="full">Full</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Terms List */}
      <Card>
        <CardHeader>
          <CardTitle>Available Terms</CardTitle>
          <CardDescription>
            {terms.length} term{terms.length !== 1 ? "s" : ""} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {terms.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Terms Found</h3>
              <p className="text-muted-foreground">
                No exam terms match your current filters. Try adjusting your search.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {terms.map((term) => {
                const { date, time } = formatDateTime(term.starts_at);
                return (
                  <div
                    key={term.id}
                    className="rounded-lg border p-4 space-y-3 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-lg">
                            {term.course_code} - {term.course_name}
                          </span>
                          {getStatusBadge(term)}
                          <Badge variant="outline" className="capitalize">
                            {term.type}
                          </Badge>
                        </div>
                      </div>
                      <TermActions term={term} />
                    </div>

                    <div className="grid gap-3 md:grid-cols-4 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        <span>{date}</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span>
                          {time} ({term.duration_min} min)
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <MapPin className="h-4 w-4" />
                        <span>{term.room}</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Users className="h-4 w-4" />
                        <span>
                          {term.registration_count}/{term.capacity} registered
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
