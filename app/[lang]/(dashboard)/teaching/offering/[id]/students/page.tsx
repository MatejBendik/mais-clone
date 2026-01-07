import { redirect } from "next/navigation";
import { requireTeacher } from "@/lib/auth/roles";
import { createServerClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Mail, User } from "lucide-react";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

async function getStudents(offeringId: string, teacherId: string) {
  const supabase = await createServerClient();

  // Verify offering belongs to teacher
  const { data: offering } = await supabase
    .from("course_offerings")
    .select(`
      *,
      courses!inner(code, name)
    `)
    .eq("id", offeringId)
    .eq("teacher_id", teacherId)
    .single();

  if (!offering) {
    return null;
  }

  // Get enrollments with student profiles
  const { data: enrollments } = await supabase
    .from("enrollments")
    .select("id, student_id, created_at")
    .eq("offering_id", offeringId)
    .order("created_at", { ascending: true });

  if (!enrollments || enrollments.length === 0) {
    return { offering, students: [] };
  }

  // Get student profiles
  const studentIds = enrollments.map((e: any) => e.student_id);
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, email, program, year, avatar_path")
    .in("id", studentIds);

  // Merge enrollment data with profiles
  const students = enrollments.map((enrollment: any) => {
    const profile = profiles?.find((p: any) => p.id === enrollment.student_id);
    return {
      ...enrollment,
      ...profile,
    };
  });

  return { offering, students };
}

export default async function StudentsPage({ params }: PageProps) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  await requireTeacher(user.id);

  const { id: offeringId } = await params;
  const data = await getStudents(offeringId, user.id);

  if (!data) {
    redirect("/teaching");
  }

  const { offering, students } = data;
  const courseInfo = `${offering.courses.code} - ${offering.courses.name}`;

  return (
    <div>
      <PageHeader
        title="Enrolled Students"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Teaching", href: "/teaching" },
          { label: courseInfo, href: `/teaching/offering/${offeringId}` },
          { label: "Students" },
        ]}
        meta={
          <Badge variant="outline">
            {students.length} {students.length === 1 ? "student" : "students"}
          </Badge>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Student List</CardTitle>
          <CardDescription>
            Students enrolled in {courseInfo}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {students.length === 0 ? (
            <div className="text-center py-12">
              <User className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Students Enrolled</h3>
              <p className="text-muted-foreground">
                No students have enrolled in this course offering yet.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {students.map((student: any, index: number) => (
                <div
                  key={student.id}
                  className="flex items-center justify-between p-4 rounded-lg border hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-medium">
                      {index + 1}
                    </div>
                    <Avatar>
                      {student.avatar_path && (
                        <AvatarImage 
                          src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${student.avatar_path}`}
                          alt={student.full_name || "Student"}
                        />
                      )}
                      <AvatarFallback>
                        {student.full_name?.split(" ").map((n: string) => n[0]).join("") || "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="space-y-1">
                      <p className="font-medium leading-none">
                        {student.full_name || "No name"}
                      </p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Mail className="h-3 w-3" />
                        {student.email || "No email"}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    {student.program && (
                      <Badge variant="outline">{student.program}</Badge>
                    )}
                    {student.year && (
                      <Badge variant="secondary">Year {student.year}</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
