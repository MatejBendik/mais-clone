import { PageHeader } from "@/components/layout/page-header";
import { createServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth/roles";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CertificateRequestsTable } from "./certificate-requests-table";
import { CertificateRequestsFilters } from "./certificate-requests-filters";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface SearchParams {
  status?: string;
  type?: string;
  academic_year?: string;
}

async function getCertificateRequests(filters?: SearchParams) {
  const supabase = await createServerClient();

  let query = supabase
    .from("certificate_requests")
    .select("*")
    .order("created_at", { ascending: false });

  if (filters?.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }

  if (filters?.type && filters.type !== "all") {
    query = query.eq("type", filters.type);
  }

  if (filters?.academic_year && filters.academic_year !== "all") {
    query = query.eq("academic_year", filters.academic_year);
  }

  const { data: requests, error } = await query;

  if (error) {
    console.error("Error fetching certificate requests:", error);
    return [];
  }

  if (!requests || requests.length === 0) {
    return [];
  }

  // Fetch user profiles separately
  const userIds = [...new Set([
    ...requests.map((r: any) => r.user_id),
    ...requests.filter((r: any) => r.fulfilled_by).map((r: any) => r.fulfilled_by),
  ].filter(Boolean))];

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .in("id", userIds);

  // Create profile map
  const profileMap = new Map(
    (profiles || []).map((p: any) => [p.id, p])
  );

  // Attach profiles to requests
  return requests.map((request: any) => ({
    ...request,
    user: profileMap.get(request.user_id) || null,
    fulfilled_by_user: request.fulfilled_by ? profileMap.get(request.fulfilled_by) : null,
  }));
}

export default async function AdminCertificateRequestsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Verify admin role
  const hasAdminRole = await isAdmin(user.id);
  if (!hasAdminRole) {
    redirect("/");
  }

  const params = await searchParams;
  const requests = await getCertificateRequests(params);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Certificate Requests"
        description="Manage student certificate requests and fulfill official copies"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Admin", href: "/admin" },
          { label: "Certificate Requests" },
        ]}
      />

      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <CertificateRequestsFilters
            currentStatus={params.status}
            currentType={params.type}
            currentYear={params.academic_year}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            Requests ({requests.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <CertificateRequestsTable requests={requests} />
        </CardContent>
      </Card>
    </div>
  );
}
