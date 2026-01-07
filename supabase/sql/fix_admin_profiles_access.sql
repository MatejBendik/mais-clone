-- Fix: Allow admins to view all profiles
-- This is needed for the admin user management page

-- Add policy for admins to read all profiles
CREATE POLICY "Admins can read all profiles" ON public.profiles FOR
SELECT TO authenticated USING (
        EXISTS (
            SELECT 1
            FROM public.user_roles ur
            WHERE
                ur.user_id = auth.uid ()
                AND ur.role_id = 'admin'
        )
    );

-- Optionally: Allow admins to update any profile
CREATE POLICY "Admins can update all profiles" ON public.profiles FOR
UPDATE TO authenticated USING (
    EXISTS (
        SELECT 1
        FROM public.user_roles ur
        WHERE
            ur.user_id = auth.uid ()
            AND ur.role_id = 'admin'
    )
)
WITH
    CHECK (
        EXISTS (
            SELECT 1
            FROM public.user_roles ur
            WHERE
                ur.user_id = auth.uid ()
                AND ur.role_id = 'admin'
        )
    );