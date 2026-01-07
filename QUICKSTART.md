# Quick Start Guide

## Setup (5 minutes)

### 1. Environment
```bash
# Copy and edit with your Supabase credentials
cp .env.example .env.local
```

### 2. Database
1. Open [Supabase Dashboard](https://app.supabase.com/)
2. Go to **SQL Editor**
3. Run `supabase/sql/week6_profiles_and_storage.sql`

### 3. Start Dev Server
```bash
pnpm dev
```

Visit: http://localhost:3000

---

## Test Flow

1. **Register:** `/register` → Create account
2. **Login:** `/login` → Sign in
3. **Profile:** `/profile` → Edit and upload avatar
4. **Logout:** User menu → Sign out

---

## Key Files

**Auth:**
- `app/(auth)/login/` - Login page + action
- `app/(auth)/register/` - Register page + action

**Profile:**
- `app/(dashboard)/profile/page.tsx` - Server component
- `app/(dashboard)/profile/profile-form.tsx` - Client form
- `app/(dashboard)/profile/actions.ts` - CRUD actions

**Supabase:**
- `lib/supabase/server.ts` - Server client (cookies)
- `lib/supabase/client.ts` - Browser client
- `lib/supabase/storage.ts` - Avatar uploads

**Types:**
- `lib/validators/profile.ts` - Zod schemas
- `types/db.ts` - Database types

---

## Documentation

📚 **Full Tutorial:** `docs/TUTORIAL.md`  
✅ **Implementation Status:** `docs/IMPLEMENTATION_COMPLETE.md`  
📖 **Agent Instructions:** `docs/agent/` folder

---

## Troubleshooting

**"Failed to fetch"**  
→ Check `.env.local` has correct Supabase URL/key

**Profile not found**  
→ Auto-created on first login, check Supabase dashboard

**Avatar upload fails**  
→ Verify `avatars` bucket exists in Supabase Storage

**Type errors**  
→ Run `pnpm tsc --noEmit` to check

---

## Tech Stack

- Next.js 15.5.6 (App Router)
- React 19.1.0
- Supabase (Auth + Database + Storage)
- TypeScript + Zod
- React Hook Form
- Tailwind CSS v4 + shadcn/ui

---

**Ready to use!** ✨
