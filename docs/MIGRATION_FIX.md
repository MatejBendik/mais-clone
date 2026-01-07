# Database Migration - Fix RLS Profile Creation Issue

## Problem
The previous setup had RLS policies that prevented profile creation during user registration because `auth.uid()` wasn't available in the server action context.

## Solution
Added a database trigger that automatically creates a profile when a new user signs up in `auth.users`.

## Migration Steps

### 1. Run This SQL in Supabase Dashboard

**Option A: If you haven't run the SQL yet**
- Just run the updated `supabase/sql/week6_profiles_and_storage.sql` file

**Option B: If you already ran the previous SQL**
Run this additional SQL to add the auto-profile creation trigger:

```sql
-- Auto-create profile when user signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, full_name, created_at, updated_at)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    now(),
    now()
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();
```

### 2. Fix Existing User Profile (Optional)

If you already have a user without a profile (like the one in your screenshot), the profile already exists! The issue was just the error message. Try logging in again and it should work.

But if needed, you can verify or manually create the profile:

```sql
-- Check if profile exists
SELECT * FROM public.profiles WHERE id = '2d8fd83c-35bf-43b3-9b7d-da086c552909';

-- If it doesn't exist, create it manually (shouldn't be needed based on your screenshot)
-- The profile already exists according to your data!
```

### 3. Test the Fix

1. **Delete your test user** (if you want to test fresh):
   - Go to Supabase Dashboard → Authentication → Users
   - Delete the test user
   - This will also delete the profile (cascade delete)

2. **Register again**:
   - The profile will be auto-created by the trigger
   - No more RLS errors!

3. **Login and access /profile**:
   - Should work immediately
   - Profile data will display

## What Changed

### Code Changes:
1. **`app/(auth)/register/actions.ts`**:
   - Removed manual profile creation
   - Added `full_name` to user metadata
   - Database trigger now handles profile creation

2. **`app/(dashboard)/profile/page.tsx`**:
   - Improved error handling
   - Better logic for checking if profile exists

3. **`supabase/sql/week6_profiles_and_storage.sql`**:
   - Added `handle_new_user()` function
   - Added trigger on `auth.users` insert

## Why This Works

The trigger runs with `security definer` which means it executes with the permissions of the function owner (postgres user), bypassing RLS policies. This is safe because:
- It only runs on user creation
- It only creates the user's own profile (id = new.id)
- It uses trusted metadata from the auth system

## Expected Behavior After Fix

✅ User registers → Profile auto-created by trigger  
✅ User logs in → Profile loads correctly  
✅ User edits profile → RLS allows updates to own profile  
✅ User uploads avatar → RLS allows access to own files  

## Troubleshooting

**If registration still fails:**
- Check Supabase Dashboard → Database → Functions
- Verify `handle_new_user` function exists
- Check Triggers on `auth.users` table

**If profile still doesn't load:**
- Check browser console for errors
- Check Supabase logs in Dashboard
- Verify RLS policies are enabled: `SELECT * FROM pg_tables WHERE tablename = 'profiles'`

---

**Your existing user should work now!** Just try logging in again and accessing `/profile`.
