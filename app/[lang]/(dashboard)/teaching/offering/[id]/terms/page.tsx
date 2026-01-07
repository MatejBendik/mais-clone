import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, MapPin, Users, Plus } from "lucide-react";
import { CreateTermDialog } from "./create-term-dialog";
import { TermManagementActions } from "./term-management-actions";
import { AttendanceStatusSelect } from "./attendance-status-select";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function getOfferingTerms(offeringId: string, userId: string) {
  const supabase = await createServerClient();

  // Verify ownership
  const { data: offering, error: offeringError } = await supabase
    .from("course_offerings")
    .select("*, courses!inner(code, name), programs!inner(code)")
    .eq("id", offeringId)
    .eq("teacher_id", userId)
    .single();

  if (offeringError) {
    console.error("Offering error:", offeringError);
  }

  if (!offering) {
    console.log("No offering found or not owned by teacher");
    return null;
  }

  // Get terms with registration counts
  const { data: terms, error: termsError } = await supabase
    .from("exam_terms")
    .select("*")
    .eq("offering_id", offeringId)
    .order("starts_at", { ascending: true });

  if (termsError) {
    console.error("Terms query error:", termsError);
  }

  // Get registrations separately if terms exist
  let registrations: any[] = [];
  if (terms && terms.length > 0) {
    const termIds = terms.map((t: any) => t.id);
    const { data: regsData } = await supabase
      .from("exam_registrations")
      .select("*")
      .in("term_id", termIds);
    
    registrations = regsData || [];

    // Get student profiles for registrations
    if (registrations.length > 0) {
      const studentIds = registrations.map((r: any) => r.student_id);
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", studentIds);
      
      // Merge profiles into registrations
      registrations = registrations.map((reg: any) => ({
        ...reg,
        profiles: profilesData?.find((p: any) => p.id === reg.student_id),
      }));
    }
  }

  // Attach registrations to terms
  const termsWithRegistrations = (terms || []).map((term: any) => ({
    ...term,
    exam_registrations: registrations.filter((r: any) => r.term_id === term.id),
  }));

  // Get assessment components
  const { data: components } = await supabase
    .from("assessment_components")
    .select("id, name, kind")
    .eq("offering_id", offeringId)
    .order("name", { ascending: true });

  console.log("Terms found:", termsWithRegistrations?.length || 0);

  return {
    offering,
    terms: termsWithRegistrations,
    components: components || [],
  };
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

export default async function TeacherTermsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { id: offeringId } = await params;
  const data = await getOfferingTerms(offeringId, user.id);

  if (!data) {
    redirect("/teaching");
  }

  const { offering, terms, components } = data;
  const courseInfo = `${(offering as any).courses.code} - ${(offering as any).courses.name}`;

  return (
    <div>
      <PageHeader
        title="Manage Exam Terms"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Teaching", href: "/teaching" },
          { label: courseInfo, href: `/teaching/offering/${offeringId}` },
          { label: "Terms" },
        ]}
        actions={<CreateTermDialog offeringId={offeringId} components={components} />}
      />

      {/* Terms List */}
      <div className="space-y-4">
        {terms.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Calendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Terms Yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first exam term to allow students to register.
              </p>
              <CreateTermDialog offeringId={offeringId} components={components} triggerLabel="Create First Term" />
            </CardContent>
          </Card>
        ) : (
          terms.map((term: any) => {
            const { date, time } = formatDateTime(term.starts_at);
            const registrations = term.exam_registrations || [];
            const registrationCount = registrations.filter((r: any) =>
              ["registered", "attended"].includes(r.status)
            ).length;

            return (
              <Card key={term.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="flex items-center gap-2">
                        <Badge variant="outline" className="capitalize">
                          {term.type}
                        </Badge>
                        {term.is_open ? (
                          <Badge className="bg-green-600">Open</Badge>
                        ) : (
                          <Badge variant="secondary">Closed</Badge>
                        )}
                      </CardTitle>
                      <CardDescription>
                        Created {new Date(term.created_at).toLocaleDateString()}
                      </CardDescription>
                    </div>
                    <TermManagementActions term={term} />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2 mb-4">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">
                        {time} ({term.duration_min} minutes)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{term.room}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">
                        {registrationCount}/{term.capacity} registered
                      </span>
                    </div>
                  </div>

                  {/* Registrations */}
                  {registrations.length > 0 && (
                    <div className="mt-4 border-t pt-4">
                      <h4 className="text-sm font-medium mb-3">
                        Registrations ({registrations.length})
                      </h4>
                      <div className="space-y-2">
                        {registrations.map((reg: any) => (
                          <div
                            key={reg.id}
                            className="flex items-center justify-between text-sm p-2 rounded-md bg-muted/50"
                          >
                            <div className="flex items-center gap-3">
                              <span className="font-medium">
                                {reg.profiles?.full_name || "Unknown"}
                              </span>
                              <span className="text-muted-foreground">
                                {reg.profiles?.email}
                              </span>
                            </div>
                            <AttendanceStatusSelect
                              registrationId={reg.id}
                              currentStatus={reg.status}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
