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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FileText, Upload, Loader2, FileCheck } from "lucide-react";
import { toast } from "sonner";
import { fulfillOfficialCopy, updateRequestStatus } from "./actions";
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
  notes: string | null;
  user: {
    id: string;
    full_name: string;
    email: string;
  } | null;
  fulfilled_by_user: {
    id: string;
    full_name: string;
  } | null;
}

interface CertificateRequestsTableProps {
  requests: CertificateRequest[];
}

export function CertificateRequestsTable({ requests }: CertificateRequestsTableProps) {
  const [isPending, startTransition] = useTransition();
  const [fulfillDialogOpen, setFulfillDialogOpen] = useState(false);
  const [notesDialogOpen, setNotesDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<CertificateRequest | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");

  if (!requests || requests.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <FileText className="h-12 w-12 mx-auto mb-4 opacity-20" />
        <p>No certificate requests found</p>
      </div>
    );
  }

  const handleFulfillClick = (request: CertificateRequest) => {
    setSelectedRequest(request);
    setNotes(request.notes || "");
    setFile(null);
    setFulfillDialogOpen(true);
  };

  const handleNotesClick = (request: CertificateRequest) => {
    setSelectedRequest(request);
    setNotes(request.notes || "");
    setNotesDialogOpen(true);
  };

  const handleFulfill = async () => {
    if (!selectedRequest || !file) {
      toast.error("Please select a file");
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.append("request_id", selectedRequest.id);
      formData.append("file", file);
      formData.append("notes", notes);

      const result = await fulfillOfficialCopy(formData);

      if (!result.success) {
        toast.error(result.error || "Failed to fulfill request");
        return;
      }

      toast.success("Official copy fulfilled successfully");
      setFulfillDialogOpen(false);
      setSelectedRequest(null);
      setFile(null);
      setNotes("");
    });
  };

  const handleUpdateNotes = async () => {
    if (!selectedRequest) return;

    startTransition(async () => {
      const result = await updateRequestStatus(
        selectedRequest.id,
        selectedRequest.status,
        notes
      );

      if (!result.success) {
        toast.error(result.error || "Failed to update notes");
        return;
      }

      toast.success("Notes updated successfully");
      setNotesDialogOpen(false);
      setSelectedRequest(null);
      setNotes("");
    });
  };

  const handleSetFailed = async (requestId: string) => {
    startTransition(async () => {
      const result = await updateRequestStatus(requestId, "failed");

      if (!result.success) {
        toast.error(result.error || "Failed to update status");
        return;
      }

      toast.success("Request marked as failed");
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
      requested_official: "Pending Review",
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
    <>
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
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
                <TableCell>
                  <div>
                    <p className="font-medium">{request.user?.full_name || "Unknown"}</p>
                    <p className="text-sm text-muted-foreground">{request.user?.email}</p>
                  </div>
                </TableCell>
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
                    {request.status === "requested_official" && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => handleFulfillClick(request)}
                          disabled={isPending}
                        >
                          <Upload className="h-4 w-4 mr-1" />
                          Fulfill
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSetFailed(request.id)}
                          disabled={isPending}
                        >
                          Mark Failed
                        </Button>
                      </>
                    )}

                    {request.status === "fulfilled" && (
                      <Badge variant="default" className="gap-1">
                        <FileCheck className="h-3 w-3" />
                        Completed
                      </Badge>
                    )}

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleNotesClick(request)}
                      disabled={isPending}
                    >
                      {request.notes ? "View Notes" : "Add Note"}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Fulfill Dialog */}
      <Dialog open={fulfillDialogOpen} onOpenChange={setFulfillDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Fulfill Official Copy</DialogTitle>
            <DialogDescription>
              Upload the signed and stamped official document
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {selectedRequest && (
              <div className="space-y-2 text-sm">
                <p><strong>Student:</strong> {selectedRequest.user?.full_name}</p>
                <p><strong>Type:</strong> {selectedRequest.type === "study_confirmation" ? "Study Confirmation" : "Accommodation Contract"}</p>
                <p><strong>Purpose:</strong> {selectedRequest.purpose}</p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="file">Official Document (PDF)</Label>
              <Input
                id="file"
                type="file"
                accept=".pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                disabled={isPending}
              />
              <p className="text-xs text-muted-foreground">
                Upload the signed and stamped PDF document
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any notes about this fulfillment..."
                rows={3}
                disabled={isPending}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setFulfillDialogOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button onClick={handleFulfill} disabled={isPending || !file}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Fulfill Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Notes Dialog */}
      <Dialog open={notesDialogOpen} onOpenChange={setNotesDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Notes</DialogTitle>
            <DialogDescription>
              Add or update notes for this certificate request
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {selectedRequest && (
              <div className="space-y-2 text-sm">
                <p><strong>Student:</strong> {selectedRequest.user?.full_name}</p>
                <p><strong>Status:</strong> {getStatusBadge(selectedRequest.status)}</p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="notes-text">Notes</Label>
              <Textarea
                id="notes-text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add notes about this request..."
                rows={5}
                disabled={isPending}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setNotesDialogOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button onClick={handleUpdateNotes} disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Notes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
