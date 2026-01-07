-- Allow all authenticated users to read basic profile information
-- This is needed for messaging so recipients can see sender names

-- Add policy for all authenticated users to read profiles
CREATE POLICY "Authenticated users can read all profiles" ON public.profiles FOR
SELECT TO authenticated USING (true);