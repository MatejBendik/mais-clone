# Week 6: Supabase Auth + Profiles + Avatars - Implementation Guide

## Overview

This implementation integrates **Supabase Authentication**, **Profiles CRUD**, and **Avatar Uploads** into a Next.js 15 App Router project using:
- **@supabase/ssr** ^0.7.0 for cookie-based session management
- **react-hook-form** ^7.65.0 + **zod** for type-safe form validation
- **Tailwind CSS** v4 and **shadcn/ui** components
- **Row-Level Security (RLS)** for data protection
- **Private Storage Bucket** with signed URLs for avatars

---

## Step-by-Step Setup

### 1. Environment Setup

Create a `.env.local` file in the project root with your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_PUBLIC_KEY
```

**Where to get these values:**
1. Go to [Supabase Dashboard](https://app.supabase.com/)
2. Select your project
3. Navigate to **Settings → API**
4. Copy the **Project URL** and **anon/public** key

**Important:** Never expose the service role key in client code.

---

### 2. Database Setup

Run the SQL script to create the database schema:

1. Open your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Open the file `supabase/sql/week6_profiles_and_storage.sql`
4. Copy and paste the entire content
5. Click **Run**

This will create:
- `profiles` table (1:1 with `auth.users`)
- `updated_at` trigger for automatic timestamp updates
- Row-Level Security (RLS) policies for profiles
- Private `avatars` storage bucket
- Storage RLS policies for avatar uploads

**Verify the setup:**
```sql
-- Check if table exists
SELECT * FROM public.profiles LIMIT 1;

-- Check RLS is enabled
SELECT tablename, rowsecurity FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'profiles';

-- Check storage bucket
SELECT * FROM storage.buckets WHERE id = 'avatars';
```

---

### 3. Install Dependencies

All required dependencies should already be installed. If needed:

```bash
pnpm install
# or
npm install
```

**Key dependencies:**
- `@supabase/supabase-js` ^2.76.1
- `@supabase/ssr` ^0.7.0
- `react-hook-form` ^7.65.0
- `@hookform/resolvers` (for Zod integration)
- `zod` (type-safe validation)

---

### 4. Understanding the Architecture

#### **Server-Side (RSC)**
- `lib/supabase/server.ts` - Server client using cookies
- Session checks in layouts/pages
- Data fetching with `createServerClient()`
- **Docs:** [Supabase SSR with Next.js](https://supabase.com/docs/guides/auth/server-rendered-apps/nextjs)

#### **Client-Side**
- `lib/supabase/client.ts` - Browser client for uploads
- Interactive forms with react-hook-form
- File uploads to Supabase Storage
- **Docs:** [Supabase JavaScript Client](https://supabase.com/docs/reference/javascript/introduction)

#### **Server Actions**
- `app/(auth)/*/actions.ts` - Auth actions (login, register)
- `app/(dashboard)/profile/actions.ts` - Profile CRUD actions
- **Docs:** [Next.js Server Actions](https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations)

#### **Validation**
- `lib/validators/profile.ts` - Zod schemas
- Type-safe forms with react-hook-form + Zod resolver
- **Docs:** [React Hook Form](https://react-hook-form.com/get-started), [Zod](https://zod.dev/?id=basic-usage)

---

### 5. How Authentication Works

#### **Registration Flow**
1. User fills out registration form (`app/(auth)/register/page.tsx`)
2. Form validates with Zod schema
3. Server action calls `supabase.auth.signUp()`
4. On success, creates profile row with `id = auth.users.id`
5. Redirects to login page

**Supabase Docs:** [Auth SignUp](https://supabase.com/docs/reference/javascript/auth-signup)

#### **Login Flow**
1. User enters credentials (`app/(auth)/login/page.tsx`)
2. Server action calls `supabase.auth.signInWithPassword()`
3. Session cookie is set automatically by `@supabase/ssr`
4. Redirects to dashboard

**Supabase Docs:** [Auth SignIn](https://supabase.com/docs/reference/javascript/auth-signinwithpassword)

#### **Session Protection**
- `app/(dashboard)/layout.tsx` checks session on server
- If no user, redirects to `/login`
- Uses `redirect()` from Next.js
- **Docs:** [Next.js Redirect](https://nextjs.org/docs/app/api-reference/functions/redirect)

#### **Logout**
- Server action in `app/(dashboard)/actions.ts`
- Calls `supabase.auth.signOut()`
- Clears session cookie
- Redirects to `/login`

---

### 6. Profile CRUD

#### **Fetch Profile (Server)**
```typescript
// In app/(dashboard)/profile/page.tsx
const supabase = await createServerClient();
const { data: user } = await supabase.auth.getUser();

const { data: profile } = await supabase
  .from('profiles')
  .select('*')
  .eq('id', user.id)
  .single();
```

#### **Update Profile (Server Action)**
```typescript
// In app/(dashboard)/profile/actions.ts
export async function updateProfile(formData: FormData) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  // Validate with Zod
  const validation = profileSchema.safeParse(data);
  
  // Update database
  await supabase
    .from('profiles')
    .update(validation.data)
    .eq('id', user.id);
    
  revalidatePath('/profile');
}
```

#### **Form Component (Client)**
- Uses `react-hook-form` with `zodResolver`
- Prefills with server-fetched data
- Shows validation errors inline
- Displays success/error toasts with `sonner`

---

### 7. Avatar Uploads

#### **How It Works**
1. User selects image file (client component)
2. Client validates file (type, size)
3. Upload to `avatars/<userId>/avatar.<ext>` using browser client
4. Server action updates `profiles.avatar_path`
5. Display using **signed URL** (bucket is private)
6. Cache-busting with `?v=<timestamp>`

**File Structure:**
```typescript
// Client-side upload
import { uploadAvatar } from '@/lib/supabase/storage';
const result = await uploadAvatar(file, userId);

// Server action to save path
await updateAvatarPath(result.path);

// Get signed URL for display
const avatarUrl = await getSignedAvatarUrl(profile.avatar_path);
```

**Storage Docs:**
- [Storage Policies](https://supabase.com/docs/guides/storage#policies)
- [Signed URLs](https://supabase.com/docs/reference/javascript/storage-from-createsignedurl)

#### **Security**
- Bucket is **private** (public = false)
- RLS policies restrict access to `avatars/<auth.uid()>/*`
- Users can only read/write their own files
- Signed URLs expire after 1 hour

---

### 8. Row-Level Security (RLS)

All data access is protected by RLS policies:

#### **Profiles Table**
```sql
-- Users can only read their own profile
auth.uid() = id

-- Users can only insert their own profile
auth.uid() = id

-- Users can only update their own profile
auth.uid() = id
```

#### **Storage (avatars bucket)**
```sql
-- Users can only access files in their own folder
(storage.foldername(name))[1] = auth.uid()::text
```

**Testing RLS:**
Try accessing another user's profile or avatar - access will be denied.

**RLS Docs:** [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)

---

### 9. Run the Application

Start the development server:

```bash
pnpm dev
# or
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

---

## Manual Testing Script

### Test 1: Registration & Authentication
1. Navigate to `/register`
2. Fill out the form with valid data
3. Submit and verify redirect to login
4. Check Supabase dashboard: `auth.users` has new user
5. Check Supabase dashboard: `profiles` has matching row

### Test 2: Login & Session
1. Navigate to `/login`
2. Enter credentials and submit
3. Verify redirect to dashboard
4. Check that you can access `/profile`
5. Try accessing `/profile` in incognito (should redirect to login)

### Test 3: Profile CRUD
1. Navigate to `/profile`
2. Verify profile fields display current data
3. Edit some fields (name, phone, etc.)
4. Click Save
5. Refresh page - changes should persist
6. Check Supabase dashboard: `profiles` table updated

### Test 4: Avatar Upload
1. Navigate to `/profile`
2. Click the camera icon on avatar
3. Select an image file (JPG, PNG, or WebP under 2MB)
4. Upload completes
5. Avatar displays immediately
6. Refresh page - avatar persists (with cache busting)
7. Check Supabase Storage: file exists in `avatars/<userId>/`

### Test 5: RLS Security
1. Open browser DevTools → Network
2. Note your user ID from profile
3. Try to fetch another user's profile (change ID in request)
4. Should receive 403 or empty response (RLS blocks it)
5. Try to access another user's avatar path
6. Access denied (RLS enforced)

### Test 6: Logout
1. Click user menu (top right)
2. Click "Sign out"
3. Verify redirect to `/login`
4. Try accessing `/profile` - should redirect to login

---

## Key Files Reference

### Supabase Helpers
- `lib/supabase/server.ts` - Server client (cookies)
- `lib/supabase/client.ts` - Browser client (uploads)
- `lib/supabase/storage.ts` - Storage helpers

### Authentication
- `app/(auth)/login/page.tsx` - Login form
- `app/(auth)/login/actions.ts` - Login server action
- `app/(auth)/register/page.tsx` - Registration form
- `app/(auth)/register/actions.ts` - Register server action

### Dashboard
- `app/(dashboard)/layout.tsx` - Auth protection
- `app/(dashboard)/actions.ts` - Logout action

### Profile
- `app/(dashboard)/profile/page.tsx` - Server component (data fetch)
- `app/(dashboard)/profile/profile-form.tsx` - Client form component
- `app/(dashboard)/profile/actions.ts` - Profile CRUD actions

### Validation & Types
- `lib/validators/profile.ts` - Zod schemas
- `types/db.ts` - TypeScript types

### UI Components
- `components/layout/user-menu.tsx` - User dropdown with logout
- `components/ui/*` - shadcn/ui components

---

## Troubleshooting

### "Failed to fetch session"
- Check `.env.local` has correct Supabase URL and key
- Verify environment variables start with `NEXT_PUBLIC_`
- Restart dev server after changing env vars

### "Row not found" on profile fetch
- Profile row may not exist yet
- The code auto-creates profile on first login
- Check Supabase dashboard: `profiles` table

### Avatar upload fails
- Verify `avatars` bucket exists (check Supabase Storage)
- Check file size < 2MB
- Check file type is PNG, JPEG, or WebP
- Verify storage RLS policies are created

### RLS policy errors
- Re-run the SQL script from step 2
- Check policies exist: Supabase Dashboard → Authentication → Policies
- Verify `auth.uid()` matches your user ID

### Type errors
- Run `pnpm tsc --noEmit` to check TypeScript
- Ensure `@/types/db.ts` is properly typed
- Check Supabase client uses `Database` generic

---

## Technology Stack

| Technology | Version | Purpose | Documentation |
|------------|---------|---------|---------------|
| Next.js | 15.5.6 | App Router, RSC | [Docs](https://nextjs.org/docs) |
| React | 19.1.0 | UI Library | [Docs](https://react.dev/) |
| TypeScript | ^5 | Type Safety | [Docs](https://www.typescriptlang.org/docs/) |
| Supabase JS | ^2.76.1 | Database Client | [Docs](https://supabase.com/docs/reference/javascript/introduction) |
| Supabase SSR | ^0.7.0 | Cookie Auth | [Docs](https://supabase.com/docs/guides/auth/server-rendered-apps/nextjs) |
| React Hook Form | ^7.65.0 | Form Management | [Docs](https://react-hook-form.com/get-started) |
| Zod | latest | Validation | [Docs](https://zod.dev/?id=basic-usage) |
| Tailwind CSS | ^4 | Styling | [Docs](https://tailwindcss.com/docs/installation) |
| shadcn/ui | latest | UI Components | [Docs](https://ui.shadcn.com/) |

---

## Official Documentation References

### Supabase
- **SSR with Next.js:** https://supabase.com/docs/guides/auth/server-rendered-apps/nextjs
- **Auth SignUp:** https://supabase.com/docs/reference/javascript/auth-signup
- **Auth SignIn:** https://supabase.com/docs/reference/javascript/auth-signinwithpassword
- **Storage Policies:** https://supabase.com/docs/guides/storage#policies
- **Signed URLs:** https://supabase.com/docs/reference/javascript/storage-from-createsignedurl
- **Row-Level Security:** https://supabase.com/docs/guides/database/postgres/row-level-security

### Next.js
- **App Router:** https://nextjs.org/docs/app
- **Server Actions:** https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations
- **Redirect:** https://nextjs.org/docs/app/api-reference/functions/redirect

### Forms & Validation
- **React Hook Form:** https://react-hook-form.com/get-started
- **Zod:** https://zod.dev/?id=basic-usage

### Styling
- **Tailwind CSS v4:** https://tailwindcss.com/docs/installation
- **shadcn/ui:** https://ui.shadcn.com/

---

## Acceptance Criteria ✅

- [x] **Typesafe end-to-end** - No `any` types, Zod schemas match DB
- [x] **RLS active** - Users can only access their own data
- [x] **Auth complete** - Register, login, logout, protected routes
- [x] **Profile CRUD** - Server fetch, client form, server actions
- [x] **Avatar uploads** - Private bucket, signed URLs, cache busting
- [x] **UI preserved** - Responsive, accessible, shadcn/ui components

---

## Next Steps

1. **Email Confirmation:** Enable in Supabase Auth settings
2. **Password Reset:** Add forgot password flow
3. **Profile Validation:** Add more business rules
4. **Image Optimization:** Resize/compress avatars on upload
5. **Audit Logs:** Track profile changes
6. **Social Auth:** Add OAuth providers (Google, GitHub, etc.)

---

## Support

For issues or questions:
- Check the Supabase Dashboard logs
- Review browser DevTools → Console/Network
- Consult official documentation links above
- Check `docs/agent/` folder for detailed specs

---

**Implementation completed:** Week 6 - Supabase Auth + Profiles + Avatars ✨
