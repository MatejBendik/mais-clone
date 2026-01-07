import { PageHeader } from "@/components/layout/page-header";
import { createServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { CertificateRequestForm } from "./certificate-request-form";
import { CertificateHistory } from "./certificate-history";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function getCertificateRequests(userId: string) {
  const supabase = await createServerClient();

  const { data: requests } = await supabase
    .from("certificate_requests")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  return requests || [];
}

export default async function CertificatesPage({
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

  const requests = await getCertificateRequests(user.id);

  const studyRequests = requests.filter((r) => r.type === "study_confirmation");
  const accommodationRequests = requests.filter((r) => r.type === "accommodation_contract");

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.certificates.title}
        description={dict.certificates.studyCertificates}
        breadcrumbs={[
          { label: dict.common.home, href: `/${lang}` },
          { label: dict.certificates.title },
        ]}
      />

      <Tabs defaultValue="study" className="space-y-6">
        <TabsList>
          <TabsTrigger value="study">
            {dict.certificates.studyCertificates}
            {studyRequests.length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {studyRequests.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="accommodation">
            {dict.navigation.accommodation}
            {accommodationRequests.length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {accommodationRequests.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="study" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{dict.certificates.generate}</CardTitle>
              <CardDescription>
                {dict.certificates.createNew}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CertificateRequestForm type="study_confirmation" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>History</CardTitle>
              <CardDescription>Your previous study confirmation requests</CardDescription>
            </CardHeader>
            <CardContent>
              <CertificateHistory requests={studyRequests} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="accommodation" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Generate Accommodation Contract</CardTitle>
              <CardDescription>
                Create a new accommodation contract certificate in your preferred language
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CertificateRequestForm type="accommodation_contract" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>History</CardTitle>
              <CardDescription>Your previous accommodation contract requests</CardDescription>
            </CardHeader>
            <CardContent>
              <CertificateHistory requests={accommodationRequests} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
