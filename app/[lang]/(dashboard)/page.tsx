import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  BookOpen,
  MessageSquare,
  CreditCard,
  GraduationCap,
  Users,
  FileText,
  Settings,
  BookMarked,
  UserCheck,
  School,
  Home,
} from "lucide-react";
import { createServerClient, getCurrentUser } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getUserRoles, isAdmin, isTeacher, isStudent } from "@/lib/auth/roles";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function Page({
  params,
}: {
  params: Promise<{ lang: Locale }>;
}) {
  const { lang } = await params;
  const dict = await getDictionary(lang);
  
  // Use cached getCurrentUser to avoid duplicate auth calls
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createServerClient();

  const roles = await getUserRoles(user.id);
  const hasAdminRole = await isAdmin(user.id);
  const hasTeacherRole = await isTeacher(user.id);
  const hasStudentRole = await isStudent(user.id);

  // Fetch user profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, program, year")
    .eq("id", user.id)
    .single();

  // Get current academic year/semester
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const semester = month >= 8 || month <= 1 ? "Winter" : "Summer";
  const academicYear = month >= 8 ? `${year}/${year + 1}` : `${year - 1}/${year}`;

  // For users with multiple roles (e.g., teacher + admin), show combined dashboard
  if (hasAdminRole && hasTeacherRole) {
    return <CombinedTeacherAdminDashboard user={user} profile={profile} semester={semester} academicYear={academicYear} lang={lang} dict={dict} />;
  } else if (hasStudentRole) {
    return <StudentDashboard user={user} profile={profile} semester={semester} academicYear={academicYear} lang={lang} dict={dict} />;
  } else if (hasTeacherRole) {
    return <TeacherDashboard user={user} profile={profile} semester={semester} academicYear={academicYear} lang={lang} dict={dict} />;
  } else if (hasAdminRole) {
    return <AdminDashboard user={user} profile={profile} semester={semester} academicYear={academicYear} lang={lang} dict={dict} />;
  }

  // Fallback
  return (
    <section>
      <PageHeader title={dict.navigation.dashboard} />
      <Alert>
        <AlertTitle>{dict.dashboard.welcome}</AlertTitle>
        <AlertDescription>
          Your dashboard is being set up. Please contact support if this message persists.
        </AlertDescription>
      </Alert>
    </section>
  );
}

async function StudentDashboard({
  user,
  profile,
  semester,
  academicYear,
  lang,
  dict,
}: {
  user: any;
  profile: any;
  semester: string;
  academicYear: string;
  lang: Locale;
  dict: any;
}) {
  const supabase = await createServerClient();

  // Fetch upcoming exam terms
  const { data: examTermsData, error: examTermsError } = await supabase
    .from("exam_terms")
    .select(`
      id,
      starts_at,
      duration_min,
      room,
      capacity,
      type,
      course_offering:course_offerings(
        course:courses(code, name)
      )
    `)
    .gte("starts_at", new Date().toISOString())
    .order("starts_at", { ascending: true })
    .limit(5);

  if (examTermsError) {
    console.error("Error fetching exam terms:", examTermsError);
  }

  console.log("Exam Terms Debug:", {
    rawDataCount: examTermsData?.length || 0,
    rawData: examTermsData,
  });

  // Transform exam terms to match the expected format
  const examTerms = examTermsData?.map(term => {
    const startDate = new Date(term.starts_at);
    const endDate = new Date(startDate.getTime() + term.duration_min * 60000);
    
    return {
      id: term.id,
      exam_date: startDate.toISOString().split('T')[0],
      start_time: startDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
      end_time: endDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
      location: term.room || 'TBA',
      max_capacity: term.capacity,
      type: term.type,
      course_offering: term.course_offering,
    };
  }) || [];

  // Fetch student enrollments
  const { data: enrollments, error: enrollmentsError } = await supabase
    .from("enrollments")
    .select(`
      id,
      offering_id,
      course_offering:course_offerings(
        id,
        course:courses(id, code, name, credits)
      )
    `)
    .eq("student_id", user.id);

  if (enrollmentsError) {
    console.error("Error fetching enrollments:", enrollmentsError);
  }

  const activeEnrollments = enrollments || [];

  // Fetch student thesis
  const { data: thesis, error: thesisError } = await supabase
    .from("theses")
    .select(`
      id,
      title,
      status,
      supervisor_id
    `)
    .eq("student_id", user.id)
    .maybeSingle();

  // Log any errors for debugging
  if (thesisError) {
    console.error("Error fetching thesis:", thesisError);
  }

  // Fetch supervisor data if thesis exists
  let supervisor = null;
  if (thesis && thesis.supervisor_id) {
    const { data: supervisorData } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", thesis.supervisor_id)
      .single();
    supervisor = supervisorData;
  }

  console.log("Student Dashboard Data:", {
    userId: user.id,
    examTermsCount: examTerms?.length || 0,
    enrollmentsCount: activeEnrollments.length,
    hasThesis: !!thesis,
  });

  const quickActions = [
    {
      href: `/${lang}/enrollment`,
      icon: BookOpen,
      label: dict.dashboard.enrollCourses,
      description: dict.dashboard.browseAndEnroll,
      color: "bg-blue-500",
    },
    {
      href: `/${lang}/schedule`,
      icon: Clock,
      label: dict.dashboard.viewSchedule,
      description: dict.dashboard.checkTimetable,
      color: "bg-green-500",
    },
    {
      href: `/${lang}/certificates`,
      icon: CreditCard,
      label: dict.certificates.title,
      description: dict.common.generate + " " + dict.common.browse.toLowerCase(),
      color: "bg-purple-500",
    },
    {
      href: `/${lang}/thesis`,
      icon: GraduationCap,
      label: dict.thesis.title,
      description: dict.dashboard.manageThesis,
      color: "bg-orange-500",
    },
  ];

  return (
    <section>
      <PageHeader
        title={`${dict.dashboard.welcome}, ${profile?.full_name || dict.navigation.dashboard}`}
        breadcrumbs={[{ label: dict.common.home }]}
        meta={
          <div className="flex items-center gap-2">
            <Badge variant="outline">{semester} {academicYear.split("/")[0]}</Badge>
            <span>•</span>
            <span>{dict.enrollment.academic_year} {academicYear}</span>
          </div>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Upcoming Exams */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-2 text-base font-medium">
              <CalendarIcon className="h-5 w-5" />
              {dict.dashboard.upcomingExams}
            </div>
          </CardHeader>
          <CardContent>
            {examTerms && examTerms.length > 0 ? (
              <div className="space-y-4">
                {examTerms.map((term: any) => (
                  <div
                    key={term.id}
                    className="flex flex-col gap-3 rounded-lg border p-3 transition-colors hover:bg-muted sm:flex-row sm:items-start"
                  >
                    <div className="flex-1">
                      <div className="mb-1 flex items-start gap-2">
                        <Badge variant="destructive">{dict.appointments.examTerms}</Badge>
                        <span className="text-muted-foreground">
                          {term.course_offering?.course?.code}
                        </span>
                      </div>
                      <p className="mb-2">{term.course_offering?.course?.name}</p>
                      <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <CalendarIcon className="h-4 w-4" />
                          {new Date(term.exam_date).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {term.start_time}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="h-4 w-4" />
                          {term.location}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
                <Button asChild variant="outline" className="w-full">
                  <Link href={`/${lang}/terms`}>{dict.dashboard.viewAll}</Link>
                </Button>
              </div>
            ) : (
              <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
                {dict.dashboard.noExams}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <div className="text-base font-medium">{dict.dashboard.quickActions}</div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map((qa) => {
                const Icon = qa.icon;
                return (
                  <Link
                    key={qa.label}
                    href={qa.href}
                    className="rounded-lg border p-4 transition-colors hover:bg-muted"
                  >
                    <div className="mb-2 flex flex-col items-center gap-2">
                      <div className={`${qa.color} rounded-full p-3`}>
                        <Icon className="h-5 w-5 text-white" />
                      </div>
                      <div className="text-center">
                        <p className="font-medium text-sm">{qa.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {qa.description}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Current Enrollments */}
        <Card>
          <CardHeader>
            <CardTitle>{dict.dashboard.enrolledCourses}</CardTitle>
          </CardHeader>
          <CardContent>
            {activeEnrollments && activeEnrollments.length > 0 ? (
              <div className="space-y-3">
                {activeEnrollments.slice(0, 5).map((enrollment: any) => (
                  <Link
                    key={enrollment.id}
                    href={`/${lang}/studies/${enrollment.offering_id}`}
                    className="block rounded-lg border p-3 hover:bg-muted transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium">
                          {enrollment.course_offering?.course?.name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {enrollment.course_offering?.course?.code} • {enrollment.course_offering?.course?.credits} {dict.enrollment.credits.toLowerCase()}
                        </p>
                      </div>
                      <Badge variant="outline">{enrollment.course_offering?.course?.credits} cr</Badge>
                    </div>
                  </Link>
                ))}
                {activeEnrollments.length > 5 && (
                  <Button asChild variant="outline" className="w-full">
                    <Link href={`/${lang}/studies`}>{dict.dashboard.viewAll}</Link>
                  </Button>
                )}
              </div>
            ) : (
              <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
                {dict.dashboard.noCourses}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Thesis Status */}
        <Card>
          <CardHeader>
            <CardTitle>{dict.dashboard.myThesis}</CardTitle>
          </CardHeader>
          <CardContent>
            {thesis ? (
              <Link
                href={`/${lang}/thesis/${thesis.id}`}
                className="block rounded-lg border p-4 hover:bg-muted transition-colors"
              >
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-medium">{thesis.title}</h4>
                  <Badge>
                    {thesis.status.replace("_", " ")}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {dict.thesis.supervisor}: {supervisor?.full_name || "N/A"}
                </p>
              </Link>
            ) : (
              <div className="space-y-4">
                <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
                  {dict.dashboard.noThesis}
                </div>
                <Button asChild variant="outline" className="w-full">
                  <Link href={`/${lang}/thesis/topics`}>{dict.common.browse} {dict.thesis.topics}</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

async function TeacherDashboard({
  user,
  profile,
  semester,
  academicYear,
  lang,
  dict,
}: {
  user: any;
  profile: any;
  semester: string;
  academicYear: string;
  lang: Locale;
  dict: any;
}) {
  const supabase = await createServerClient();

  // Fetch courses taught
  const { data: courseOfferings } = await supabase
    .from("course_offerings")
    .select(`
      id,
      course:courses(id, code, name, credits)
    `)
    .eq("teacher_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  // Fetch supervised theses
  const { data: theses, error: thesesError } = await supabase
    .from("theses")
    .select(`
      id,
      title,
      status,
      student_id
    `)
    .eq("supervisor_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  if (thesesError) {
    console.error("Error fetching theses:", thesesError);
  }

  // Enrich theses with student data
  let enrichedTheses: any[] = [];
  if (theses && theses.length > 0) {
    for (const thesis of theses) {
      const { data: student } = await supabase
        .from("profiles")
        .select("id, full_name")
        .eq("id", thesis.student_id)
        .single();

      enrichedTheses.push({
        ...thesis,
        student,
      });
    }
  }

  // Fetch pending thesis requests
  const { data: requests, error: requestsError } = await supabase
    .from("thesis_assignment_requests")
    .select(`
      id,
      created_at,
      student_id,
      topic_id
    `)
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (requestsError) {
    console.error("Error fetching requests:", requestsError);
  }

  // Fetch related data for requests
  let enrichedRequests: any[] = [];
  if (requests && requests.length > 0) {
    for (const request of requests) {
      const { data: topic } = await supabase
        .from("thesis_topics")
        .select("id, title")
        .eq("id", request.topic_id)
        .single();

      const { data: student } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", request.student_id)
        .single();

      enrichedRequests.push({
        ...request,
        topic,
        student,
      });
    }
  }

  console.log("Teacher Dashboard Data:", {
    userId: user.id,
    courseOfferingsCount: courseOfferings?.length || 0,
    thesesCount: enrichedTheses.length,
    requestsCount: enrichedRequests.length,
  });

  const teacherActions = [
    {
      href: `/${lang}/teaching`,
      icon: BookMarked,
      label: dict.teaching.myCourses,
      description: dict.teaching.manageCourses,
      color: "bg-blue-500",
    },
    {
      href: `/${lang}/teaching/thesis`,
      icon: GraduationCap,
      label: dict.teaching.thesis,
      description: dict.teaching.superviseStudents,
      color: "bg-purple-500",
    },
    {
      href: `/${lang}/teaching/grading`,
      icon: FileText,
      label: dict.teaching.grading,
      description: dict.teaching.gradeSubmissions,
      color: "bg-green-500",
    },
    {
      href: `/${lang}/schedule`,
      icon: Clock,
      label: dict.schedule.title,
      description: dict.teaching.viewTimetable,
      color: "bg-orange-500",
    },
  ];

  return (
    <section>
      <PageHeader
        title={`${dict.dashboard.welcome}, ${profile?.full_name || dict.teaching.title}`}
        breadcrumbs={[{ label: dict.common.home }]}
        meta={
          <div className="flex items-center gap-2">
            <Badge variant="outline">{dict.teaching.teacherDashboard}</Badge>
            <span>•</span>
            <span>{semester} {academicYear}</span>
          </div>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Pending Thesis Requests */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-2 text-base font-medium">
              <UserCheck className="h-5 w-5" />
              Pending Thesis Requests
            </div>
          </CardHeader>
          <CardContent>
            {enrichedRequests && enrichedRequests.length > 0 ? (
              <div className="space-y-4">
                {enrichedRequests.slice(0, 3).map((request: any) => (
                  <Link
                    key={request.id}
                    href="/teaching/thesis/requests"
                    className="flex flex-col gap-3 rounded-lg border p-3 transition-colors hover:bg-muted cursor-pointer block"
                  >
                    <div className="flex-1">
                      <div className="mb-1 flex items-start gap-2">
                        <Badge variant="secondary">Pending</Badge>
                      </div>
                      <p className="mb-2 font-medium">{request.topic?.title}</p>
                      <p className="text-sm text-muted-foreground">
                        Student: {request.student?.full_name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(request.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </Link>
                ))}
                <Button asChild variant="outline" className="w-full">
                  <Link href="/teaching/thesis/requests">Review All Requests</Link>
                </Button>
              </div>
            ) : (
              <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
                No pending requests
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <div className="text-base font-medium">Quick Actions</div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {teacherActions.map((qa) => {
                const Icon = qa.icon;
                return (
                  <Link
                    key={qa.label}
                    href={qa.href}
                    className="rounded-lg border p-4 transition-colors hover:bg-muted"
                  >
                    <div className="mb-2 flex flex-col items-center gap-2">
                      <div className={`${qa.color} rounded-full p-3`}>
                        <Icon className="h-5 w-5 text-white" />
                      </div>
                      <div className="text-center">
                        <p className="font-medium text-sm">{qa.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {qa.description}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Teaching Courses */}
        <Card>
          <CardHeader>
            <CardTitle>My Courses</CardTitle>
          </CardHeader>
          <CardContent>
            {courseOfferings && courseOfferings.length > 0 ? (
              <div className="space-y-3">
                {courseOfferings.map((offering: any) => (
                  <Link
                    key={offering.id}
                    href={`/teaching/offering/${offering.id}`}
                    className="block rounded-lg border p-3 hover:bg-muted transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium">
                          {offering.course?.name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {offering.course?.code}
                        </p>
                      </div>
                      <Badge variant="outline">{offering.course?.credits} cr</Badge>
                    </div>
                  </Link>
                ))}
                <Button asChild variant="outline" className="w-full">
                  <Link href="/teaching">View All Courses</Link>
                </Button>
              </div>
            ) : (
              <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
                No courses assigned
              </div>
            )}
          </CardContent>
        </Card>

        {/* Supervised Theses */}
        <Card>
          <CardHeader>
            <CardTitle>Supervised Theses</CardTitle>
          </CardHeader>
          <CardContent>
            {enrichedTheses && enrichedTheses.length > 0 ? (
              <div className="space-y-3">
                {enrichedTheses.map((thesis: any) => (
                  <Link
                    key={thesis.id}
                    href={`/teaching/thesis/${thesis.id}`}
                    className="block rounded-lg border p-3 hover:bg-muted transition-colors"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <p className="font-medium">{thesis.title}</p>
                      <Badge variant="outline">
                        {thesis.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Student: {thesis.student?.full_name}
                    </p>
                  </Link>
                ))}
                <Button asChild variant="outline" className="w-full">
                  <Link href="/teaching/thesis/supervise">View All Theses</Link>
                </Button>
              </div>
            ) : (
              <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
                No supervised theses
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

async function AdminDashboard({
  user,
  profile,
  semester,
  academicYear,
  lang,
  dict,
}: {
  user: any;
  profile: any;
  semester: string;
  academicYear: string;
  lang: Locale;
  dict: any;
}) {
  const supabase = await createServerClient();

  // Fetch user statistics
  const { data: studentRoles } = await supabase
    .from("user_roles")
    .select("user_id")
    .eq("role_id", "student");
  const studentCount = studentRoles?.length || 0;

  const { data: teacherRoles } = await supabase
    .from("user_roles")
    .select("user_id")
    .eq("role_id", "teacher");
  const teacherCount = teacherRoles?.length || 0;

  const { count: courseCount } = await supabase
    .from("courses")
    .select("*", { count: "exact", head: true });

  const { count: thesisCount } = await supabase
    .from("theses")
    .select("*", { count: "exact", head: true });

  const adminActions = [
    {
      href: "/admin/users",
      icon: Users,
      label: "User Management",
      description: "Manage users",
      color: "bg-blue-500",
    },
    {
      href: "/admin/accommodation/applications",
      icon: Home,
      label: "Accommodation Management",
      description: "Review applications",
      color: "bg-purple-500",
    },
    {
      href: "/admin/accommodation/payments",
      icon: CreditCard,
      label: "Payments",
      description: "Manage payments",
      color: "bg-green-500",
    },
    {
      href: "/admin/certificates/requests",
      icon: FileText,
      label: "Certificate Requests",
      description: "Fulfill certificates",
      color: "bg-orange-500",
    },
  ];

  const stats = [
    { label: "Students", value: studentCount || 0, icon: Users, color: "text-blue-500" },
    { label: "Teachers", value: teacherCount || 0, icon: School, color: "text-purple-500" },
    { label: "Courses", value: courseCount || 0, icon: BookOpen, color: "text-green-500" },
    { label: "Theses", value: thesisCount || 0, icon: GraduationCap, color: "text-orange-500" },
  ];

  return (
    <section>
      <PageHeader
        title={`Welcome, ${profile?.full_name || "Admin"}`}
        breadcrumbs={[{ label: "Home" }]}
        meta={
          <div className="flex items-center gap-2">
            <Badge variant="destructive">Admin Dashboard</Badge>
            <span>•</span>
            <span>{semester} {academicYear}</span>
          </div>
        }
      />

      {/* Statistics Overview */}
      <div className="mb-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-3xl font-bold">{stat.value}</p>
                  </div>
                  <Icon className={`h-8 w-8 ${stat.color}`} />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Quick Actions */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Admin Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              {adminActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.label}
                    href={action.href}
                    className="rounded-lg border p-4 transition-colors hover:bg-muted"
                  >
                    <div className="flex items-start gap-3">
                      <div className={`${action.color} rounded-full p-3`}>
                        <Icon className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="font-medium">{action.label}</p>
                        <p className="text-sm text-muted-foreground">
                          {action.description}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* System Info */}
        <Card>
          <CardHeader>
            <CardTitle>System Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Status</span>
                <Badge variant="outline" className="bg-green-50 text-green-700">
                  Operational
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Academic Year</span>
                <span className="text-sm font-medium">{academicYear}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Current Semester</span>
                <span className="text-sm font-medium">{semester}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

async function CombinedTeacherAdminDashboard({
  user,
  profile,
  semester,
  academicYear,
  lang,
  dict,
}: {
  user: any;
  profile: any;
  semester: string;
  academicYear: string;
  lang: Locale;
  dict: any;
}) {
  const supabase = await createServerClient();

  // Fetch teacher data
  const { data: courseOfferings } = await supabase
    .from("course_offerings")
    .select(`
      id,
      course:courses(id, code, name, credits)
    `)
    .eq("teacher_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  const { data: thesesData } = await supabase
    .from("theses")
    .select(`
      id,
      title,
      status,
      student_id
    `)
    .eq("supervisor_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  // Fetch student data for each thesis
  const theses = [];
  if (thesesData) {
    for (const thesis of thesesData) {
      const { data: student } = await supabase
        .from("profiles")
        .select("id, full_name")
        .eq("id", thesis.student_id)
        .single();
      theses.push({ ...thesis, student });
    }
  }

  const { data: requests } = await supabase
    .from("thesis_assignment_requests")
    .select(`
      id,
      created_at,
      student_id,
      topic_id
    `)
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  let enrichedRequests: any[] = [];
  if (requests && requests.length > 0) {
    for (const request of requests) {
      const { data: topic } = await supabase
        .from("thesis_topics")
        .select("id, title")
        .eq("id", request.topic_id)
        .single();

      const { data: student } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", request.student_id)
        .single();

      enrichedRequests.push({
        ...request,
        topic,
        student,
      });
    }
  }

  // Fetch admin statistics
  const { data: studentRoles } = await supabase
    .from("user_roles")
    .select("user_id")
    .eq("role_id", "student");
  const studentCount = studentRoles?.length || 0;

  const { data: teacherRoles } = await supabase
    .from("user_roles")
    .select("user_id")
    .eq("role_id", "teacher");
  const teacherCount = teacherRoles?.length || 0;

  const { count: courseCount } = await supabase
    .from("courses")
    .select("*", { count: "exact", head: true });

  const { count: thesisCount } = await supabase
    .from("theses")
    .select("*", { count: "exact", head: true });

  const stats = [
    { label: "Students", value: studentCount || 0, icon: Users, color: "text-blue-500" },
    { label: "Teachers", value: teacherCount || 0, icon: School, color: "text-purple-500" },
    { label: "Courses", value: courseCount || 0, icon: BookOpen, color: "text-green-500" },
    { label: "Theses", value: thesisCount || 0, icon: GraduationCap, color: "text-orange-500" },
  ];

  const quickActions = [
    {
      href: "/teaching",
      icon: BookMarked,
      label: "My Courses",
      description: "Manage courses",
      color: "bg-blue-500",
    },
    {
      href: "/teaching/thesis",
      icon: GraduationCap,
      label: "Thesis Supervision",
      description: "Supervise students",
      color: "bg-purple-500",
    },
    {
      href: "/admin/users",
      icon: Users,
      label: "User Management",
      description: "Manage users",
      color: "bg-green-500",
    },
    {
      href: "/admin",
      icon: Settings,
      label: "Admin Panel",
      description: "System settings",
      color: "bg-orange-500",
    },
  ];

  return (
    <section>
      <PageHeader
        title={`Welcome, ${profile?.full_name || "Teacher & Admin"}`}
        breadcrumbs={[{ label: "Home" }]}
        meta={
          <div className="flex items-center gap-2">
            <Badge variant="destructive">Admin</Badge>
            <Badge variant="outline">Teacher</Badge>
            <span>•</span>
            <span>{semester} {academicYear}</span>
          </div>
        }
      />

      {/* Statistics Overview */}
      <div className="mb-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-3xl font-bold">{stat.value}</p>
                  </div>
                  <Icon className={`h-8 w-8 ${stat.color}`} />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Pending Thesis Requests */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-2 text-base font-medium">
              <UserCheck className="h-5 w-5" />
              Pending Thesis Requests
            </div>
          </CardHeader>
          <CardContent>
            {enrichedRequests && enrichedRequests.length > 0 ? (
              <div className="space-y-4">
                {enrichedRequests.slice(0, 3).map((request: any) => (
                  <Link
                    key={request.id}
                    href="/teaching/thesis/requests"
                    className="flex flex-col gap-3 rounded-lg border p-3 transition-colors hover:bg-muted cursor-pointer block"
                  >
                    <div className="flex-1">
                      <div className="mb-1 flex items-start gap-2">
                        <Badge variant="secondary">Pending</Badge>
                      </div>
                      <p className="mb-2 font-medium">{request.topic?.title}</p>
                      <p className="text-sm text-muted-foreground">
                        Student: {request.student?.full_name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(request.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </Link>
                ))}
                <Button asChild variant="outline" className="w-full">
                  <Link href="/teaching/thesis/requests">Review All Requests</Link>
                </Button>
              </div>
            ) : (
              <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
                No pending requests
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <div className="text-base font-medium">Quick Actions</div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map((qa) => {
                const Icon = qa.icon;
                return (
                  <Link
                    key={qa.label}
                    href={qa.href}
                    className="rounded-lg border p-4 transition-colors hover:bg-muted"
                  >
                    <div className="mb-2 flex flex-col items-center gap-2">
                      <div className={`${qa.color} rounded-full p-3`}>
                        <Icon className="h-5 w-5 text-white" />
                      </div>
                      <div className="text-center">
                        <p className="font-medium text-sm">{qa.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {qa.description}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Teaching Courses */}
        <Card>
          <CardHeader>
            <CardTitle>My Courses</CardTitle>
          </CardHeader>
          <CardContent>
            {courseOfferings && courseOfferings.length > 0 ? (
              <div className="space-y-3">
                {courseOfferings.map((offering: any) => (
                  <Link
                    key={offering.id}
                    href={`/teaching/offering/${offering.id}`}
                    className="block rounded-lg border p-3 hover:bg-muted transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium">
                          {offering.course?.name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {offering.course?.code}
                        </p>
                      </div>
                      <Badge variant="outline">{offering.course?.credits} cr</Badge>
                    </div>
                  </Link>
                ))}
                <Button asChild variant="outline" className="w-full">
                  <Link href="/teaching">View All Courses</Link>
                </Button>
              </div>
            ) : (
              <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
                No courses assigned
              </div>
            )}
          </CardContent>
        </Card>

        {/* Supervised Theses */}
        <Card>
          <CardHeader>
            <CardTitle>Supervised Theses</CardTitle>
          </CardHeader>
          <CardContent>
            {theses && theses.length > 0 ? (
              <div className="space-y-3">
                {theses.map((thesis: any) => (
                  <Link
                    key={thesis.id}
                    href={`/teaching/thesis/${thesis.id}`}
                    className="block rounded-lg border p-3 hover:bg-muted transition-colors"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <p className="font-medium">{thesis.title}</p>
                      <Badge variant="outline">
                        {thesis.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Student: {thesis.student?.full_name}
                    </p>
                  </Link>
                ))}
                <Button asChild variant="outline" className="w-full">
                  <Link href="/teaching/thesis/supervise">View All Theses</Link>
                </Button>
              </div>
            ) : (
              <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
                No supervised theses
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
