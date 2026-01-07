import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Calendar, Clock, MapPin, User, Users } from "lucide-react";
import { DataList } from "@/components/data/data-list";
import { EmptyState } from "@/components/EmptyState";
import { TermDetailDialog } from "./term-detail-dialog";
import { AppointmentsFilter } from "./appointments-filter";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/config";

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
  teacher_name: string;
  registration_count: number;
  user_registered: boolean;
  registration_id?: string;
};

async function getStudentTerms(userId: string, filters: {
  search?: string;
  type?: string;
  status?: string;
}) {
  const supabase = await createServerClient();

  // Get enrolled offering IDs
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
    .select("*")
    .in("offering_id", offeringIds)
    .order("starts_at", { ascending: true });

  if (!terms) return [];

  // Get offerings with courses
  const { data: offerings } = await supabase
    .from("course_offerings")
    .select("id, courses!inner(code, name)")
    .in("id", offeringIds);

  // Get teacher profiles
  const offeringsData = offerings || [];
  const teacherIds = offeringsData.map((o: any) => (terms.find((t: any) => t.offering_id === o.id) as any)?.created_by).filter(Boolean);
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name")
    .in("id", teacherIds);

  // Get registrations
  const termIds = terms.map((t) => t.id);
  const { data: registrations } = await supabase
    .from("exam_registrations")
    .select("id, term_id, student_id, status")
    .in("term_id", termIds);

  // Process terms with counts
  const processedTerms: TermWithDetails[] = terms.map((term: any) => {
    const offering = offeringsData.find((o: any) => o.id === term.offering_id);
    const termRegs = registrations?.filter((r) => r.term_id === term.id) || [];
    const registrationCount = termRegs.filter((r) =>
      ["registered", "attended"].includes(r.status)
    ).length;
    const userReg = termRegs.find((r) => r.student_id === userId);
    const teacherProfile = profiles?.find((p: any) => p.id === term.created_by);

    return {
      id: term.id,
      type: term.type,
      starts_at: term.starts_at,
      duration_min: term.duration_min,
      room: term.room,
      capacity: term.capacity,
      is_open: term.is_open,
      offering_id: term.offering_id,
      course_code: offering?.courses?.code || "N/A",
      course_name: offering?.courses?.name || "Unknown Course",
      teacher_name: teacherProfile?.full_name || "Unknown Teacher",
      registration_count: registrationCount,
      user_registered: !!userReg,
      registration_id: userReg?.id,
    };
  });

  // Apply filters
  let filtered = processedTerms;

  if (filters.search) {
    const search = filters.search.toLowerCase();
    filtered = filtered.filter(
      (t) =>
        t.course_code.toLowerCase().includes(search) ||
        t.course_name.toLowerCase().includes(search)
    );
  }

  if (filters.type && filters.type !== "all") {
    filtered = filtered.filter((t) => t.type === filters.type);
  }

  if (filters.status && filters.status !== "all") {
    if (filters.status === "available") {
      filtered = filtered.filter(
        (t) => t.is_open && t.registration_count < t.capacity && !t.user_registered
      );
    } else if (filters.status === "registered") {
      filtered = filtered.filter((t) => t.user_registered);
    }
  }

  return filtered;
}

function getStatusBadge(term: TermWithDetails, dict: any) {
  if (term.user_registered) {
    return <Badge variant="default">{dict.appointments.registered}</Badge>;
  }
  if (!term.is_open) {
    return <Badge variant="secondary">{dict.appointments.closed}</Badge>;
  }
  if (term.registration_count >= term.capacity) {
    return <Badge variant="destructive">{dict.appointments.full}</Badge>;
  }
  return <Badge variant="outline">{dict.appointments.available}</Badge>;
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function AppointmentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: Locale }>;
  searchParams: Promise<{ search?: string; type?: string; status?: string }>;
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

  const searchParamsData = await searchParams;
  const appointments = await getStudentTerms(user.id, searchParamsData);

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.appointments.title}
        breadcrumbs={[
          { label: dict.common.home, href: `/${lang}` },
          { label: dict.appointments.title },
        ]}
      />

      <AppointmentsFilter search={searchParamsData.search} type={searchParamsData.type} status={searchParamsData.status} dict={dict} />

      {appointments.length === 0 ? (
        <EmptyState
          icon="calendar"
          title={dict.appointments.noAppointments}
          description={dict.appointments.adjustFilters}
        />
      ) : (
        <>
          {/* Desktop Table */}
          <Card className="hidden md:block">
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{dict.appointments.course}</TableHead>
                    <TableHead>{dict.common.subject || "Subject"}</TableHead>
                    <TableHead>{dict.common.type || "Type"}</TableHead>
                    <TableHead>{dict.appointments.date} & {dict.appointments.time}</TableHead>
                    <TableHead>{dict.appointments.location}</TableHead>
                    <TableHead>{dict.appointments.teacher}</TableHead>
                    <TableHead>{dict.appointments.capacity}</TableHead>
                    <TableHead>{dict.common.status}</TableHead>
                    <TableHead className="text-right">{dict.schedule.actions}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {appointments.map((appointment) => {
                    const isFull = appointment.registration_count >= appointment.capacity;
                    const canRegister = appointment.is_open && !isFull && !appointment.user_registered;
                    
                    return (
                      <TableRow key={appointment.id}>
                        <TableCell className="font-mono">
                          {appointment.course_code}
                        </TableCell>
                        <TableCell>{appointment.course_name}</TableCell>
                        <TableCell className="capitalize">{appointment.type}</TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <span>{formatDate(appointment.starts_at)}</span>
                            <span className="text-muted-foreground">
                              {formatTime(appointment.starts_at)} ({appointment.duration_min} min)
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>{appointment.room}</TableCell>
                        <TableCell>{appointment.teacher_name}</TableCell>
                        <TableCell>
                          {appointment.registration_count}/{appointment.capacity}
                        </TableCell>
                        <TableCell>{getStatusBadge(appointment, dict)}</TableCell>
                        <TableCell className="text-right">
                          <TermDetailDialog term={appointment} dict={dict} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Mobile List */}
          <div className="md:hidden">
            <DataList
              items={appointments.map((appointment) => ({
                id: appointment.id,
                content: (
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-sm text-muted-foreground">
                          {appointment.course_code}
                        </p>
                        <p className="font-medium">{appointment.course_name}</p>
                      </div>
                      {getStatusBadge(appointment, dict)}
                    </div>
                    <Badge variant="outline" className="capitalize">
                      {appointment.type}
                    </Badge>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        <span>{formatDate(appointment.starts_at)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        <span>
                          {formatTime(appointment.starts_at)} ({appointment.duration_min} min)
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        <span>{appointment.room}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        <span>{appointment.teacher_name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        <span>
                          {appointment.registration_count}/{appointment.capacity}
                        </span>
                      </div>
                    </div>
                    <TermDetailDialog term={appointment} dict={dict} />
                  </div>
                ),
              }))}
            />
          </div>
        </>
      )}
    </div>
  );
}
