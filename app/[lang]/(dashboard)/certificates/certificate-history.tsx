"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Download, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { requestOfficialCopy, downloadCertificate } from "./actions";
import { format } from "date-fns";

interface CertificateRequest {
  id: string;
  type: string;
  language: string;
  purpose: string | null;
  academic_year: string;
  status: string;
  created_at: string;
  generated_at: string | null;
  fulfilled_at: string | null;
  generated_file_path: string | null;
  official_file_path: string | null;
}

interface CertificateHistoryProps {
  requests: CertificateRequest[];
}

export function CertificateHistory({ requests }: CertificateHistoryProps) {
  const [isPending, startTransition] = useTransition();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  if (requests.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <FileText className="h-12 w-12 mx-auto mb-4 opacity-20" />
        <p>No certificate requests yet</p>
      </div>
    );
  }

  const handleRequestOfficial = async (requestId: string) => {
    startTransition(async () => {
      const result = await requestOfficialCopy(requestId);

      if (!result.success) {
        toast.error(result.error || "Failed to request official copy");
        return;
      }

      toast.success("Official copy requested successfully");
    });
  };

  const handleDownload = async (requestId: string, isOfficial: boolean) => {
    setDownloadingId(requestId);
    startTransition(async () => {
      const result = await downloadCertificate(requestId, isOfficial);

      if (!result.success || !result.url) {
        toast.error(result.error || "Failed to generate download link");
        setDownloadingId(null);
        return;
      }

      // Open in new tab
      window.open(result.url, "_blank");
      setDownloadingId(null);
    });
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      draft: "secondary",
      generated: "default",
      requested_official: "outline",
      fulfilled: "default",
      failed: "destructive",
    };

    const labels: Record<string, string> = {
      draft: "Draft",
      generated: "Generated",
      requested_official: "Official Requested",
      fulfilled: "Fulfilled",
      failed: "Failed",
    };

    return (
      <Badge variant={variants[status] || "secondary"}>
        {labels[status] || status}
      </Badge>
    );
  };

  return (
    <div className="space-y-4 overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Type</TableHead>
            <TableHead>Language</TableHead>
            <TableHead>Academic Year</TableHead>
            <TableHead>Purpose</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Created</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {requests.map((request) => (
            <TableRow key={request.id}>
              <TableCell className="font-medium">
                {request.type === "study_confirmation" ? "Study Confirmation" : "Accommodation Contract"}
              </TableCell>
              <TableCell>{request.language.toUpperCase()}</TableCell>
              <TableCell>{request.academic_year}</TableCell>
              <TableCell className="max-w-xs truncate">
                {request.purpose || "-"}
              </TableCell>
              <TableCell>{getStatusBadge(request.status)}</TableCell>
              <TableCell>
                {format(new Date(request.created_at), "MMM d, yyyy")}
              </TableCell>
              <TableCell className="text-right whitespace-nowrap">
                <div className="flex justify-end gap-2">
                  {request.status === "generated" && request.generated_file_path && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDownload(request.id, false)}
                        disabled={isPending || downloadingId === request.id}
                      >
                        {downloadingId === request.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <Download className="h-4 w-4 mr-1" />
                            Download
                          </>
                        )}
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleRequestOfficial(request.id)}
                        disabled={isPending}
                      >
                        Request Official
                      </Button>
                    </>
                  )}

                  {request.status === "requested_official" && (
                    <Badge variant="outline">Pending Admin Review</Badge>
                  )}

                  {request.status === "fulfilled" && request.official_file_path && (
                    <Button
                      size="sm"
                      onClick={() => handleDownload(request.id, true)}
                      disabled={isPending || downloadingId === request.id}
                    >
                      {downloadingId === request.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Download className="h-4 w-4 mr-1" />
                          Download Official
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
