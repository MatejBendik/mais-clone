-- =====================================================
-- Week 9: Terms, Exams & Grading, Studies, Materials
-- =====================================================
-- Run this in Supabase Dashboard → SQL Editor
-- Official Docs:
-- - Supabase RLS: https://supabase.com/docs/guides/auth/row-level-security
-- - Supabase Storage: https://supabase.com/docs/guides/storage
-- - PostgreSQL Triggers: https://www.postgresql.org/docs/current/sql-createtrigger.html

-- =====================================================
-- SECTION 1: Tables & Constraints
-- =====================================================

BEGIN;

-- =====================================================
-- 1) GRADE SCALE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.grade_scale (
    letter TEXT PRIMARY KEY,
    lower_pct NUMERIC(5, 2) NOT NULL CHECK (
        lower_pct >= 0
        AND lower_pct <= 100
    ),
    upper_pct NUMERIC(5, 2) NOT NULL CHECK (
        upper_pct >= 0
        AND upper_pct <= 100
    ),
    gpa_points NUMERIC(3, 2) NOT NULL CHECK (
        gpa_points >= 0
        AND gpa_points <= 4
    ),
    CHECK (lower_pct <= upper_pct)
);

-- Seed default grade scale (4.0 GPA system)
INSERT INTO
    public.grade_scale (
        letter,
        lower_pct,
        upper_pct,
        gpa_points
    )
VALUES ('A', 90.00, 100.00, 4.00),
    ('B', 80.00, 89.99, 3.00),
    ('C', 70.00, 79.99, 2.00),
    ('D', 60.00, 69.99, 1.00),
    ('E', 50.00, 59.99, 0.00),
    ('FX', 0.00, 49.99, 0.00) ON CONFLICT (letter) DO NOTHING;

-- =====================================================
-- 2) EXAM TERMS
-- =====================================================

CREATE TABLE IF NOT EXISTS public.exam_terms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    offering_id UUID NOT NULL REFERENCES public.course_offerings (id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (
        type IN (
            'final',
            'practical',
            'presentation'
        )
    ),
    starts_at TIMESTAMPTZ NOT NULL,
    duration_min INTEGER NOT NULL CHECK (duration_min > 0),
    room TEXT NOT NULL,
    capacity INTEGER NOT NULL CHECK (capacity > 0),
    is_open BOOLEAN NOT NULL DEFAULT TRUE,
    created_by UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================
-- 3) EXAM REGISTRATIONS
-- =====================================================

CREATE TABLE IF NOT EXISTS public.exam_registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    term_id UUID NOT NULL REFERENCES public.exam_terms (id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'registered' CHECK (
        status IN (
            'registered',
            'attended',
            'no_show',
            'cancelled'
        )
    ),
    registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (student_id, term_id)
);

-- =====================================================
-- 4) ASSESSMENT COMPONENTS
-- =====================================================

CREATE TABLE IF NOT EXISTS public.assessment_components (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    offering_id UUID NOT NULL REFERENCES public.course_offerings (id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    weight_pct INTEGER NOT NULL CHECK (
        weight_pct > 0
        AND weight_pct <= 100
    ),
    kind TEXT NOT NULL CHECK (
        kind IN ('continuous', 'final')
    ),
    max_points INTEGER NOT NULL CHECK (max_points > 0),
    order_index INTEGER NOT NULL DEFAULT 0,
    created_by UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================
-- 5) COMPONENT GRADES
-- =====================================================

CREATE TABLE IF NOT EXISTS public.component_grades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    component_id UUID NOT NULL REFERENCES public.assessment_components (id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    points_earned NUMERIC(10, 2) NOT NULL CHECK (points_earned >= 0),
    graded_by UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    graded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (component_id, student_id)
);

-- =====================================================
-- 6) FINAL GRADES
-- =====================================================

CREATE TABLE IF NOT EXISTS public.final_grades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    offering_id UUID NOT NULL REFERENCES public.course_offerings (id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    total_points NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (
        total_points >= 0
        AND total_points <= 100
    ),
    letter TEXT NOT NULL DEFAULT 'FX',
    published_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (offering_id, student_id)
);

-- =====================================================
-- 7) MATERIALS (metadata for Storage)
-- =====================================================

CREATE TABLE IF NOT EXISTS public.materials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    offering_id UUID NOT NULL REFERENCES public.course_offerings (id) ON DELETE CASCADE,
    file_path TEXT NOT NULL,
    title TEXT NOT NULL,
    size_bytes BIGINT NOT NULL CHECK (size_bytes > 0),
    uploaded_by UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMIT;

-- =====================================================
-- SECTION 2: Indexes
-- =====================================================

BEGIN;

-- Exam terms indexes
CREATE INDEX IF NOT EXISTS exam_terms_offering_idx ON public.exam_terms (offering_id);

CREATE INDEX IF NOT EXISTS exam_terms_starts_at_idx ON public.exam_terms (starts_at);

CREATE INDEX IF NOT EXISTS exam_terms_is_open_idx ON public.exam_terms (is_open);

CREATE INDEX IF NOT EXISTS exam_terms_offering_starts_idx ON public.exam_terms (offering_id, starts_at);

-- Exam registrations indexes
CREATE INDEX IF NOT EXISTS exam_registrations_term_idx ON public.exam_registrations (term_id);

CREATE INDEX IF NOT EXISTS exam_registrations_student_idx ON public.exam_registrations (student_id);

CREATE INDEX IF NOT EXISTS exam_registrations_status_idx ON public.exam_registrations (status);

-- Assessment components indexes
CREATE INDEX IF NOT EXISTS assessment_components_offering_idx ON public.assessment_components (offering_id);

CREATE INDEX IF NOT EXISTS assessment_components_order_idx ON public.assessment_components (offering_id, order_index);

-- Component grades indexes
CREATE INDEX IF NOT EXISTS component_grades_component_idx ON public.component_grades (component_id);

CREATE INDEX IF NOT EXISTS component_grades_student_idx ON public.component_grades (student_id);

-- Final grades indexes
CREATE INDEX IF NOT EXISTS final_grades_offering_idx ON public.final_grades (offering_id);

CREATE INDEX IF NOT EXISTS final_grades_student_idx ON public.final_grades (student_id);

CREATE INDEX IF NOT EXISTS final_grades_published_idx ON public.final_grades (published_at);

-- Materials indexes
CREATE INDEX IF NOT EXISTS materials_offering_idx ON public.materials (offering_id);

CREATE INDEX IF NOT EXISTS materials_uploaded_by_idx ON public.materials (uploaded_by);

COMMIT;

-- =====================================================
-- SECTION 3: Triggers
-- =====================================================

BEGIN;

-- =====================================================
-- UPDATED_AT TRIGGERS (all tables)
-- =====================================================

-- Note: handle_updated_at function should already exist from Week 7
-- If not, uncomment below:
/*
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
NEW.updated_at = NOW();
RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
*/

-- Apply to all new tables
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.exam_terms
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.exam_registrations
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.assessment_components
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.component_grades
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.final_grades
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.materials
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- =====================================================
-- FINAL GRADES RECOMPUTATION TRIGGER
-- =====================================================

CREATE OR REPLACE FUNCTION public.recompute_final_grade()
RETURNS TRIGGER AS $$
DECLARE
    v_offering_id UUID;
    v_student_id UUID;
    v_total_points NUMERIC(5,2);
    v_letter TEXT;
BEGIN
    -- Determine offering_id and student_id from the trigger context
    IF TG_OP = 'DELETE' THEN
        v_student_id := OLD.student_id;
        SELECT ac.offering_id INTO v_offering_id
        FROM public.assessment_components ac
        WHERE ac.id = OLD.component_id;
    ELSE
        v_student_id := NEW.student_id;
        SELECT ac.offering_id INTO v_offering_id
        FROM public.assessment_components ac
        WHERE ac.id = NEW.component_id;
    END IF;

    -- Calculate weighted total points (normalized to 0-100)
    SELECT COALESCE(SUM(
        (cg.points_earned / ac.max_points) * ac.weight_pct
    ), 0) INTO v_total_points
    FROM public.component_grades cg
    JOIN public.assessment_components ac ON cg.component_id = ac.id
    WHERE ac.offering_id = v_offering_id
      AND cg.student_id = v_student_id;

    -- Map total_points to letter grade using grade_scale
    SELECT gs.letter INTO v_letter
    FROM public.grade_scale gs
    WHERE v_total_points >= gs.lower_pct
      AND v_total_points <= gs.upper_pct
    ORDER BY gs.lower_pct DESC
    LIMIT 1;

    -- Default to FX if no match
    IF v_letter IS NULL THEN
        v_letter := 'FX';
    END IF;

    -- Upsert final_grades
    INSERT INTO public.final_grades (offering_id, student_id, total_points, letter)
    VALUES (v_offering_id, v_student_id, v_total_points, v_letter)
    ON CONFLICT (offering_id, student_id)
    DO UPDATE SET
        total_points = EXCLUDED.total_points,
        letter = EXCLUDED.letter,
        updated_at = NOW();

    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach trigger to component_grades
CREATE TRIGGER recompute_final_grade_trigger
AFTER INSERT OR UPDATE OR DELETE ON public.component_grades
FOR EACH ROW EXECUTE FUNCTION public.recompute_final_grade();

COMMIT;

-- =====================================================
-- SECTION 4: Helper Functions
-- =====================================================

BEGIN;

-- Helper: Check if user teaches an offering
CREATE OR REPLACE FUNCTION public.is_teacher_of_offering(user_id UUID, offering_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.course_offerings
    WHERE id = offering_id
    AND teacher_id = user_id
  );
$$ LANGUAGE SQL SECURITY DEFINER;

-- Helper: Check if user is enrolled in an offering
CREATE OR REPLACE FUNCTION public.is_enrolled_in_offering(user_id UUID, offering_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.enrollments
    WHERE student_id = user_id
    AND offering_id = is_enrolled_in_offering.offering_id
  );
$$ LANGUAGE SQL SECURITY DEFINER;

-- Helper: Get current registration count for a term
CREATE OR REPLACE FUNCTION public.get_term_registration_count(term_id UUID)
RETURNS INTEGER AS $$
  SELECT COUNT(*)::INTEGER
  FROM public.exam_registrations
  WHERE term_id = get_term_registration_count.term_id
  AND status IN ('registered', 'attended');
$$ LANGUAGE SQL SECURITY DEFINER;

COMMIT;

-- =====================================================
-- SECTION 5: Row Level Security (RLS) Policies
-- =====================================================

BEGIN;

-- =====================================================
-- ENABLE RLS ON ALL TABLES
-- =====================================================

ALTER TABLE public.grade_scale ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.exam_terms ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.exam_registrations ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.assessment_components ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.component_grades ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.final_grades ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- GRADE_SCALE: Everyone can read
-- =====================================================

DROP POLICY IF EXISTS "grade_scale_select_all" ON public.grade_scale;

CREATE POLICY "grade_scale_select_all" ON public.grade_scale FOR
SELECT TO authenticated USING (true);

-- =====================================================
-- EXAM_TERMS: Students see terms for enrolled offerings; Teachers manage their offerings; Admins see all
-- =====================================================

DROP POLICY IF EXISTS "exam_terms_select_student" ON public.exam_terms;

CREATE POLICY "exam_terms_select_student" ON public.exam_terms FOR
SELECT TO authenticated USING (
        public.is_enrolled_in_offering (auth.uid (), offering_id)
        OR public.is_teacher_of_offering (auth.uid (), offering_id)
        OR public.is_admin (auth.uid ())
    );

DROP POLICY IF EXISTS "exam_terms_insert_teacher" ON public.exam_terms;

CREATE POLICY "exam_terms_insert_teacher" ON public.exam_terms FOR
INSERT
    TO authenticated
WITH
    CHECK (
        public.is_teacher_of_offering (auth.uid (), offering_id)
        OR public.is_admin (auth.uid ())
    );

DROP POLICY IF EXISTS "exam_terms_update_teacher" ON public.exam_terms;

CREATE POLICY "exam_terms_update_teacher" ON public.exam_terms FOR
UPDATE TO authenticated USING (
    public.is_teacher_of_offering (auth.uid (), offering_id)
    OR public.is_admin (auth.uid ())
);

DROP POLICY IF EXISTS "exam_terms_delete_teacher" ON public.exam_terms;

CREATE POLICY "exam_terms_delete_teacher" ON public.exam_terms FOR DELETE TO authenticated USING (
    public.is_teacher_of_offering (auth.uid (), offering_id)
    OR public.is_admin (auth.uid ())
);

-- =====================================================
-- EXAM_REGISTRATIONS: Students manage their own; Teachers/Admins see all for their offerings
-- =====================================================

DROP POLICY IF EXISTS "exam_registrations_select_own_or_teacher" ON public.exam_registrations;

CREATE POLICY "exam_registrations_select_own_or_teacher" ON public.exam_registrations FOR
SELECT TO authenticated USING (
        student_id = auth.uid ()
        OR EXISTS (
            SELECT 1
            FROM public.exam_terms et
            WHERE
                et.id = term_id
                AND (
                    public.is_teacher_of_offering (auth.uid (), et.offering_id)
                    OR public.is_admin (auth.uid ())
                )
        )
    );

DROP POLICY IF EXISTS "exam_registrations_insert_student" ON public.exam_registrations;

CREATE POLICY "exam_registrations_insert_student" ON public.exam_registrations FOR
INSERT
    TO authenticated
WITH
    CHECK (
        student_id = auth.uid ()
        AND EXISTS (
            SELECT 1
            FROM public.exam_terms et
            WHERE
                et.id = term_id
                AND et.is_open = true
                AND public.is_enrolled_in_offering (auth.uid (), et.offering_id)
                AND public.get_term_registration_count (et.id) < et.capacity
        )
    );

DROP POLICY IF EXISTS "exam_registrations_update_teacher" ON public.exam_registrations;

CREATE POLICY "exam_registrations_update_teacher" ON public.exam_registrations FOR
UPDATE TO authenticated USING (
    EXISTS (
        SELECT 1
        FROM public.exam_terms et
        WHERE
            et.id = term_id
            AND (
                public.is_teacher_of_offering (auth.uid (), et.offering_id)
                OR public.is_admin (auth.uid ())
            )
    )
);

DROP POLICY IF EXISTS "exam_registrations_delete_student" ON public.exam_registrations;

CREATE POLICY "exam_registrations_delete_student" ON public.exam_registrations FOR DELETE TO authenticated USING (
    student_id = auth.uid ()
    AND EXISTS (
        SELECT 1
        FROM public.exam_terms et
        WHERE
            et.id = term_id
            AND et.is_open = true
    )
);

-- =====================================================
-- ASSESSMENT_COMPONENTS: Teachers manage for their offerings; Students see for enrolled offerings
-- =====================================================

DROP POLICY IF EXISTS "assessment_components_select_enrolled_or_teacher" ON public.assessment_components;

CREATE POLICY "assessment_components_select_enrolled_or_teacher" ON public.assessment_components FOR
SELECT TO authenticated USING (
        public.is_enrolled_in_offering (auth.uid (), offering_id)
        OR public.is_teacher_of_offering (auth.uid (), offering_id)
        OR public.is_admin (auth.uid ())
    );

DROP POLICY IF EXISTS "assessment_components_insert_teacher" ON public.assessment_components;

CREATE POLICY "assessment_components_insert_teacher" ON public.assessment_components FOR
INSERT
    TO authenticated
WITH
    CHECK (
        public.is_teacher_of_offering (auth.uid (), offering_id)
        OR public.is_admin (auth.uid ())
    );

DROP POLICY IF EXISTS "assessment_components_update_teacher" ON public.assessment_components;

CREATE POLICY "assessment_components_update_teacher" ON public.assessment_components FOR
UPDATE TO authenticated USING (
    public.is_teacher_of_offering (auth.uid (), offering_id)
    OR public.is_admin (auth.uid ())
);

DROP POLICY IF EXISTS "assessment_components_delete_teacher" ON public.assessment_components;

CREATE POLICY "assessment_components_delete_teacher" ON public.assessment_components FOR DELETE TO authenticated USING (
    public.is_teacher_of_offering (auth.uid (), offering_id)
    OR public.is_admin (auth.uid ())
);

-- =====================================================
-- COMPONENT_GRADES: Students see own for enrolled offerings; Teachers grade their students
-- =====================================================

DROP POLICY IF EXISTS "component_grades_select_own_or_teacher" ON public.component_grades;

CREATE POLICY "component_grades_select_own_or_teacher" ON public.component_grades FOR
SELECT TO authenticated USING (
        student_id = auth.uid ()
        OR EXISTS (
            SELECT 1
            FROM public.assessment_components ac
            WHERE
                ac.id = component_id
                AND (
                    public.is_teacher_of_offering (auth.uid (), ac.offering_id)
                    OR public.is_admin (auth.uid ())
                )
        )
    );

DROP POLICY IF EXISTS "component_grades_insert_teacher" ON public.component_grades;

CREATE POLICY "component_grades_insert_teacher" ON public.component_grades FOR
INSERT
    TO authenticated
WITH
    CHECK (
        EXISTS (
            SELECT 1
            FROM public.assessment_components ac
            WHERE
                ac.id = component_id
                AND public.is_teacher_of_offering (auth.uid (), ac.offering_id)
                AND public.is_enrolled_in_offering (student_id, ac.offering_id)
        )
        OR public.is_admin (auth.uid ())
    );

DROP POLICY IF EXISTS "component_grades_update_teacher" ON public.component_grades;

CREATE POLICY "component_grades_update_teacher" ON public.component_grades FOR
UPDATE TO authenticated USING (
    EXISTS (
        SELECT 1
        FROM public.assessment_components ac
        WHERE
            ac.id = component_id
            AND (
                public.is_teacher_of_offering (auth.uid (), ac.offering_id)
                OR public.is_admin (auth.uid ())
            )
    )
);

DROP POLICY IF EXISTS "component_grades_delete_teacher" ON public.component_grades;

CREATE POLICY "component_grades_delete_teacher" ON public.component_grades FOR DELETE TO authenticated USING (
    EXISTS (
        SELECT 1
        FROM public.assessment_components ac
        WHERE
            ac.id = component_id
            AND (
                public.is_teacher_of_offering (auth.uid (), ac.offering_id)
                OR public.is_admin (auth.uid ())
            )
    )
);

-- =====================================================
-- FINAL_GRADES: Students see own published grades; Teachers see/manage for their offerings
-- =====================================================

DROP POLICY IF EXISTS "final_grades_select_own_published_or_teacher" ON public.final_grades;

CREATE POLICY "final_grades_select_own_published_or_teacher" ON public.final_grades FOR
SELECT TO authenticated USING (
        (
            student_id = auth.uid ()
            AND published_at IS NOT NULL
        )
        OR public.is_teacher_of_offering (auth.uid (), offering_id)
        OR public.is_admin (auth.uid ())
    );

DROP POLICY IF EXISTS "final_grades_update_teacher" ON public.final_grades;

CREATE POLICY "final_grades_update_teacher" ON public.final_grades FOR
UPDATE TO authenticated USING (
    public.is_teacher_of_offering (auth.uid (), offering_id)
    OR public.is_admin (auth.uid ())
);

-- =====================================================
-- MATERIALS: Students see metadata for enrolled offerings; Teachers manage for their offerings
-- =====================================================

DROP POLICY IF EXISTS "materials_select_enrolled_or_teacher" ON public.materials;

CREATE POLICY "materials_select_enrolled_or_teacher" ON public.materials FOR
SELECT TO authenticated USING (
        public.is_enrolled_in_offering (auth.uid (), offering_id)
        OR public.is_teacher_of_offering (auth.uid (), offering_id)
        OR public.is_admin (auth.uid ())
    );

DROP POLICY IF EXISTS "materials_insert_teacher" ON public.materials;

CREATE POLICY "materials_insert_teacher" ON public.materials FOR
INSERT
    TO authenticated
WITH
    CHECK (
        public.is_teacher_of_offering (auth.uid (), offering_id)
        OR public.is_admin (auth.uid ())
    );

DROP POLICY IF EXISTS "materials_update_teacher" ON public.materials;

CREATE POLICY "materials_update_teacher" ON public.materials FOR
UPDATE TO authenticated USING (
    public.is_teacher_of_offering (auth.uid (), offering_id)
    OR public.is_admin (auth.uid ())
);

DROP POLICY IF EXISTS "materials_delete_teacher" ON public.materials;

CREATE POLICY "materials_delete_teacher" ON public.materials FOR DELETE TO authenticated USING (
    public.is_teacher_of_offering (auth.uid (), offering_id)
    OR public.is_admin (auth.uid ())
);

COMMIT;

-- =====================================================
-- SECTION 6: Storage Policies
-- =====================================================
-- IMPORTANT: Before running these policies:
-- 1. Go to Supabase Dashboard → Storage
-- 2. Create a new bucket named "materials"
-- 3. Set it to "Private"
-- 4. Then run the policies below

BEGIN;

-- Policy: Teachers can upload to their offerings
DROP POLICY IF EXISTS "Teachers can upload materials for their offerings" ON storage.objects;

CREATE POLICY "Teachers can upload materials for their offerings"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'materials'
    AND (storage.foldername(name))[1] IN (
        SELECT id::text FROM public.course_offerings
        WHERE teacher_id = auth.uid()
    )
);

-- Policy: Teachers can update their offerings' materials
DROP POLICY IF EXISTS "Teachers can update their offerings materials" ON storage.objects;

CREATE POLICY "Teachers can update their offerings materials"
ON storage.objects FOR UPDATE TO authenticated
USING (
    bucket_id = 'materials'
    AND (storage.foldername(name))[1] IN (
        SELECT id::text FROM public.course_offerings
        WHERE teacher_id = auth.uid()
    )
);

-- Policy: Teachers can delete their offerings' materials
DROP POLICY IF EXISTS "Teachers can delete their offerings materials" ON storage.objects;

CREATE POLICY "Teachers can delete their offerings materials"
ON storage.objects FOR DELETE TO authenticated
USING (
    bucket_id = 'materials'
    AND (storage.foldername(name))[1] IN (
        SELECT id::text FROM public.course_offerings
        WHERE teacher_id = auth.uid()
    )
);

-- Policy: Students and teachers can view materials for enrolled/taught offerings
DROP POLICY IF EXISTS "Users can view materials for their offerings" ON storage.objects;

CREATE POLICY "Users can view materials for their offerings"
ON storage.objects FOR SELECT TO authenticated
USING (
    bucket_id = 'materials'
    AND (
        (storage.foldername(name))[1] IN (
            SELECT offering_id::text FROM public.enrollments
            WHERE student_id = auth.uid()
        )
        OR (storage.foldername(name))[1] IN (
            SELECT id::text FROM public.course_offerings
            WHERE teacher_id = auth.uid()
        )
        OR public.is_admin(auth.uid())
    )
);

-- Admins have full access
DROP POLICY IF EXISTS "Admins have full access to materials" ON storage.objects;

CREATE POLICY "Admins have full access to materials" ON storage.objects FOR ALL TO authenticated USING (
    bucket_id = 'materials'
    AND public.is_admin (auth.uid ())
);

COMMIT;

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================
-- Run these to verify RLS is working correctly

-- As Student: Can only see terms for enrolled offerings
-- SELECT * FROM public.exam_terms;

-- As Student: Try to register for a term
-- INSERT INTO public.exam_registrations (term_id, student_id)
-- VALUES ('<term-id>', auth.uid());

-- As Student: Try to see another student's grades (should fail)
-- SELECT * FROM public.component_grades WHERE student_id != auth.uid();

-- As Teacher: Can only manage terms for owned offerings
-- SELECT * FROM public.exam_terms WHERE offering_id IN (
--     SELECT id FROM public.course_offerings WHERE teacher_id = auth.uid()
-- );

-- As Admin: Should see all records
-- SELECT * FROM public.exam_terms;
-- SELECT * FROM public.exam_registrations;
-- SELECT * FROM public.component_grades;

-- =====================================================
-- SETUP COMPLETE
-- =====================================================
-- Next steps:
-- 1. Verify all tables were created: Check Supabase Dashboard → Database → Tables
-- 2. Verify RLS policies: Check each table's policies in Dashboard
-- 3. Create the "materials" bucket: Dashboard → Storage → New Bucket
-- 4. Test with different user roles
-- 5. Proceed to implement UI components