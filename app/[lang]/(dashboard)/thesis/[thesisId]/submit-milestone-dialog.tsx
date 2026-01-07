"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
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
import { Input } from "@/components/ui/input";
import { Upload, X } from "lucide-react";
import { submitMilestone } from "./actions";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface SubmitMilestoneDialogProps {
  milestoneId: string;
  thesisId: string;
  milestoneName: string;
  hasSubmission: boolean;
  submissionStatus?: string;
}

export function SubmitMilestoneDialog({
  milestoneId,
  thesisId,
  milestoneName,
  hasSubmission,
  submissionStatus,
}: SubmitMilestoneDialogProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const router = useRouter();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
      
      // Check if any file exceeds the limit
      const oversizedFile = files.find(file => file.size > MAX_FILE_SIZE);
      if (oversizedFile) {
        toast.error(`File "${oversizedFile.name}" exceeds 10MB limit`);
        e.target.value = ""; // Clear the input
        return;
      }
      
      setSelectedFiles(files);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(files => files.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (selectedFiles.length === 0) {
      toast.error("Please select at least one file to upload");
      return;
    }

    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    formData.append("milestone_id", milestoneId);
    formData.append("thesis_id", thesisId);
    
    // Append all files
    selectedFiles.forEach(file => {
      formData.append("files", file);
    });

    const result = await submitMilestone(formData);

    if (result.ok) {
      toast.success(result.message);
      setOpen(false);
      setSelectedFiles([]);
      router.refresh();
    } else {
      toast.error(result.message);
    }

    setIsSubmitting(false);
  };

  const isDisabled = hasSubmission && submissionStatus !== "changes_requested";
  const buttonText = hasSubmission
    ? submissionStatus === "accepted"
      ? "Approved"
      : submissionStatus === "pending"
      ? "Pending Review"
      : "Resubmit"
    : "Submit";

  const buttonVariant = hasSubmission
    ? submissionStatus === "accepted"
      ? "default"
      : submissionStatus === "pending"
      ? "secondary"
      : "outline"
    : "default";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" disabled={isDisabled} variant={buttonVariant as any}>
          <Upload className="mr-2 h-4 w-4" />
          {buttonText}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Submit Milestone</DialogTitle>
            <DialogDescription>
              Submit your work for: {milestoneName}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="files">
                Upload Files <span className="text-red-500">*</span>
              </Label>
              <Input
                id="files"
                type="file"
                multiple
                onChange={handleFileChange}
                accept=".pdf,.doc,.docx,.txt"
                className="cursor-pointer"
              />
              <p className="text-xs text-muted-foreground">
                Accepted formats: PDF, DOC, DOCX, TXT. Maximum file size: 10MB per file.
              </p>
              {selectedFiles.length > 0 && (
                <div className="mt-2 space-y-2">
                  {selectedFiles.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 bg-muted rounded text-sm"
                    >
                      <span className="truncate">{file.name}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="note">Note (Optional)</Label>
              <Textarea
                id="note"
                name="note"
                placeholder="Add any notes or comments about your submission..."
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Submitting..." : "Submit"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
