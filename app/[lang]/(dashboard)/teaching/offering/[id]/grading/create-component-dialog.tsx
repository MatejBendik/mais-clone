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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Loader2 } from "lucide-react";
import { createComponent } from "./actions";
import { toast } from "sonner";

export function CreateComponentDialog({
  offeringId,
  triggerLabel,
}: {
  offeringId: string;
  triggerLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const input = {
      offering_id: offeringId,
      name: formData.get("name") as string,
      weight_pct: parseInt(formData.get("weight_pct") as string),
      kind: formData.get("kind") as string,
      max_points: parseInt(formData.get("max_points") as string),
      order_index: 0,
    };

    const result = await createComponent(input);
    
    if (result.ok) {
      toast.success(result.message);
      setOpen(false);
      (e.target as HTMLFormElement).reset();
    } else {
      toast.error(result.message);
    }
    
    setIsLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          {triggerLabel || "Add Component"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Create Assessment Component</DialogTitle>
            <DialogDescription>
              Add a new component to the grading scheme. Weights must sum to 100%.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Component Name</Label>
              <Input
                id="name"
                name="name"
                placeholder="e.g., Midterm Exam"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="kind">Kind</Label>
              <Select name="kind" required>
                <SelectTrigger>
                  <SelectValue placeholder="Select kind" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="continuous">Continuous Assessment</SelectItem>
                  <SelectItem value="final">Final Assessment</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="weight_pct">Weight (%)</Label>
                <Input
                  id="weight_pct"
                  name="weight_pct"
                  type="number"
                  min="1"
                  max="100"
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="max_points">Max Points</Label>
                <Input
                  id="max_points"
                  name="max_points"
                  type="number"
                  min="1"
                  defaultValue="100"
                  required
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Component"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
