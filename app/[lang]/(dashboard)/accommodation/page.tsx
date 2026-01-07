import { redirect } from "next/navigation";
import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BedDouble, FileText, CreditCard, CheckCircle, XCircle, Clock } from "lucide-react";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/config";

type ApplicationStatus = "draft" | "submitted" | "under_review" | "accepted" | "rejected";

async function getAcademicYears() {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("academic_years")
    .select("id, label")
    .order("id", { ascending: false });
  return (data || []) as Array<{ id: string; label: string }>;
}

async function getApplication(userId: string, academicYear: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("accom_applications")
    .select("*")
    .eq("user_id", userId)
    .eq("academic_year", academicYear)
    .single();
  return data as any;
}

function getStatusBadge(status: ApplicationStatus, dict: any) {
  switch (status) {
    case "draft":
      return <Badge variant="outline">{dict.accommodation.draft}</Badge>;
    case "submitted":
      return <Badge variant="secondary">{dict.accommodation.submitted}</Badge>;
    case "under_review":
      return <Badge variant="default">{dict.accommodation.underReview}</Badge>;
    case "accepted":
      return <Badge variant="default" className="bg-green-600">{dict.accommodation.accepted}</Badge>;
    case "rejected":
      return <Badge variant="destructive">{dict.accommodation.rejected}</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

function getStatusIcon(status: ApplicationStatus) {
  switch (status) {
    case "accepted":
      return <CheckCircle className="h-12 w-12 text-green-600" />;
    case "rejected":
      return <XCircle className="h-12 w-12 text-destructive" />;
    case "under_review":
      return <Clock className="h-12 w-12 text-blue-600" />;
    default:
      return <FileText className="h-12 w-12 text-muted-foreground" />;
  }
}

export default async function AccommodationPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: Locale }>;
  searchParams: Promise<{ year?: string }>;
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

  // Await searchParams (Next.js 15 requirement)
  const searchParamsData = await searchParams;

  const academicYears = await getAcademicYears();
  const currentYear = searchParamsData.year || academicYears[0]?.id || "2025/2026";
  const application = await getApplication(user.id, currentYear);

  return (
    <div>
      <PageHeader
        title={dict.navigation.accommodation}
        breadcrumbs={[{ label: dict.common.home, href: `/${lang}` }, { label: dict.navigation.accommodation }]}
        actions={
          <Select defaultValue={currentYear}>
            <SelectTrigger className="w-[180px]">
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
        }
      />

      {/* Application Status Card */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>{dict.accommodation.applicationStatus}</CardTitle>
        </CardHeader>
        <CardContent>
          {application ? (
            <div className="flex items-start gap-6">
              <div className="flex-shrink-0">
                {getStatusIcon(application.status as ApplicationStatus)}
              </div>
              <div className="flex-1 space-y-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-medium">{dict.accommodation.status}:</span>
                    {getStatusBadge(application.status as ApplicationStatus, dict)}
                  </div>
                  <div className="text-sm text-muted-foreground mb-2">
                    <span className="font-medium">{dict.enrollment.academic_year}:</span> {application.academic_year}
                  </div>
                  <div className="text-sm text-muted-foreground mb-2">
                    <span className="font-medium">{dict.accommodation.totalPoints}:</span> {application.total_points}
                  </div>
                  {application.submitted_at && (
                    <div className="text-sm text-muted-foreground mb-2">
                      <span className="font-medium">{dict.accommodation.submittedAt}:</span>{" "}
                      {new Date(application.submitted_at).toLocaleDateString()}
                    </div>
                  )}
                  {application.decided_at && (
                    <div className="text-sm text-muted-foreground">
                      <span className="font-medium">{dict.accommodation.decisionDate}:</span>{" "}
                      {new Date(application.decided_at).toLocaleDateString()}
                    </div>
                  )}
                </div>

                {application.status === "draft" && (
                  <Button asChild>
                    <Link href={`/${lang}/accommodation/apply?year=${currentYear}`}>
                      {dict.accommodation.continueApplication}
                    </Link>
                  </Button>
                )}

                {application.status === "accepted" && (
                  <div className="rounded-lg bg-green-50 dark:bg-green-950 p-4 border border-green-200 dark:border-green-800">
                    <p className="text-sm font-medium text-green-900 dark:text-green-100">
                      {dict.accommodation.congratsAccepted}
                    </p>
                  </div>
                )}

                {application.status === "rejected" && (
                  <div className="rounded-lg bg-red-50 p-4 border border-red-200">
                    <p className="text-sm font-medium text-red-900">
                      {dict.accommodation.notSuccessful}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">{dict.accommodation.noApplicationYet}</h3>
              <p className="text-muted-foreground mb-4">
                {dict.accommodation.noApplicationYet2} {currentYear}.
              </p>
              <Button asChild>
                <Link href={`/${lang}/accommodation/apply?year=${currentYear}`}>
                  <BedDouble className="mr-2 h-4 w-4" />
                  {dict.accommodation.startApplication}
                </Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Dorm Assignment Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BedDouble className="h-5 w-5" />
              {dict.accommodation.dormAssignment}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {application?.status === "accepted" ? (
              <div className="text-sm">
                <p className="text-muted-foreground mb-4">
                  {dict.accommodation.dormInfo}
                </p>
                <div className="rounded-lg border p-4 bg-muted/30">
                  <p className="text-sm font-medium mb-1">{dict.accommodation.comingSoon}</p>
                  <p className="text-xs text-muted-foreground">
                    {dict.accommodation.dormProcessing}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {dict.accommodation.dormAvailable}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Payments Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              {dict.accommodation.payments}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              {dict.accommodation.paymentHistory}
            </p>
            <Button asChild variant="outline" className="w-full">
              <Link href={`/${lang}/accommodation/payments?year=${currentYear}`}>
                {dict.accommodation.viewPayments}
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
