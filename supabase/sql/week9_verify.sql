-- Week 9: Verification Queries
-- Run these in the Supabase SQL Editor to check your database setup

-- 1. Check if Week 9 tables exist
SELECT table_name
FROM information_schema.tables
WHERE
    table_schema = 'public'
    AND table_name IN (
        'grade_scale',
        'exam_terms',
        'exam_registrations',
        'assessment_components',
        'component_grades',
        'final_grades',
        'materials'
    )
ORDER BY table_name;

-- 2. Check if grade_scale has data
SELECT * FROM grade_scale ORDER BY min_percentage;

-- 3. Check enrollments for a specific user (replace with your user ID)
-- SELECT * FROM enrollments WHERE student_id = 'YOUR_USER_ID';

-- 4. Check course offerings
SELECT co.id, c.code, c.name, co.term, co.academic_year
FROM
    course_offerings co
    JOIN courses c ON c.id = co.course_id
ORDER BY co.academic_year DESC, co.term;

-- 5. Check if there are any exam terms
SELECT et.id, et.type, et.starts_at, co.id as offering_id, c.code
FROM
    exam_terms et
    JOIN course_offerings co ON co.id = et.offering_id
    JOIN courses c ON c.id = co.course_id
ORDER BY et.starts_at DESC
LIMIT 10;

-- 6. Check if there are any assessment components
SELECT ac.id, ac.name, ac.weight_pct, c.code
FROM
    assessment_components ac
    JOIN course_offerings co ON co.id = ac.offering_id
    JOIN courses c ON c.id = co.course_id
ORDER BY ac.created_at DESC
LIMIT 10;

-- 7. Check if materials bucket exists
SELECT id, name, public
FROM storage.buckets
WHERE
    name = 'materials';

-- 8. Check RLS policies for exam_terms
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
    tablename = 'exam_terms';

-- 9. Get current authenticated user ID (run this to get your user ID for testing)
SELECT auth.uid ();

-- 10. Create test enrollment if needed (uncomment and replace IDs)
/*
INSERT INTO enrollments (offering_id, student_id)
VALUES (
'99bc5e65-2d4a-4f69-ae67-c4abacb14ea3',  -- Replace with your offering ID
auth.uid()  -- Your current user ID
)
ON CONFLICT DO NOTHING;
*/