"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { MoreHorizontal, CheckCircle, XCircle, Unlock, MessageSquare } from "lucide-react";
import {
  acceptApplication,
  rejectApplication,
  unlockForEdit,
  addAdminNote,
} from "../actions";

interface ApplicationActionsProps {
  application: any;
}

export function ApplicationActions({ application }: ApplicationActionsProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [showNoteDialog, setShowNoteDialog] = useState(false);
  const [note, setNote] = useState("");
  const [action, setAction] = useState<"accept" | "reject" | "unlock" | "note" | null>(null);

  const canBeAccepted = application.status === "submitted" || application.status === "under_review";
  const canBeRejected = application.status === "submitted" || application.status === "under_review";
  const canBeUnlocked = application.status === "submitted" || application.status === "under_review";

  async function handleAction(actionType: "accept" | "reject" | "unlock") {
    setIsLoading(true);
    try {
      let result;
      switch (actionType) {
        case "accept":
          result = await acceptApplication(application.id);
          break;
        case "reject":
          result = await rejectApplication(application.id);
          break;
        case "unlock":
          result = await unlockForEdit(application.id, "Unlocked by admin for editing");
          break;
      }

      if (result.ok) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error("An unexpected error occurred");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleAddNote() {
    if (!note.trim()) {
      toast.error("Please enter a note");
      return;
    }

    setIsLoading(true);
    try {
      const result = await addAdminNote(application.id, note);
      if (result.ok) {
        toast.success(result.message);
        setNote("");
        setShowNoteDialog(false);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error("An unexpected error occurred");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" disabled={isLoading}>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {canBeAccepted && (
            <DropdownMenuItem
              onClick={() => handleAction("accept")}
              className="text-green-600"
            >
              <CheckCircle className="mr-2 h-4 w-4" />
              Accept Application
            </DropdownMenuItem>
          )}
          {canBeRejected && (
            <DropdownMenuItem
              onClick={() => handleAction("reject")}
              className="text-destructive"
            >
              <XCircle className="mr-2 h-4 w-4" />
              Reject Application
            </DropdownMenuItem>
          )}
          {canBeUnlocked && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => handleAction("unlock")}>
                <Unlock className="mr-2 h-4 w-4" />
                Unlock for Edit
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setShowNoteDialog(true)}>
            <MessageSquare className="mr-2 h-4 w-4" />
            Add Note
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={showNoteDialog} onOpenChange={setShowNoteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Admin Note</DialogTitle>
            <DialogDescription>
              Add a note to this application. The student will not see this note.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              placeholder="Enter your note here..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNoteDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddNote} disabled={isLoading}>
              {isLoading ? "Saving..." : "Save Note"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
