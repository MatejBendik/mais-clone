-- =====================================================
-- Week 7: Roles, Admin Panel, Enrollment, Timetable
-- =====================================================
-- Run this in Supabase Dashboard → SQL Editor
-- Based on: docs/agent/db-sql-plan.md
-- Official Docs: https://supabase.com/docs/guides/database/postgres/row-level-security

-- =====================================================
-- 1) CREATE TABLES (dependency order)
-- =====================================================

-- roles table
CREATE TABLE IF NOT EXISTS public.roles (
    id TEXT PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- user_roles junction table
CREATE TABLE IF NOT EXISTS public.user_roles (
    user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    role_id TEXT NOT NULL REFERENCES public.roles (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, role_id)
);

-- programs table
CREATE TABLE IF NOT EXISTS public.programs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    degree_level TEXT NOT NULL CHECK (
        degree_level IN ('bachelor', 'master', 'phd')
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- courses table
CREATE TABLE IF NOT EXISTS public.courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    credits SMALLINT NOT NULL CHECK (credits > 0),
    type TEXT NOT NULL CHECK (
        type IN ('Mandatory', 'Elective')
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- course_offerings table
CREATE TABLE IF NOT EXISTS public.course_offerings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    course_id UUID NOT NULL REFERENCES public.courses (id) ON DELETE CASCADE,
    program_id UUID NOT NULL REFERENCES public.programs (id) ON DELETE CASCADE,
    teacher_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    term TEXT NOT NULL CHECK (
        term IN ('Fall', 'Spring', 'Summer')
    ),
    academic_year TEXT NOT NULL,
    capacity SMALLINT NULL CHECK (
        capacity IS NULL
        OR capacity > 0
    ),
    is_open BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- enrollments table
CREATE TABLE IF NOT EXISTS public.enrollments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    offering_id UUID NOT NULL REFERENCES public.course_offerings (id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (offering_id, student_id)
);

-- class_sections table
CREATE TABLE IF NOT EXISTS public.class_sections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    offering_id UUID NOT NULL REFERENCES public.course_offerings (id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- class_meetings table
CREATE TABLE IF NOT EXISTS public.class_meetings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    section_id UUID NOT NULL REFERENCES public.class_sections (id) ON DELETE CASCADE,
    day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    room TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (start_time < end_time)
);

-- class_registrations table
CREATE TABLE IF NOT EXISTS public.class_registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    section_id UUID NOT NULL REFERENCES public.class_sections (id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (section_id, student_id)
);

-- =====================================================
-- 2) SEED DATA
-- =====================================================

INSERT INTO
    public.roles (id)
VALUES ('admin'),
    ('teacher'),
    ('student') ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- 3) CREATE INDEXES
-- =====================================================

CREATE INDEX IF NOT EXISTS user_roles_user_id_idx ON public.user_roles (user_id);

CREATE INDEX IF NOT EXISTS user_roles_role_id_idx ON public.user_roles (role_id);

CREATE INDEX IF NOT EXISTS programs_code_idx ON public.programs (code);

CREATE INDEX IF NOT EXISTS courses_code_idx ON public.courses (code);

CREATE INDEX IF NOT EXISTS offering_program_term_year_idx ON public.course_offerings (
    program_id,
    term,
    academic_year
);

CREATE INDEX IF NOT EXISTS offering_course_idx ON public.course_offerings (course_id);

CREATE INDEX IF NOT EXISTS offering_teacher_idx ON public.course_offerings (teacher_id);

CREATE INDEX IF NOT EXISTS enrollments_offering_idx ON public.enrollments (offering_id);

CREATE INDEX IF NOT EXISTS enrollments_student_idx ON public.enrollments (student_id);

CREATE INDEX IF NOT EXISTS section_offering_idx ON public.class_sections (offering_id);

CREATE INDEX IF NOT EXISTS meeting_section_day_idx ON public.class_meetings (section_id, day_of_week);

CREATE INDEX IF NOT EXISTS registration_section_idx ON public.class_registrations (section_id);

CREATE INDEX IF NOT EXISTS registration_student_idx ON public.class_registrations (student_id);

-- =====================================================
-- 4) ENABLE ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.course_offerings ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.class_sections ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.class_meetings ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.class_registrations ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- 5) CREATE RLS POLICIES
-- =====================================================
-- Reference: https://supabase.com/docs/guides/auth/row-level-security

-- Helper function to check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = is_admin.user_id
    AND user_roles.role_id = 'admin'
  );
$$ LANGUAGE SQL SECURITY DEFINER;

-- Helper function to check if user is teacher
CREATE OR REPLACE FUNCTION public.is_teacher(user_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = is_teacher.user_id
    AND user_roles.role_id = 'teacher'
  );
$$ LANGUAGE SQL SECURITY DEFINER;

-- Helper function to check if user is student
CREATE OR REPLACE FUNCTION public.is_student(user_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = is_student.user_id
    AND user_roles.role_id = 'student'
  );
$$ LANGUAGE SQL SECURITY DEFINER;

-- -------------------------------------------------
-- ROLES table policies
-- -------------------------------------------------
DROP POLICY IF EXISTS "roles_select_authenticated" ON public.roles;

CREATE POLICY "roles_select_authenticated" ON public.roles FOR
SELECT TO authenticated USING (true);

-- -------------------------------------------------
-- USER_ROLES table policies
-- -------------------------------------------------
DROP POLICY IF EXISTS "user_roles_select_all" ON public.user_roles;

CREATE POLICY "user_roles_select_all" ON public.user_roles FOR
SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "user_roles_insert_admin" ON public.user_roles;

CREATE POLICY "user_roles_insert_admin" ON public.user_roles FOR
INSERT
    TO authenticated
WITH
    CHECK (public.is_admin (auth.uid ()));

DROP POLICY IF EXISTS "user_roles_delete_admin" ON public.user_roles;

CREATE POLICY "user_roles_delete_admin" ON public.user_roles FOR DELETE TO authenticated USING (public.is_admin (auth.uid ()));

-- -------------------------------------------------
-- PROGRAMS table policies
-- -------------------------------------------------
DROP POLICY IF EXISTS "programs_select_authenticated" ON public.programs;

CREATE POLICY "programs_select_authenticated" ON public.programs FOR
SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "programs_insert_admin" ON public.programs;

CREATE POLICY "programs_insert_admin" ON public.programs FOR
INSERT
    TO authenticated
WITH
    CHECK (public.is_admin (auth.uid ()));

DROP POLICY IF EXISTS "programs_update_admin" ON public.programs;

CREATE POLICY "programs_update_admin" ON public.programs FOR
UPDATE TO authenticated USING (public.is_admin (auth.uid ()));

DROP POLICY IF EXISTS "programs_delete_admin" ON public.programs;

CREATE POLICY "programs_delete_admin" ON public.programs FOR DELETE TO authenticated USING (public.is_admin (auth.uid ()));

-- -------------------------------------------------
-- COURSES table policies
-- -------------------------------------------------
DROP POLICY IF EXISTS "courses_select_authenticated" ON public.courses;

CREATE POLICY "courses_select_authenticated" ON public.courses FOR
SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "courses_insert_admin" ON public.courses;

CREATE POLICY "courses_insert_admin" ON public.courses FOR
INSERT
    TO authenticated
WITH
    CHECK (public.is_admin (auth.uid ()));

DROP POLICY IF EXISTS "courses_update_admin" ON public.courses;

CREATE POLICY "courses_update_admin" ON public.courses FOR
UPDATE TO authenticated USING (public.is_admin (auth.uid ()));

DROP POLICY IF EXISTS "courses_delete_admin" ON public.courses;

CREATE POLICY "courses_delete_admin" ON public.courses FOR DELETE TO authenticated USING (public.is_admin (auth.uid ()));

-- -------------------------------------------------
-- COURSE_OFFERINGS table policies
-- -------------------------------------------------
DROP POLICY IF EXISTS "offerings_select_authenticated" ON public.course_offerings;

CREATE POLICY "offerings_select_authenticated" ON public.course_offerings FOR
SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "offerings_insert_teacher" ON public.course_offerings;

CREATE POLICY "offerings_insert_teacher" ON public.course_offerings FOR
INSERT
    TO authenticated
WITH
    CHECK (
        teacher_id = auth.uid ()
        AND public.is_teacher (auth.uid ())
    );

DROP POLICY IF EXISTS "offerings_update_teacher" ON public.course_offerings;

CREATE POLICY "offerings_update_teacher" ON public.course_offerings FOR
UPDATE TO authenticated USING (teacher_id = auth.uid ());

DROP POLICY IF EXISTS "offerings_delete_teacher" ON public.course_offerings;

CREATE POLICY "offerings_delete_teacher" ON public.course_offerings FOR DELETE TO authenticated USING (teacher_id = auth.uid ());

-- -------------------------------------------------
-- ENROLLMENTS table policies
-- -------------------------------------------------
DROP POLICY IF EXISTS "enrollments_select_own" ON public.enrollments;

CREATE POLICY "enrollments_select_own" ON public.enrollments FOR
SELECT TO authenticated USING (
        student_id = auth.uid ()
        OR EXISTS (
            SELECT 1
            FROM public.course_offerings co
            WHERE
                co.id = enrollments.offering_id
                AND co.teacher_id = auth.uid ()
        )
        OR public.is_admin (auth.uid ())
    );

DROP POLICY IF EXISTS "enrollments_insert_student" ON public.enrollments;

CREATE POLICY "enrollments_insert_student" ON public.enrollments FOR
INSERT
    TO authenticated
WITH
    CHECK (student_id = auth.uid ());

DROP POLICY IF EXISTS "enrollments_delete_student" ON public.enrollments;

CREATE POLICY "enrollments_delete_student" ON public.enrollments FOR DELETE TO authenticated USING (student_id = auth.uid ());

-- -------------------------------------------------
-- CLASS_SECTIONS table policies
-- -------------------------------------------------
DROP POLICY IF EXISTS "sections_select_authenticated" ON public.class_sections;

CREATE POLICY "sections_select_authenticated" ON public.class_sections FOR
SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "sections_insert_teacher" ON public.class_sections;

CREATE POLICY "sections_insert_teacher" ON public.class_sections FOR
INSERT
    TO authenticated
WITH
    CHECK (
        EXISTS (
            SELECT 1
            FROM public.course_offerings co
            WHERE
                co.id = offering_id
                AND co.teacher_id = auth.uid ()
        )
    );

DROP POLICY IF EXISTS "sections_update_teacher" ON public.class_sections;

CREATE POLICY "sections_update_teacher" ON public.class_sections FOR
UPDATE TO authenticated USING (
    EXISTS (
        SELECT 1
        FROM public.course_offerings co
        WHERE
            co.id = offering_id
            AND co.teacher_id = auth.uid ()
    )
);

DROP POLICY IF EXISTS "sections_delete_teacher" ON public.class_sections;

CREATE POLICY "sections_delete_teacher" ON public.class_sections FOR DELETE TO authenticated USING (
    EXISTS (
        SELECT 1
        FROM public.course_offerings co
        WHERE
            co.id = offering_id
            AND co.teacher_id = auth.uid ()
    )
);

-- -------------------------------------------------
-- CLASS_MEETINGS table policies
-- -------------------------------------------------
DROP POLICY IF EXISTS "meetings_select_authenticated" ON public.class_meetings;

CREATE POLICY "meetings_select_authenticated" ON public.class_meetings FOR
SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "meetings_insert_teacher" ON public.class_meetings;

CREATE POLICY "meetings_insert_teacher" ON public.class_meetings FOR
INSERT
    TO authenticated
WITH
    CHECK (
        EXISTS (
            SELECT 1
            FROM public.class_sections cs
                JOIN public.course_offerings co ON co.id = cs.offering_id
            WHERE
                cs.id = section_id
                AND co.teacher_id = auth.uid ()
        )
    );

DROP POLICY IF EXISTS "meetings_update_teacher" ON public.class_meetings;

CREATE POLICY "meetings_update_teacher" ON public.class_meetings FOR
UPDATE TO authenticated USING (
    EXISTS (
        SELECT 1
        FROM public.class_sections cs
            JOIN public.course_offerings co ON co.id = cs.offering_id
        WHERE
            cs.id = section_id
            AND co.teacher_id = auth.uid ()
    )
);

DROP POLICY IF EXISTS "meetings_delete_teacher" ON public.class_meetings;

CREATE POLICY "meetings_delete_teacher" ON public.class_meetings FOR DELETE TO authenticated USING (
    EXISTS (
        SELECT 1
        FROM public.class_sections cs
            JOIN public.course_offerings co ON co.id = cs.offering_id
        WHERE
            cs.id = section_id
            AND co.teacher_id = auth.uid ()
    )
);

-- -------------------------------------------------
-- CLASS_REGISTRATIONS table policies
-- -------------------------------------------------
DROP POLICY IF EXISTS "registrations_select_own" ON public.class_registrations;

CREATE POLICY "registrations_select_own" ON public.class_registrations FOR
SELECT TO authenticated USING (
        student_id = auth.uid ()
        OR EXISTS (
            SELECT 1
            FROM public.class_sections cs
                JOIN public.course_offerings co ON co.id = cs.offering_id
            WHERE
                cs.id = section_id
                AND co.teacher_id = auth.uid ()
        )
        OR public.is_admin (auth.uid ())
    );

DROP POLICY IF EXISTS "registrations_insert_student" ON public.class_registrations;

CREATE POLICY "registrations_insert_student" ON public.class_registrations FOR
INSERT
    TO authenticated
WITH
    CHECK (student_id = auth.uid ());

DROP POLICY IF EXISTS "registrations_delete_student" ON public.class_registrations;

CREATE POLICY "registrations_delete_student" ON public.class_registrations FOR DELETE TO authenticated USING (student_id = auth.uid ());

-- =====================================================
-- 6) SAMPLE TEST QUERIES
-- =====================================================
-- Run these after seeding test data to verify RLS

-- Test as admin (grant yourself admin role first):
-- INSERT INTO user_roles (user_id, role_id) VALUES ('<your-auth-user-id>', 'admin');

-- Test admin can read all offerings:
-- SELECT * FROM course_offerings;

-- Test admin can grant roles:
-- INSERT INTO user_roles (user_id, role_id) VALUES ('<some-user-id>', 'teacher');

-- Test teacher can create offering:
-- INSERT INTO course_offerings (course_id, program_id, teacher_id, term, academic_year)
-- VALUES ('<course-id>', '<program-id>', auth.uid(), 'Fall', '2024-2025');

-- Test student can enroll:
-- INSERT INTO enrollments (offering_id, student_id)
-- VALUES ('<offering-id>', auth.uid());

-- Test conflict detection (schedule overlap):
-- SELECT * FROM class_meetings cm1
-- JOIN class_registrations cr1 ON cr1.section_id = cm1.section_id
-- WHERE cr1.student_id = auth.uid()
-- AND cm1.day_of_week = <new-day>
-- AND cm1.start_time < <new-end-time>
-- AND <new-start-time> < cm1.end_time;

-- =====================================================
-- 7) ROLLBACK (run these in reverse order if needed)
-- =====================================================
/*
-- Drop policies
DROP POLICY IF EXISTS "registrations_delete_student" ON public.class_registrations;
DROP POLICY IF EXISTS "registrations_insert_student" ON public.class_registrations;
DROP POLICY IF EXISTS "registrations_select_own" ON public.class_registrations;

DROP POLICY IF EXISTS "meetings_delete_teacher" ON public.class_meetings;
DROP POLICY IF EXISTS "meetings_update_teacher" ON public.class_meetings;
DROP POLICY IF EXISTS "meetings_insert_teacher" ON public.class_meetings;
DROP POLICY IF EXISTS "meetings_select_authenticated" ON public.class_meetings;

DROP POLICY IF EXISTS "sections_delete_teacher" ON public.class_sections;
DROP POLICY IF EXISTS "sections_update_teacher" ON public.class_sections;
DROP POLICY IF EXISTS "sections_insert_teacher" ON public.class_sections;
DROP POLICY IF EXISTS "sections_select_authenticated" ON public.class_sections;

DROP POLICY IF EXISTS "enrollments_delete_student" ON public.enrollments;
DROP POLICY IF EXISTS "enrollments_insert_student" ON public.enrollments;
DROP POLICY IF EXISTS "enrollments_select_own" ON public.enrollments;

DROP POLICY IF EXISTS "offerings_delete_teacher" ON public.course_offerings;
DROP POLICY IF EXISTS "offerings_update_teacher" ON public.course_offerings;
DROP POLICY IF EXISTS "offerings_insert_teacher" ON public.course_offerings;
DROP POLICY IF EXISTS "offerings_select_authenticated" ON public.course_offerings;

DROP POLICY IF EXISTS "courses_delete_admin" ON public.courses;
DROP POLICY IF EXISTS "courses_update_admin" ON public.courses;
DROP POLICY IF EXISTS "courses_insert_admin" ON public.courses;
DROP POLICY IF EXISTS "courses_select_authenticated" ON public.courses;

DROP POLICY IF EXISTS "programs_delete_admin" ON public.programs;
DROP POLICY IF EXISTS "programs_update_admin" ON public.programs;
DROP POLICY IF EXISTS "programs_insert_admin" ON public.programs;
DROP POLICY IF EXISTS "programs_select_authenticated" ON public.programs;

DROP POLICY IF EXISTS "user_roles_delete_admin" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_insert_admin" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_select_all" ON public.user_roles;

DROP POLICY IF EXISTS "roles_select_authenticated" ON public.roles;

-- Drop functions
DROP FUNCTION IF EXISTS public.is_student(UUID);
DROP FUNCTION IF EXISTS public.is_teacher(UUID);
DROP FUNCTION IF EXISTS public.is_admin(UUID);

-- Drop indexes
DROP INDEX IF EXISTS public.registration_student_idx;
DROP INDEX IF EXISTS public.registration_section_idx;
DROP INDEX IF EXISTS public.meeting_section_day_idx;
DROP INDEX IF EXISTS public.section_offering_idx;
DROP INDEX IF EXISTS public.enrollments_student_idx;
DROP INDEX IF EXISTS public.enrollments_offering_idx;
DROP INDEX IF EXISTS public.offering_teacher_idx;
DROP INDEX IF EXISTS public.offering_course_idx;
DROP INDEX IF EXISTS public.offering_program_term_year_idx;
DROP INDEX IF EXISTS public.courses_code_idx;
DROP INDEX IF EXISTS public.programs_code_idx;
DROP INDEX IF EXISTS public.user_roles_role_id_idx;
DROP INDEX IF EXISTS public.user_roles_user_id_idx;

-- Drop tables (reverse dependency order)
DROP TABLE IF EXISTS public.class_registrations CASCADE;
DROP TABLE IF EXISTS public.class_meetings CASCADE;
DROP TABLE IF EXISTS public.class_sections CASCADE;
DROP TABLE IF EXISTS public.enrollments CASCADE;
DROP TABLE IF EXISTS public.course_offerings CASCADE;
DROP TABLE IF EXISTS public.courses CASCADE;
DROP TABLE IF EXISTS public.programs CASCADE;
DROP TABLE IF EXISTS public.user_roles CASCADE;
DROP TABLE IF EXISTS public.roles CASCADE;
*/