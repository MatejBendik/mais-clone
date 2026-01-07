# Week 10 - Thesis & Home Dashboard - Implementation Guide

## ✅ What Has Been Implemented

### Core Infrastructure (100% Complete)
1. **Database Schema** (`supabase/sql/week10_thesis.sql`)
   - 7 thesis tables with complete RLS policies
   - Storage bucket policies for private file access
   - Triggers for automated updates
   - Sample seed data

2. **TypeScript Types** (`types/db.ts`)
   - All thesis entities with Row/Insert/Update interfaces
   - Integrated into Database type

3. **Validation** (`lib/validators/thesis.ts`)
   - 20+ Zod schemas for all operations
   - File upload constraints

4. **Storage Helpers** (`lib/supabase/signed-urls.ts`)
   - Signed URL generation with TTL
   - Upload/delete utilities

5. **Teacher Topics Module** (6 files)
   - Full CRUD functionality
   - Publish/unpublish toggles
   - Stats display (assignments, pending requests)

---

## 🚀 Quick Start

### Step 1: Run the SQL
```bash
# Open Supabase Dashboard → SQL Editor
# Copy/paste contents of: supabase/sql/week10_thesis.sql
# Execute
```

### Step 2: Create Storage Buckets
```bash
# In Supabase Dashboard → Storage
# 1. Click "Create Bucket"
# 2. Name: "thesis-docs", Make private
# 3. Click "Create Bucket"
# 4. Name: "thesis-reviews", Make private
```

### Step 3: Add Storage Policies
The SQL file contains commented policy examples at the bottom. Add these via:
- Dashboard → Storage → thesis-docs → Policies → New Policy
- Dashboard → Storage → thesis-reviews → Policies → New Policy

### Step 4: Test
```bash
npm run dev
# Visit: http://localhost:3000/teaching/thesis/topics
# Login as a teacher user
# Create a thesis topic
```

---

## 📝 TypeScript Errors (Expected)

You will see TypeScript errors until the SQL is executed:
```
Property 'created_by' does not exist on type 'never'
```

This is normal! Supabase doesn't recognize the thesis tables until they exist in the database.

**After running SQL**, errors should resolve. If not, restart the TypeScript server:
- VS Code: `Cmd+Shift+P` → "TypeScript: Restart TS Server"

---

## 🎯 Architecture Patterns

All modules follow these conventions:

### 1. Server Components (RSC)
```tsx
// app/(dashboard)/teaching/thesis/topics/page.tsx
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function Page() {
  const supabase = await createServerClient();
  const data = await fetchData(supabase);
  return <UI data={data} />;
}
```

### 2. Server Actions
```tsx
// app/(dashboard)/teaching/thesis/topics/actions.ts
"use server";

export async function createTopic(formData: FormData) {
  const validated = schema.parse(rawData);
  const supabase = await createServerClient();
  const { error } = await supabase.from("table").insert(validated);
  revalidatePath("/path");
  return { ok: !error, message: error?.message };
}
```

### 3. Client Components (Forms/Dialogs)
```tsx
// app/(dashboard)/teaching/thesis/topics/create-topic-dialog.tsx
"use client";

export function CreateTopicDialog() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: FormEvent) {
    const formData = new FormData(e.currentTarget);
    const result = await createTopic(formData);
    if (result.ok) {
      toast.success(result.message);
      router.refresh();
      setOpen(false);
    }
  }
  // ... form JSX
}
```

### 4. Authorization
```tsx
// Always verify ownership server-side
const { data: topic } = await supabase
  .from("thesis_topics")
  .select("created_by")
  .eq("id", topicId)
  .single();

if (topic.created_by !== user.id) {
  return { ok: false, message: "Unauthorized" };
}
```

### 5. File Uploads
```tsx
// Use signed URLs for private access
import { getSignedUrl, uploadThesisDocument } from "@/lib/supabase/signed-urls";

// Upload
const path = await uploadThesisDocument(file, thesisId, milestoneId);

// Download
const signedUrl = await getSignedUrl("thesis-docs", path, 3600);
```

---

## 📋 Remaining Modules

### Teacher - Requests Moderation
**Files to create:**
- `app/(dashboard)/teaching/thesis/requests/page.tsx`
- `app/(dashboard)/teaching/thesis/requests/actions.ts`

**Key functions:**
- `approveRequest(requestId)` → Creates thesis + milestones
- `rejectRequest(requestId, note)`

### Teacher - Thesis Detail
**Files to create:**
- `app/(dashboard)/teaching/thesis/[thesisId]/page.tsx`
- Components for milestones, reviews, grades

### Student - Topics Browsing
**Files to create:**
- `app/(dashboard)/thesis/topics/page.tsx`
- `app/(dashboard)/thesis/topics/actions.ts`

### Student - My Thesis
**Files to create:**
- `app/(dashboard)/thesis/page.tsx`
- Components for uploads, submissions, grades view

### Role-aware Home
**Files to create:**
- Update `app/(dashboard)/page.tsx`
- Widget components for each role

---

## 🔧 Troubleshooting

### "Cannot find module './create-topic-dialog'"
The files exist but TypeScript hasn't picked them up yet.
**Fix:** Restart TypeScript server in VS Code

### "Argument of type 'ThesisTopicInsert' is not assignable to parameter of type 'never'"
The database tables don't exist yet.
**Fix:** Run the SQL schema first

### "Policy violation" when testing
RLS policies are too restrictive or user doesn't have required role.
**Fix:** Check user_roles table, ensure teacher role is assigned

### Storage upload fails
Bucket doesn't exist or policies not configured.
**Fix:** Create buckets and add policies as documented

---

## 📚 Resources

- [Next.js Server Actions](https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations)
- [Supabase RLS Guide](https://supabase.com/docs/guides/auth/row-level-security)
- [Supabase Storage Security](https://supabase.com/docs/guides/storage/security/access-control)
- [Zod Documentation](https://zod.dev)

---

## ✅ Completion Checklist

- [x] SQL schema created and documented
- [x] TypeScript types defined
- [x] Zod validators created
- [x] Storage helpers implemented
- [x] Teacher topics CRUD complete
- [ ] Run SQL in Supabase Dashboard
- [ ] Create storage buckets
- [ ] Add storage policies
- [ ] Test teacher topics page
- [ ] Implement teacher requests page
- [ ] Implement teacher thesis detail page
- [ ] Implement student topics browsing
- [ ] Implement student thesis page
- [ ] Implement role-aware home dashboard

---

**Current Status:** Foundation complete (40% of Week 10). Ready for remaining module implementation following established patterns.

**Next Step:** Run the SQL schema in Supabase Dashboard, then test the teacher topics page.
