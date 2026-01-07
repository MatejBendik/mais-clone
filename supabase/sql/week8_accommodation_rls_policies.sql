-- Week 8: Row Level Security Policies for Accommodation Tables
-- This file adds RLS policies to allow students to update their payment status

-- ============================================================================
-- ACCOM_PAYMENTS TABLE - RLS POLICIES
-- ============================================================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Students can view their own payments" ON accom_payments;

DROP POLICY IF EXISTS "Students can update their own payment status" ON accom_payments;

DROP POLICY IF EXISTS "Admins can view all payments" ON accom_payments;

DROP POLICY IF EXISTS "Admins can manage all payments" ON accom_payments;

-- Enable RLS on accom_payments (if not already enabled)
ALTER TABLE accom_payments ENABLE ROW LEVEL SECURITY;

-- Policy: Students can view their own payments
CREATE POLICY "Students can view their own payments" ON accom_payments FOR
SELECT TO authenticated USING (auth.uid () = user_id);

-- Policy: Students can update their own payment status (only from 'posted' to 'paid')
CREATE POLICY "Students can update their own payment status" ON accom_payments FOR
UPDATE TO authenticated USING (
    auth.uid () = user_id
    AND status = 'posted'
)
WITH
    CHECK (
        auth.uid () = user_id
        AND status IN ('posted', 'paid')
    );

-- Policy: Admins can view all payments
CREATE POLICY "Admins can view all payments" ON accom_payments FOR
SELECT TO authenticated USING (
        EXISTS (
            SELECT 1
            FROM user_roles ur
            WHERE
                ur.user_id = auth.uid ()
                AND ur.role_id = 'admin'
        )
    );

-- Policy: Admins can manage all payments (insert, update, delete)
CREATE POLICY "Admins can manage all payments" ON accom_payments FOR ALL TO authenticated USING (
    EXISTS (
        SELECT 1
        FROM user_roles ur
        WHERE
            ur.user_id = auth.uid ()
            AND ur.role_id = 'admin'
    )
)
WITH
    CHECK (
        EXISTS (
            SELECT 1
            FROM user_roles ur
            WHERE
                ur.user_id = auth.uid ()
                AND ur.role_id = 'admin'
        )
    );

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Check that policies were created
SELECT
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies
WHERE
    tablename = 'accom_payments'
ORDER BY policyname;