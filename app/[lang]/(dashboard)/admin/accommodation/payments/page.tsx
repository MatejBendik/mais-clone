import { redirect } from "next/navigation";
import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { getUserRoles } from "@/lib/auth/roles";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { PaymentActions } from "./payment-actions";
import { AddPaymentDialog } from "./add-payment-dialog";
import { DollarSign, Search, AlertCircle } from "lucide-react";

// Force dynamic rendering
export const dynamic = 'force-dynamic';
export const revalidate = 0;

type PaymentStatus = "posted" | "paid" | "reconciled" | "refunded";
type FeeType = "monthly_fee" | "deposit" | "other";

async function getPayments(filters: {
  year?: string;
  status?: string;
  feeType?: string;
  search?: string;
}) {
  const supabase = await createServerClient();
  
  // Query payments without joins (due to auth.users foreign key limitation)
  let query = supabase
    .from("accom_payments")
    .select("*")
    .order("created_at", { ascending: false });

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters.feeType && filters.feeType !== "all") {
    query = query.eq("fee_type", filters.feeType);
  }
  if (filters.year) {
    query = query.eq("academic_year", filters.year);
  }

  const { data: payments } = await query;
  
  if (!payments || payments.length === 0) {
    return [];
  }

  // Get unique user IDs
  const userIds = [...new Set(payments.map((p: any) => p.user_id))];

  // Fetch profiles separately
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .in("id", userIds);

  // Create a map for quick lookup
  const profileMap = new Map((profiles || []).map((p: any) => [p.id, p]));

  // Merge profile data into payments
  const enrichedPayments = payments.map((payment: any) => ({
    ...payment,
    profile: profileMap.get(payment.user_id),
  }));

  // Client-side search filter
  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    return enrichedPayments.filter((p: any) => 
      p.profile?.full_name?.toLowerCase().includes(searchLower) ||
      p.profile?.email?.toLowerCase().includes(searchLower) ||
      p.id.toLowerCase().includes(searchLower)
    );
  }

  return enrichedPayments;
}

async function getAcademicYears() {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("academic_years")
    .select("id, label")
    .order("id", { ascending: false });
  return (data || []) as Array<{ id: string; label: string }>;
}

function formatCurrency(amountCents: number): string {
  const amount = amountCents / 100;
  return new Intl.NumberFormat("sk-SK", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
}

function getStatusBadge(status: PaymentStatus) {
  switch (status) {
    case "posted":
      return <Badge variant="outline">Posted</Badge>;
    case "paid":
      return <Badge variant="default" className="bg-green-600">Paid</Badge>;
    case "reconciled":
      return <Badge variant="default" className="bg-green-600">Reconciled</Badge>;
    case "refunded":
      return <Badge variant="destructive">Refunded</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

function getFeeTypeLabel(feeType: FeeType): string {
  const labels: Record<FeeType, string> = {
    monthly_fee: "Monthly Fee",
    deposit: "Deposit",
    other: "Other",
  };
  return labels[feeType] || feeType;
}

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    year?: string;
    status?: string;
    feeType?: string;
    search?: string;
  }>;
}) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Check if user is admin
  const roles = await getUserRoles(user.id);
  if (!roles.includes("admin") && !roles.includes("accommodation_admin")) {
    redirect("/");
  }

  // Await searchParams (Next.js 15 requirement)
  const params = await searchParams;

  const academicYears = await getAcademicYears();
  const currentYear = params.year || academicYears[0]?.id || "2025/2026";

  const filters = {
    year: currentYear,
    status: params.status,
    feeType: params.feeType,
    search: params.search,
  };

  const payments = await getPayments(filters);

  // Calculate stats (using cents)
  const stats = {
    total: payments.length,
    totalAmount: payments.reduce((sum: number, p: any) => sum + (p.amount_cents || 0), 0),
    posted: payments.filter((p: any) => p.status === "posted").length,
    postedAmount: payments
      .filter((p: any) => p.status === "posted")
      .reduce((sum: number, p: any) => sum + (p.amount_cents || 0), 0),
    paid: payments.filter((p: any) => p.status === "paid").length,
    paidAmount: payments
      .filter((p: any) => p.status === "paid")
      .reduce((sum: number, p: any) => sum + (p.amount_cents || 0), 0),
    reconciled: payments.filter((p: any) => p.status === "reconciled").length,
    reconciledAmount: payments
      .filter((p: any) => p.status === "reconciled")
      .reduce((sum: number, p: any) => sum + (p.amount_cents || 0), 0),
    refunded: payments.filter((p: any) => p.status === "refunded").length,
    refundedAmount: payments
      .filter((p: any) => p.status === "refunded")
      .reduce((sum: number, p: any) => sum + (p.amount_cents || 0), 0),
  };

  return (
    <div>
      <PageHeader
        title="Accommodation Payments"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Admin", href: "/admin" },
          { label: "Accommodation Payments" },
        ]}
        actions={<AddPaymentDialog academicYears={academicYears} />}
      />

      {/* Mock Warning */}
      <Alert className="mb-6">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          <strong>Mock Payment System:</strong> This is a demonstration payment tracking system.
          No real payment processing occurs. All payment records are for demonstration purposes only.
        </AlertDescription>
      </Alert>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-5 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Payments</CardDescription>
            <CardTitle className="text-3xl">{stats.total}</CardTitle>
            <p className="text-sm text-muted-foreground">
              {formatCurrency(stats.totalAmount)}
            </p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Posted (Unpaid)</CardDescription>
            <CardTitle className="text-3xl">{stats.posted}</CardTitle>
            <p className="text-sm text-muted-foreground">
              {formatCurrency(stats.postedAmount)}
            </p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Paid</CardDescription>
            <CardTitle className="text-3xl text-green-600">{stats.paid}</CardTitle>
            <p className="text-sm text-muted-foreground text-green-600">
              {formatCurrency(stats.paidAmount)}
            </p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Reconciled</CardDescription>
            <CardTitle className="text-3xl text-green-600">{stats.reconciled}</CardTitle>
            <p className="text-sm text-muted-foreground text-green-600">
              {formatCurrency(stats.reconciledAmount)}
            </p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Refunded</CardDescription>
            <CardTitle className="text-3xl text-orange-600">{stats.refunded}</CardTitle>
            <p className="text-sm text-muted-foreground text-orange-600">
              {formatCurrency(stats.refundedAmount)}
            </p>
          </CardHeader>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <form method="GET" className="grid gap-4 md:grid-cols-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Academic Year</label>
              <Select name="year" defaultValue={currentYear}>
                <SelectTrigger>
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
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Status</label>
              <Select name="status" defaultValue={params.status || "all"}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="posted">Posted (Unpaid)</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="reconciled">Reconciled</SelectItem>
                  <SelectItem value="refunded">Refunded</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Fee Type</label>
              <Select name="feeType" defaultValue={params.feeType || "all"}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="monthly_fee">Monthly Fee</SelectItem>
                  <SelectItem value="deposit">Deposit</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Search</label>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  name="search"
                  placeholder="Name or email..."
                  className="pl-8"
                  defaultValue={params.search}
                />
              </div>
            </div>
            <div className="flex items-end gap-2 md:col-span-4">
              <Button type="submit">Apply Filters</Button>
              <Button type="button" variant="outline" asChild>
                <Link href="/admin/accommodation/payments">Clear</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Payments Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Payments ({payments.length})
          </CardTitle>
          <CardDescription>
            All accommodation-related payments
          </CardDescription>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <div className="text-center py-12">
              <DollarSign className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Payments Found</h3>
              <p className="text-muted-foreground">
                No payments match the selected filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Fee Type</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Last Updated</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((payment: any) => (
                    <TableRow key={payment.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {payment.profile?.full_name || "Unknown"}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {payment.profile?.email}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {getFeeTypeLabel(payment.fee_type)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="font-mono font-semibold">
                          {formatCurrency(payment.amount_cents)}
                        </span>
                      </TableCell>
                      <TableCell>{getStatusBadge(payment.status)}</TableCell>
                      <TableCell>
                        {payment.date
                          ? new Date(payment.date).toLocaleDateString()
                          : "-"}
                      </TableCell>
                      <TableCell>
                        {payment.updated_at
                          ? new Date(payment.updated_at).toLocaleDateString()
                          : "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        <PaymentActions payment={payment} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
