import { redirect } from "next/navigation";
import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { getUserRoles } from "@/lib/auth/roles";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Users, 
  Building, 
  DollarSign, 
  FileText,
  ArrowRight,
  ShieldCheck
} from "lucide-react";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/config";

async function getAdminStats() {
  const supabase = await createServerClient();
  
  // Get accommodation applications count
  const { count: applicationsCount } = await supabase
    .from("accom_applications")
    .select("*", { count: "exact", head: true });
  
  // Get pending applications
  const { count: pendingApplications } = await supabase
    .from("accom_applications")
    .select("*", { count: "exact", head: true })
    .eq("status", "submitted");
  
  // Get payments count
  const { count: paymentsCount } = await supabase
    .from("accom_payments")
    .select("*", { count: "exact", head: true });
  
  // Get users count
  const { count: usersCount } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true });
  
  // Get certificate requests count
  const { count: certificateRequests } = await supabase
    .from("certificate_requests")
    .select("*", { count: "exact", head: true });
  
  // Get pending certificate requests
  const { count: pendingCertificates } = await supabase
    .from("certificate_requests")
    .select("*", { count: "exact", head: true })
    .eq("status", "requested_official");
  
  return {
    applications: applicationsCount || 0,
    pendingApplications: pendingApplications || 0,
    payments: paymentsCount || 0,
    users: usersCount || 0,
    certificateRequests: certificateRequests || 0,
    pendingCertificates: pendingCertificates || 0,
  };
}

export default async function AdminDashboardPage({
  params,
}: {
  params: Promise<{ lang: Locale }>;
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

  // Check if user is admin
  const roles = await getUserRoles(user.id);
  const isAdmin = roles.includes("admin");
  const isAccommodationAdmin = roles.includes("accommodation_admin");

  if (!isAdmin && !isAccommodationAdmin) {
    redirect("/");
  }

  const stats = await getAdminStats();

  return (
    <div>
      <PageHeader
        title={dict.admin.title}
        breadcrumbs={[
          { label: dict.common.home, href: `/${lang}` },
          { label: dict.admin.title },
        ]}
      />

      {/* Welcome Card */}
      <Card className="mb-6 bg-primary text-primary-foreground">
        <CardHeader>
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-8 w-8" />
            <div>
              <CardTitle className="text-2xl">{dict.admin.welcomeTitle}</CardTitle>
              <CardDescription className="text-primary-foreground/80">
                {dict.admin.welcomeDesc}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{dict.admin.totalUsers}</CardDescription>
            <CardTitle className="text-3xl">{stats.users}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{dict.studies.registeredUsers}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{dict.admin.applications}</CardDescription>
            <CardTitle className="text-3xl">{stats.applications}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{dict.admin.totalApplications}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{dict.admin.pendingReview}</CardDescription>
            <CardTitle className="text-3xl text-orange-600">{stats.pendingApplications}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{dict.admin.awaitingDecision}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{dict.admin.payments}</CardDescription>
            <CardTitle className="text-3xl">{stats.payments}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{dict.admin.paymentRecords}</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* User Management */}
        {isAdmin && (
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-3 bg-primary/10 rounded-lg">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle>{dict.admin.userManagement}</CardTitle>
                  <CardDescription>{dict.admin.manageUserRoles}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                {dict.admin.userManagementDesc}
              </p>
              <Button asChild className="w-full">
                <Link href={`/${lang}/admin/users`}>
                  {dict.admin.manageUsers}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Accommodation Applications */}
        {(isAdmin || isAccommodationAdmin) && (
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-500/10 rounded-lg">
                  <Building className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <CardTitle>{dict.admin.accommodationManagement}</CardTitle>
                  <CardDescription>{dict.admin.reviewApplicationsDesc}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                {dict.admin.reviewApplicationsDesc}
              </p>
              {stats.pendingApplications > 0 && (
                <div className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                  <p className="text-sm font-medium text-orange-800">
                    {stats.pendingApplications} {stats.pendingApplications !== 1 ? dict.admin.applicationsPending_plural : dict.admin.applicationsPending} {dict.admin.pendingReviewText}
                  </p>
                </div>
              )}
              <Button asChild className="w-full">
                <Link href={`/${lang}/admin/accommodation/applications`}>
                  {dict.admin.reviewApplications}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Accommodation Payments */}
        {(isAdmin || isAccommodationAdmin) && (
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-3 bg-green-500/10 rounded-lg">
                  <DollarSign className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <CardTitle>{dict.accommodation.payments}</CardTitle>
                  <CardDescription>{dict.admin.managePaymentsDesc}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                {dict.admin.managePaymentsDesc}
              </p>
              <Button asChild className="w-full">
                <Link href={`/${lang}/admin/accommodation/payments`}>
                  {dict.admin.managePayments}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Certificate Requests */}
        {isAdmin && (
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-3 bg-purple-500/10 rounded-lg">
                  <FileText className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <CardTitle>{dict.admin.certificateRequests}</CardTitle>
                  <CardDescription>{dict.admin.reviewRequestsDesc}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                {dict.admin.reviewRequestsDesc}
              </p>
              {stats.pendingCertificates > 0 && (
                <div className="mb-4 p-3 bg-purple-50 border border-purple-200 rounded-lg">
                  <p className="text-sm font-medium text-purple-800">
                    {stats.pendingCertificates} {stats.pendingCertificates !== 1 ? dict.admin.requestsPending_plural : dict.admin.requestsPending} {dict.admin.pendingReviewText}
                  </p>
                </div>
              )}
              <Button asChild className="w-full">
                <Link href={`/${lang}/admin/certificates/requests`}>
                  {dict.admin.reviewRequests}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Additional Info */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Quick Tips
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>• Review pending accommodation applications regularly</li>
            <li>• Check payment reconciliation status weekly</li>
            <li>• Use filters to quickly find specific applications or users</li>
            <li>• Add notes to applications for tracking purposes</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
