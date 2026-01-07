"use client";

import { Button } from "@/components/ui/button";
import { CheckCircle, X } from "lucide-react";
import { approveSubmission, rejectSubmission } from "./review-actions";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface ReviewSubmissionButtonsProps {
  submissionId: string;
  thesisId: string;
  status: string;
}

export function ReviewSubmissionButtons({
  submissionId,
  thesisId,
  status,
}: ReviewSubmissionButtonsProps) {
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [approveFeedback, setApproveFeedback] = useState("");
  const [rejectFeedback, setRejectFeedback] = useState("");
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const router = useRouter();

  const handleApprove = async () => {
    setIsApproving(true);
    const result = await approveSubmission(submissionId, thesisId, approveFeedback);
    
    if (result.ok) {
      toast.success(result.message);
      setApproveOpen(false);
      setApproveFeedback("");
      router.refresh();
    } else {
      toast.error(result.message);
    }
    
    setIsApproving(false);
  };

  const handleReject = async () => {
    if (!rejectFeedback.trim()) {
      toast.error("Please provide feedback for rejection");
      return;
    }
    
    setIsRejecting(true);
    const result = await rejectSubmission(submissionId, thesisId, rejectFeedback);
    
    if (result.ok) {
      toast.success(result.message);
      setRejectOpen(false);
      setRejectFeedback("");
      router.refresh();
    } else {
      toast.error(result.message);
    }
    
    setIsRejecting(false);
  };

  if (status !== "pending") {
    return null;
  }

  return (
    <div className="flex gap-2">
      <Dialog open={approveOpen} onOpenChange={setApproveOpen}>
        <DialogTrigger asChild>
          <Button size="sm">
            <CheckCircle className="mr-2 h-4 w-4" />
            Approve
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Submission</DialogTitle>
            <DialogDescription>
              Add optional feedback for the student
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="approve-feedback">Feedback (Optional)</Label>
              <Textarea
                id="approve-feedback"
                value={approveFeedback}
                onChange={(e) => setApproveFeedback(e.target.value)}
                placeholder="Great work! Keep it up..."
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setApproveOpen(false)}
              disabled={isApproving}
            >
              Cancel
            </Button>
            <Button onClick={handleApprove} disabled={isApproving}>
              {isApproving ? "Approving..." : "Approve"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogTrigger asChild>
          <Button size="sm" variant="destructive">
            <X className="mr-2 h-4 w-4" />
            Request Changes
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Changes</DialogTitle>
            <DialogDescription>
              Provide feedback on what needs to be improved
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="reject-feedback">
                Feedback <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="reject-feedback"
                value={rejectFeedback}
                onChange={(e) => setRejectFeedback(e.target.value)}
                placeholder="Please improve the following sections..."
                rows={4}
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRejectOpen(false)}
              disabled={isRejecting}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={handleReject} 
              disabled={isRejecting}
            >
              {isRejecting ? "Requesting..." : "Request Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
