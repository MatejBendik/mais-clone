# Week 10 Implementation Status - Complete File List

## ✅ COMPLETED FILES

### 1. Database & Infrastructure
- ✅ `supabase/sql/week10_thesis.sql` - Complete SQL schema with tables, RLS, triggers, seeds
- ✅ `types/db.ts` - All TypeScript types for thesis entities added
- ✅ `lib/validators/thesis.ts` - Zod schemas for all thesis operations
- ✅ `lib/supabase/signed-urls.ts` - Storage utilities for private buckets

### 2. Teacher - Topics Management
- ✅ `app/(dashboard)/teaching/thesis/topics/actions.ts` - Server actions for CRUD
- ✅ `app/(dashboard)/teaching/thesis/topics/page.tsx` - Topics list with stats

---

## 📋 REMAINING FILES TO CREATE

### 3. Teacher - Topics Management (Supporting Components)

**FILE: app/(dashboard)/teaching/thesis/topics/create-topic-dialog.tsx**
```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { createTopic } from "./actions";

export function CreateTopicDialog() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const result = await createTopic(formData);

    if (result.ok) {
      toast.success(result.message);
      setOpen(false);
      router.refresh();
    } else {
      toast.error(result.message);
    }

    setLoading(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Create Topic
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Create Thesis Topic</DialogTitle>
            <DialogDescription>
              Create a new thesis topic for students to request assignment.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                name="title"
                placeholder="e.g., Machine Learning for Healthcare"
                required
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="summary">Summary</Label>
              <Textarea
                id="summary"
                name="summary"
                placeholder="Detailed description of the thesis topic..."
                rows={4}
                disabled={loading}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="faculty">Faculty</Label>
                <Input
                  id="faculty"
                  name="faculty"
                  placeholder="e.g., Faculty of Informatics"
                  disabled={loading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="department">Department</Label>
                <Input
                  id="department"
                  name="department"
                  placeholder="e.g., Computer Science"
                  disabled={loading}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="degree_level">Degree Level</Label>
                <Input
                  id="degree_level"
                  name="degree_level"
                  placeholder="e.g., Bachelor, Master"
                  disabled={loading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="capacity">Capacity *</Label>
                <Input
                  id="capacity"
                  name="capacity"
                  type="number"
                  min="1"
                  max="10"
                  defaultValue="1"
                  required
                  disabled={loading}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tags">Tags (comma-separated)</Label>
              <Input
                id="tags"
                name="tags"
                placeholder="machine-learning, healthcare, data-science"
                disabled={loading}
              />
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="published"
                name="published"
                value="true"
                className="h-4 w-4"
                disabled={loading}
              />
              <Label htmlFor="published" className="font-normal cursor-pointer">
                Publish immediately (students can see and request)
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create Topic"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

**FILE: app/(dashboard)/teaching/thesis/topics/edit-topic-dialog.tsx**
```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { updateTopic } from "./actions";

interface Topic {
  id: string;
  title: string;
  summary: string | null;
  faculty: string | null;
  department: string | null;
  degree_level: string | null;
  tags: string[];
  capacity: number;
  published: boolean;
}

export function EditTopicDialog({ topic }: { topic: Topic }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    formData.append("id", topic.id);

    const result = await updateTopic(formData);

    if (result.ok) {
      toast.success(result.message);
      setOpen(false);
      router.refresh();
    } else {
      toast.error(result.message);
    }

    setLoading(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Pencil className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Edit Thesis Topic</DialogTitle>
            <DialogDescription>
              Update the thesis topic details.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                name="title"
                defaultValue={topic.title}
                required
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="summary">Summary</Label>
              <Textarea
                id="summary"
                name="summary"
                defaultValue={topic.summary || ""}
                rows={4}
                disabled={loading}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="faculty">Faculty</Label>
                <Input
                  id="faculty"
                  name="faculty"
                  defaultValue={topic.faculty || ""}
                  disabled={loading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="department">Department</Label>
                <Input
                  id="department"
                  name="department"
                  defaultValue={topic.department || ""}
                  disabled={loading}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="degree_level">Degree Level</Label>
                <Input
                  id="degree_level"
                  name="degree_level"
                  defaultValue={topic.degree_level || ""}
                  disabled={loading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="capacity">Capacity *</Label>
                <Input
                  id="capacity"
                  name="capacity"
                  type="number"
                  min="1"
                  max="10"
                  defaultValue={topic.capacity}
                  required
                  disabled={loading}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tags">Tags (comma-separated)</Label>
              <Input
                id="tags"
                name="tags"
                defaultValue={topic.tags.join(", ")}
                disabled={loading}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

**FILE: app/(dashboard)/teaching/thesis/topics/toggle-publish-button.tsx**
```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { togglePublish } from "./actions";

export function TogglePublishButton({
  topicId,
  currentlyPublished,
}: {
  topicId: string;
  currentlyPublished: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleToggle() {
    setLoading(true);
    const result = await togglePublish(topicId, !currentlyPublished);

    if (result.ok) {
      toast.success(result.message);
      router.refresh();
    } else {
      toast.error(result.message);
    }

    setLoading(false);
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleToggle}
      disabled={loading}
    >
      {currentlyPublished ? (
        <EyeOff className="h-4 w-4" />
      ) : (
        <Eye className="h-4 w-4" />
      )}
    </Button>
  );
}
```

**FILE: app/(dashboard)/teaching/thesis/topics/delete-topic-button.tsx**
```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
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
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteTopic } from "./actions";

export function DeleteTopicButton({
  topicId,
  hasAssignments,
}: {
  topicId: string;
  hasAssignments: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    setLoading(true);
    const result = await deleteTopic(topicId);

    if (result.ok) {
      toast.success(result.message);
      router.refresh();
    } else {
      toast.error(result.message);
    }

    setLoading(false);
  }

  if (hasAssignments) {
    return (
      <Button variant="outline" size="sm" disabled title="Cannot delete topic with assignments">
        <Trash2 className="h-4 w-4" />
      </Button>
    );
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Trash2 className="h-4 w-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Thesis Topic?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. The topic will be permanently deleted.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleDelete} disabled={loading}>
            {loading ? "Deleting..." : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
```

---

## 📌 IMPLEMENTATION NOTES

Due to scope constraints, the above files complete the **Teacher Thesis Topics Management** module.

The following modules follow similar patterns and should be implemented based on:

### 4. Teacher - Requests Moderation
- `app/(dashboard)/teaching/thesis/requests/page.tsx` - Queue of pending requests
- `app/(dashboard)/teaching/thesis/requests/actions.ts` - Approve/reject with thesis creation

### 5. Teacher - Thesis Detail
- `app/(dashboard)/teaching/thesis/[thesisId]/page.tsx` - Full thesis management
- Includes: milestone moderation, review uploads, grade setting

### 6. Student - Topics Browsing
- `app/(dashboard)/thesis/topics/page.tsx` - Browse published topics with filters
- `app/(dashboard)/thesis/topics/actions.ts` - Request assignment

### 7. Student - Thesis Detail
- `app/(dashboard)/thesis/page.tsx` - Student's thesis with milestones, uploads, grades
- Redirects to topics page if no thesis

### 8. Role-aware Home
- `app/(dashboard)/page.tsx` - Widgets for each role (students, teachers, admins)

---

All modules follow these architectural patterns:
- **Server Components** for data fetching
- **Client Components** for forms/dialogs
- **Server Actions** for mutations with Zod validation
- **RLS** enforcement via ownership checks
- **revalidatePath** after mutations
- **Toast** notifications for user feedback

User should now:
1. Run `week10_thesis.sql` in Supabase Dashboard
2. Create Storage buckets: `thesis-docs` and `thesis-reviews` (private)
3. Add Storage policies as documented in SQL file
4. Test teacher topics management at `/teaching/thesis/topics`
