/**
 * Teacher Dashboard - List Owned Course Offerings
 * Reference: https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations
 */

import { redirect } from "next/navigation";
import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { isTeacher } from "@/lib/auth/roles";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Calendar, Users } from "lucide-react";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/config";

export default async function TeachingPage({
  params,
}: {
  params: Promise<{ lang: Locale }>;
}) {
  const { lang } = await params;
  const dict = await getDictionary(lang);
  const supabase = await createServerClient();

  // Check authentication
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Check teacher permission
  const teacher = await isTeacher(user.id);
  if (!teacher) {
    redirect("/");
  }

  // Fetch teacher's offerings with course and program details
  const { data: offerings } = await supabase
    .from("course_offerings")
    .select(`
      id,
      term,
      academic_year,
      capacity,
      is_open,
      created_at,
      courses (code, name, credits, type),
      programs (code, name, degree_level)
    `)
    .eq("teacher_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.teaching.myCourseOfferings}
        actions={
          <Button asChild>
            <Link href="/teaching/offering/new">
              <Plus className="h-4 w-4 mr-2" />
              {dict.teaching.newOffering}
            </Link>
          </Button>
        }
      />

      {!offerings || offerings.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">{dict.teaching.noOfferingsYet}</h3>
            <p className="text-muted-foreground mb-4">
              {dict.teaching.createFirstOffering}
            </p>
            <Button asChild>
              <Link href="/teaching/offering/new">
                <Plus className="h-4 w-4 mr-2" />
                {dict.teaching.createOffering}
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {offerings.map((offering: any) => (
            <Card key={offering.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-xl">
                      {offering.courses?.code} - {offering.courses?.name}
                    </CardTitle>
                    <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                      <Badge variant="outline">
                        {offering.programs?.code}
                      </Badge>
                      <span>•</span>
                      <span>{offering.term} {offering.academic_year}</span>
                      <span>•</span>
                      <span>{offering.courses?.credits} {dict.studies.credits}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={offering.is_open ? "default" : "secondary"}>
                      {offering.is_open ? dict.common.open : dict.appointments.closed}
                    </Badge>
                    {offering.capacity && (
                      <Badge variant="outline">
                        <Users className="h-3 w-3 mr-1" />
                        {dict.teaching.capacity}: {offering.capacity}
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/teaching/offering/${offering.id}`}>
                      {dict.teaching.sections}
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
