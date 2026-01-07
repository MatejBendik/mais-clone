import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CreditCard, Calendar, Building2, Hash, FileText, CheckCircle } from "lucide-react";
import { PayButton } from "./pay-button";

// Force dynamic rendering
export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function getAcademicYears() {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("academic_years")
    .select("id, label")
    .order("id", { ascending: false });
  return (data || []) as Array<{ id: string; label: string }>;
}

async function getPayments(userId: string, academicYear: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("accom_payments")
    .select("*")
    .eq("user_id", userId)
    .eq("academic_year", academicYear)
    .order("date", { ascending: false });
  return (data || []) as any[];
}

function getStatusBadge(status: string) {
  switch (status) {
    case "posted":
      return <Badge variant="outline">Posted</Badge>;
    case "paid":
      return <Badge variant="default" className="bg-green-600">Paid</Badge>;
    case "reconciled":
      return <Badge variant="default" className="bg-green-600">Reconciled</Badge>;
    case "refunded":
      return <Badge variant="secondary">Refunded</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

function getFeeTypeLabel(feeType: string) {
  switch (feeType) {
    case "monthly_fee":
      return "Monthly Fee";
    case "deposit":
      return "Deposit";
    case "other":
      return "Other";
    default:
      return feeType;
  }
}

function formatCurrency(amountCents: number, currency: string) {
  const amount = amountCents / 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "EUR",
  }).format(amount);
}

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Await searchParams (Next.js 15 requirement)
  const params = await searchParams;

  const academicYears = await getAcademicYears();
  const currentYear = params.year || academicYears[0]?.id || "2025/2026";
  const payments = await getPayments(user.id, currentYear);

  // Calculate total paid (both "paid" and "reconciled" statuses)
  const totalPaidCents = payments
    .filter((p) => p.status === "paid" || p.status === "reconciled")
    .reduce((sum, p) => sum + p.amount_cents, 0);

  return (
    <div>
      <PageHeader
        title="Accommodation Payments"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Accommodation", href: "/accommodation" },
          { label: "Payments" },
        ]}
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

      {/* Total Summary Card */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Payment Summary</CardTitle>
          <CardDescription>Total for {currentYear}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Total Payments Reconciled:</span>
              <span className="text-2xl font-bold text-primary">
                {formatCurrency(totalPaidCents, "EUR")}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm text-muted-foreground">
              <span>Number of Payments:</span>
              <span>{payments.length}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payments List */}
      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
          <CardDescription>
            All accommodation payments for {currentYear}. These are mock entries for demonstration purposes only.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <div className="text-center py-12">
              <CreditCard className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Payments Yet</h3>
              <p className="text-muted-foreground">
                No payment records found for {currentYear}.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {payments.map((payment) => (
                <div
                  key={payment.id}
                  className="rounded-lg border p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium">
                          {formatCurrency(payment.amount_cents, payment.currency)}
                        </span>
                        {getStatusBadge(payment.status)}
                        <Badge variant="outline">{getFeeTypeLabel(payment.fee_type)}</Badge>
                      </div>
                      {payment.description && (
                        <p className="text-sm text-muted-foreground">{payment.description}</p>
                      )}
                    </div>
                    
                    {/* Payment action button/status */}
                    <div className="w-32">
                      {payment.status === "posted" ? (
                        <PayButton paymentId={payment.id} />
                      ) : payment.status === "paid" ? (
                        <div className="flex items-center justify-center gap-2 text-green-600 text-sm font-medium">
                          <CheckCircle className="h-4 w-4" />
                          Payment Sent
                        </div>
                      ) : payment.status === "reconciled" ? (
                        <div className="flex items-center justify-center gap-2 text-green-600 text-sm font-medium">
                          <CheckCircle className="h-4 w-4" />
                          Confirmed
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>{new Date(payment.date).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Hash className="h-4 w-4" />
                      <span>VS: {payment.variable_symbol}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground col-span-2">
                      <Building2 className="h-4 w-4" />
                      <span className="font-mono text-xs">{payment.bank_account}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Disclaimer */}
      <Card className="mt-6 border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950">
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <FileText className="h-5 w-5 text-orange-600 dark:text-orange-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-orange-900 dark:text-orange-100">
              <p className="font-medium mb-1">Mock Payment Data</p>
              <p className="text-orange-700 dark:text-orange-300">
                All payment information displayed here is for demonstration purposes only. No real payment
                processing, card details, or financial transactions are handled by this system.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
