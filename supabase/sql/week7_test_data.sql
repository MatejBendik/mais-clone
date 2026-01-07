-- =====================================================
-- Week 7: Test Data - Programs, Courses, and Sample Offerings
-- =====================================================
-- Run this AFTER the main migration to populate test data
-- Copy and paste into Supabase Dashboard SQL Editor

-- =====================================================
-- Insert Test Programs
-- =====================================================

INSERT INTO
    public.programs (code, name, degree_level)
VALUES (
        'CS',
        'Computer Science',
        'bachelor'
    ),
    (
        'AI',
        'Artificial Intelligence',
        'master'
    ),
    (
        'SE',
        'Software Engineering',
        'bachelor'
    ),
    (
        'DS',
        'Data Science',
        'master'
    ),
    (
        'CE',
        'Computer Engineering',
        'bachelor'
    ) ON CONFLICT (code) DO NOTHING;

-- =====================================================
-- Insert Test Courses
-- =====================================================

INSERT INTO
    public.courses (code, name, credits, type)
VALUES
    -- Bachelor CS courses
    (
        'CS101',
        'Introduction to Programming',
        6,
        'Mandatory'
    ),
    (
        'CS102',
        'Data Structures and Algorithms',
        6,
        'Mandatory'
    ),
    (
        'CS201',
        'Database Systems',
        5,
        'Mandatory'
    ),
    (
        'CS202',
        'Web Development',
        5,
        'Elective'
    ),
    (
        'CS301',
        'Operating Systems',
        6,
        'Mandatory'
    ),
    (
        'CS302',
        'Computer Networks',
        5,
        'Mandatory'
    ),
    (
        'CS303',
        'Software Engineering',
        6,
        'Mandatory'
    ),
    (
        'CS304',
        'Artificial Intelligence',
        5,
        'Elective'
    ),

-- Master AI courses
(
    'AI501',
    'Machine Learning Fundamentals',
    6,
    'Mandatory'
),
(
    'AI502',
    'Deep Learning',
    6,
    'Mandatory'
),
(
    'AI503',
    'Natural Language Processing',
    5,
    'Elective'
),
(
    'AI504',
    'Computer Vision',
    5,
    'Elective'
),
(
    'AI601',
    'Advanced Deep Learning',
    6,
    'Mandatory'
),
(
    'AI602',
    'Reinforcement Learning',
    5,
    'Elective'
),

-- SE courses
(
    'SE201',
    'Software Design Patterns',
    5,
    'Mandatory'
),
(
    'SE202',
    'Agile Development',
    4,
    'Elective'
),
(
    'SE301',
    'DevOps and CI/CD',
    5,
    'Mandatory'
),
(
    'SE302',
    'Cloud Computing',
    5,
    'Elective'
),

-- DS courses
(
    'DS501',
    'Statistical Analysis',
    6,
    'Mandatory'
),
(
    'DS502',
    'Big Data Processing',
    6,
    'Mandatory'
),
(
    'DS503',
    'Data Visualization',
    4,
    'Elective'
),
(
    'DS601',
    'Advanced Analytics',
    6,
    'Mandatory'
),

-- CE courses
(
    'CE201',
    'Digital Systems',
    6,
    'Mandatory'
),
(
    'CE202',
    'Embedded Systems',
    5,
    'Elective'
),
(
    'CE301',
    'Computer Architecture',
    6,
    'Mandatory'
) ON CONFLICT (code) DO NOTHING;

-- =====================================================
-- Sample Course Offerings (Optional)
-- =====================================================
-- Uncomment and replace <teacher-user-id> with actual teacher auth.users.id
-- You can get this from: SELECT id FROM auth.users WHERE email = 'teacher@example.com';

/*
INSERT INTO public.course_offerings (course_id, program_id, teacher_id, term, academic_year, capacity, is_open)
SELECT 
c.id,
p.id,
'<teacher-user-id>'::uuid,
'Fall',
'2024-2025',
30,
true
FROM public.courses c
CROSS JOIN public.programs p
WHERE c.code = 'CS101' AND p.code = 'CS';

INSERT INTO public.course_offerings (course_id, program_id, teacher_id, term, academic_year, capacity, is_open)
SELECT 
c.id,
p.id,
'<teacher-user-id>'::uuid,
'Fall',
'2024-2025',
25,
true
FROM public.courses c
CROSS JOIN public.programs p
WHERE c.code = 'CS201' AND p.code = 'CS';

INSERT INTO public.course_offerings (course_id, program_id, teacher_id, term, academic_year, capacity, is_open)
SELECT 
c.id,
p.id,
'<teacher-user-id>'::uuid,
'Spring',
'2024-2025',
NULL,
true
FROM public.courses c
CROSS JOIN public.programs p
WHERE c.code = 'AI501' AND p.code = 'AI';
*/

-- =====================================================
-- Verify Data
-- =====================================================

-- Check programs
SELECT 'Programs count:' as info, COUNT(*) as count
FROM public.programs;

-- Check courses
SELECT 'Courses count:' as info, COUNT(*) as count
FROM public.courses;

-- List all programs
SELECT 'All Programs:' as info, code, name, degree_level
FROM public.programs
ORDER BY code;

-- List all courses
SELECT 'All Courses:' as info, code, name, credits, type
FROM public.courses
ORDER BY code;