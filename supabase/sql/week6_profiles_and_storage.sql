-- ============================================
-- Week 6: Supabase Auth + Profiles + Avatars
-- ============================================
-- Run this SQL in your Supabase Dashboard → SQL Editor
-- This creates the profiles table, RLS policies, and storage bucket for avatars

-- ============================================
-- 1. PROFILES TABLE
-- ============================================

create table if not exists public.profiles (
    id uuid primary key references auth.users (id) on delete cascade,
    full_name text,
    phone text,
    birth_date date,
    email text,
    personal_email text,
    program text,
    degree text,
    year text,
    address_permanent jsonb,
    address_correspondence jsonb,
    iban text,
    bank_name text,
    consents jsonb,
    avatar_path text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- ============================================
-- 2. UPDATED_AT TRIGGER
-- ============================================

create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_profiles_updated_at on public.profiles;

create trigger on_profiles_updated_at
before update on public.profiles
for each row execute function public.handle_updated_at();

-- ============================================
-- 2.5. AUTO-CREATE PROFILE ON USER SIGNUP
-- ============================================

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

-- ============================================
-- 3. ROW-LEVEL SECURITY (RLS) FOR PROFILES
-- ============================================

alter table public.profiles enable row level security;

-- Read own profile
create policy "Read own profile" on public.profiles for
select using (auth.uid () = id);

-- Insert own profile
create policy "Insert own profile" on public.profiles for
insert
with
    check (auth.uid () = id);

-- Update own profile
create policy "Update own profile" on public.profiles for
update using (auth.uid () = id)
with
    check (auth.uid () = id);

-- ============================================
-- 4. STORAGE: AVATARS BUCKET
-- ============================================

-- Create bucket with public reads (files are readable via URL)
-- But uploads/updates are still restricted by RLS
insert into
    storage.buckets (id, name, public)
values ('avatars', 'avatars', true) on conflict (id) do
update
set
    public = true;

-- ============================================
-- 5. STORAGE RLS POLICIES FOR AVATARS
-- ============================================

-- Read own files via path prefix = user id
create policy "Avatar owners can read"
on storage.objects for select
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Upload into own folder
create policy "Avatar owners can upload"
on storage.objects for insert
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Update own files
create policy "Avatar owners can update"
on storage.objects for update
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- ============================================
-- VERIFICATION QUERIES (OPTIONAL)
-- ============================================

-- Check if table exists
-- SELECT * FROM public.profiles LIMIT 1;

-- Check RLS is enabled
-- SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public' AND tablename = 'profiles';

-- Check storage bucket
-- SELECT * FROM storage.buckets WHERE id = 'avatars';

-- ============================================
-- ROLLBACK (USE ONLY IF YOU NEED TO RESET)
-- ============================================

-- Uncomment to rollback everything:
/*
drop policy if exists "Avatar owners can read" on storage.objects;
drop policy if exists "Avatar owners can upload" on storage.objects;
drop policy if exists "Avatar owners can update" on storage.objects;
delete from storage.buckets where id = 'avatars';

drop policy if exists "Read own profile" on public.profiles;
drop policy if exists "Insert own profile" on public.profiles;
drop policy if exists "Update own profile" on public.profiles;

drop trigger if exists on_profiles_updated_at on public.profiles;
drop function if exists public.handle_updated_at();
drop table if exists public.profiles cascade;
*/