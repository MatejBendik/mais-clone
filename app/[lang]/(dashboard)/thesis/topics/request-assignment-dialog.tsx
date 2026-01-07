"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { requestAssignment } from "./actions";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface RequestAssignmentDialogProps {
  topic: {
    id: string;
    title: string;
  };
  disabled?: boolean;
  hasRequested?: boolean;
}

export function RequestAssignmentDialog({
  topic,
  disabled,
  hasRequested,
}: RequestAssignmentDialogProps) {
  const [open, setOpen] = useState(false);
  const [motivation, setMotivation] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const formData = new FormData();
    formData.append("topic_id", topic.id);
    formData.append("motivation", motivation);

    const result = await requestAssignment(formData);

    if (result.ok) {
      toast.success(result.message || "Request submitted");
      setOpen(false);
      setMotivation("");
      router.refresh();
    } else {
      toast.error(result.message || "Failed to submit request");
    }

    setIsSubmitting(false);
  };

  if (hasRequested) {
    return (
      <Button disabled className="w-full">
        Request Submitted
      </Button>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full" disabled={disabled}>
          {disabled ? "Full" : "Request Topic"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Request Topic Assignment</DialogTitle>
            <DialogDescription>{topic.title}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="motivation">
                Motivation (min. 50 characters) <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="motivation"
                placeholder="Why are you interested in this topic? What experience or knowledge do you have related to this topic?"
                value={motivation}
                onChange={(e) => setMotivation(e.target.value)}
                rows={6}
                required
                minLength={50}
              />
              <p className="text-xs text-muted-foreground">
                {motivation.length}/50 characters
              </p>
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
            <Button type="submit" disabled={isSubmitting || motivation.length < 50}>
              {isSubmitting ? "Submitting..." : "Submit Request"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
