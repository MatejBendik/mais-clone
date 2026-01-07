/**
 * Teacher Offering Detail Page
 * View and manage sections and meetings for a specific offering
 */

import { redirect } from "next/navigation";
import Link from "next/link";
import { requireTeacher } from "@/lib/auth/roles";
import { createServerClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, GraduationCap, Users } from "lucide-react";
import { OfferingDetails } from "./offering-details";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function TeacherOfferingDetailPage({ params }: PageProps) {
  const supabase = await createServerClient();

  // Check authentication and teacher role
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  await requireTeacher(user.id);

  const { id } = await params;

  // Fetch offering with course and program info
  const { data: offeringData, error: offeringError } = await supabase
    .from("course_offerings")
    .select(
      `
      *,
      courses (
        id,
        code,
        name,
        credits,
        type
      ),
      programs (
        id,
        code,
        name,
        degree_level
      )
    `
    )
    .eq("id", id)
    .single();

  if (offeringError || !offeringData) {
    redirect("/teaching");
  }

  const offering = offeringData as any;

  // Verify the offering belongs to this teacher
  if (offering.teacher_id !== user.id) {
    redirect("/teaching");
  }

  // Fetch sections for this offering
  const { data: sectionsData } = await supabase
    .from("class_sections")
    .select("*")
    .eq("offering_id", id)
    .order("name", { ascending: true });

  const sections = (sectionsData || []) as any[];

  // Fetch meetings for all sections
  const { data: meetingsData } = await supabase
    .from("class_meetings")
    .select("*")
    .in(
      "section_id",
      sections.map((s) => s.id)
    )
    .order("day_of_week", { ascending: true });

  const meetings = (meetingsData || []) as any[];

  // Count enrollments
  const { count: enrollmentCount } = await supabase
    .from("enrollments")
    .select("*", { count: "exact", head: true })
    .eq("offering_id", id);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${offering.courses.code} - ${offering.courses.name}`}
        breadcrumbs={[
          { href: "/teaching", label: "Teaching" },
          { label: `${offering.term} ${offering.academic_year}` },
        ]}
        actions={
          <Badge variant={offering.is_open ? "default" : "secondary"}>
            {offering.is_open ? "Open" : "Closed"}
          </Badge>
        }
      />

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-3">
        <Link href={`/teaching/offering/${id}/terms`} className="group">
          <Card className="h-full transition-all duration-200 hover:shadow-lg hover:scale-[1.02] hover:border-primary/50 cursor-pointer">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-lg bg-primary/10 transition-colors group-hover:bg-primary/20">
                  <Calendar className="h-6 w-6 text-primary transition-transform group-hover:scale-110" />
                </div>
                <div className="space-y-1 flex-1">
                  <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                    Exam Terms
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Create and manage exam schedules
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href={`/teaching/offering/${id}/grading`} className="group">
          <Card className="h-full transition-all duration-200 hover:shadow-lg hover:scale-[1.02] hover:border-primary/50 cursor-pointer">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-lg bg-primary/10 transition-colors group-hover:bg-primary/20">
                  <GraduationCap className="h-6 w-6 text-primary transition-transform group-hover:scale-110" />
                </div>
                <div className="space-y-1 flex-1">
                  <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                    Grading
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Manage grades and assessments
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href={`/teaching/offering/${id}/students`} className="group">
          <Card className="h-full transition-all duration-200 hover:shadow-lg hover:scale-[1.02] hover:border-primary/50 cursor-pointer">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-lg bg-primary/10 transition-colors group-hover:bg-primary/20">
                  <Users className="h-6 w-6 text-primary transition-transform group-hover:scale-110" />
                </div>
                <div className="space-y-1 flex-1">
                  <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                    Students
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    View enrolled students list
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Course Info</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <p className="text-sm text-muted-foreground">Credits</p>
              <p className="font-medium">{offering.courses.credits}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Type</p>
              <p className="font-medium">{offering.courses.type}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Program</p>
              <p className="font-medium">
                {offering.programs.code} - {offering.programs.degree_level}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Enrollment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <p className="text-sm text-muted-foreground">Students Enrolled</p>
              <p className="font-medium text-2xl">{enrollmentCount || 0}</p>
            </div>
            {offering.capacity && (
              <div>
                <p className="text-sm text-muted-foreground">Capacity</p>
                <p className="font-medium">{offering.capacity}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Schedule</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <p className="text-sm text-muted-foreground">Sections</p>
              <p className="font-medium text-2xl">{sections?.length || 0}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Meetings</p>
              <p className="font-medium text-2xl">{meetings?.length || 0}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <OfferingDetails
        offeringId={id}
        sections={sections || []}
        meetings={meetings || []}
      />
    </div>
  );
}
