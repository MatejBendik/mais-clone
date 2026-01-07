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
import { Switch } from "@/components/ui/switch";
import { Plus, Loader2 } from "lucide-react";
import { createTerm } from "./actions";
import { toast } from "sonner";

export function CreateTermDialog({
  offeringId,
  components,
  triggerLabel,
}: {
  offeringId: string;
  components: Array<{ id: string; name: string; kind: string }>;
  triggerLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const componentId = formData.get("component_id") as string;
    
    const input = {
      offering_id: offeringId,
      type: formData.get("type") as string,
      starts_at: new Date(formData.get("starts_at") as string).toISOString(),
      duration_min: parseInt(formData.get("duration_min") as string),
      room: formData.get("room") as string,
      capacity: parseInt(formData.get("capacity") as string),
      is_open: formData.get("is_open") === "on",
      component_id: componentId && componentId !== "none" ? componentId : undefined,
    };

    const result = await createTerm(input);
    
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
          {triggerLabel || "Create Term"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Create Exam Term</DialogTitle>
            <DialogDescription>
              Create a new exam term for students to register.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="type">Type</Label>
              <Select name="type" required>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="final">Final Exam</SelectItem>
                  <SelectItem value="practical">Practical</SelectItem>
                  <SelectItem value="presentation">Presentation</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {components.length > 0 && (
              <div className="grid gap-2">
                <Label htmlFor="component_id">Linked Assessment Component (Optional)</Label>
                <Select name="component_id">
                  <SelectTrigger>
                    <SelectValue placeholder="None - not linked to any grade" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {components.map((comp) => (
                      <SelectItem key={comp.id} value={comp.id}>
                        {comp.name} ({comp.kind})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Link this exam term to a grading component for organizational purposes
                </p>
              </div>
            )}
            <div className="grid gap-2">
              <Label htmlFor="starts_at">Date & Time</Label>
              <Input
                id="starts_at"
                name="starts_at"
                type="datetime-local"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="duration_min">Duration (minutes)</Label>
              <Input
                id="duration_min"
                name="duration_min"
                type="number"
                min="15"
                max="480"
                defaultValue="90"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="room">Room</Label>
              <Input
                id="room"
                name="room"
                placeholder="e.g., Room 101"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="capacity">Capacity</Label>
              <Input
                id="capacity"
                name="capacity"
                type="number"
                min="1"
                max="500"
                defaultValue="30"
                required
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="is_open">Registration Open</Label>
              <Switch id="is_open" name="is_open" defaultChecked />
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
                "Create Term"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
