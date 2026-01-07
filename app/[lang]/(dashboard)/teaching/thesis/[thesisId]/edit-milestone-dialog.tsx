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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateMilestone } from "./actions";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";

interface EditMilestoneDialogProps {
  milestone: {
    id: string;
    name: string;
    due_at: string | null;
    required: boolean;
  };
}

export function EditMilestoneDialog({ milestone }: EditMilestoneDialogProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    formData.append("milestone_id", milestone.id);

    const result = await updateMilestone(formData);

    if (result.ok) {
      toast.success(result.message || "Milestone updated");
      setOpen(false);
      router.refresh();
    } else {
      toast.error(result.message || "Failed to update milestone");
    }

    setIsSubmitting(false);
  };

  // Format date for input field (YYYY-MM-DD)
  const formattedDueAt = milestone.due_at ? new Date(milestone.due_at).toISOString().split('T')[0] : "";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Pencil className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Edit Milestone</DialogTitle>
            <DialogDescription>
              Update milestone details and due date
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">
                Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                name="name"
                defaultValue={milestone.name}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="due_at">Due Date</Label>
              <Input
                id="due_at"
                name="due_at"
                type="date"
                defaultValue={formattedDueAt}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="required" className="flex items-center gap-2">
                <input
                  id="required"
                  name="required"
                  type="checkbox"
                  defaultChecked={milestone.required}
                  value="true"
                  className="h-4 w-4"
                />
                Required milestone
              </Label>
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
              {isSubmitting ? "Updating..." : "Update Milestone"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
