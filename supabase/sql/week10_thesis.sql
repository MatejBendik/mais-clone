-- =====================================================
-- Week 10: Thesis Lifecycle & Management
-- =====================================================
-- Run this in Supabase Dashboard → SQL Editor
-- Official Docs:
-- - Supabase RLS: https://supabase.com/docs/guides/auth/row-level-security
-- - Supabase Storage: https://supabase.com/docs/guides/storage
-- - Supabase Storage RLS: https://supabase.com/docs/guides/storage/security/access-control
-- - PostgreSQL Triggers: https://www.postgresql.org/docs/current/sql-createtrigger.html
-- - PostgreSQL Functions: https://www.postgresql.org/docs/current/sql-createfunction.html

-- =====================================================
-- SECTION 1: Enums & Types
-- =====================================================

DO $$ BEGIN
  CREATE TYPE thesis_status AS ENUM ('in_progress', 'submitted', 'defended', 'archived');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE submission_status AS ENUM ('pending', 'accepted', 'changes_requested');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE review_role AS ENUM ('leader', 'opponent', 'committee');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE request_status AS ENUM ('pending', 'approved', 'rejected');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- =====================================================
-- SECTION 2: Tables & Constraints
-- =====================================================

BEGIN;

-- =====================================================
-- 1) THESIS TOPICS
-- =====================================================

CREATE TABLE IF NOT EXISTS public.thesis_topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  summary TEXT,
  faculty TEXT,
  department TEXT,
  degree_level TEXT,
  tags TEXT[] DEFAULT ARRAY[]::TEXT[],
  capacity INTEGER NOT NULL DEFAULT 1 CHECK (capacity >= 1),
  published BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_thesis_topics_created_by ON public.thesis_topics (created_by);

CREATE INDEX IF NOT EXISTS idx_thesis_topics_published ON public.thesis_topics (published);

COMMENT ON
TABLE public.thesis_topics IS 'Thesis topics created by teachers';

COMMENT ON COLUMN public.thesis_topics.capacity IS 'Maximum number of students that can be assigned to this topic';

-- =====================================================
-- 2) THESES
-- =====================================================

CREATE TABLE IF NOT EXISTS public.theses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  topic_id UUID REFERENCES public.thesis_topics(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  status thesis_status NOT NULL DEFAULT 'in_progress',
  supervisor_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  co_supervisor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  opponent_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  abstract TEXT,
  keywords TEXT[] DEFAULT ARRAY[]::TEXT[],
  primary_lang TEXT,
  secondary_lang TEXT,
  assigned_at TIMESTAMPTZ,
  defense_at TIMESTAMPTZ,
  final_grade_pct NUMERIC(5,2) CHECK (final_grade_pct >= 0 AND final_grade_pct <= 100),
  final_grade_letter TEXT,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_theses_student_id ON public.theses (student_id);

CREATE INDEX IF NOT EXISTS idx_theses_supervisor_id ON public.theses (supervisor_id);

CREATE INDEX IF NOT EXISTS idx_theses_topic_id ON public.theses (topic_id);

CREATE INDEX IF NOT EXISTS idx_theses_status ON public.theses (status);

COMMENT ON
TABLE public.theses IS 'Student thesis records (one per student)';

COMMENT ON COLUMN public.theses.student_id IS 'Unique constraint ensures one thesis per student';

-- =====================================================
-- 3) THESIS MILESTONES
-- =====================================================

CREATE TABLE IF NOT EXISTS public.thesis_milestones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    thesis_id UUID NOT NULL REFERENCES public.theses (id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    order_index INTEGER NOT NULL,
    due_at TIMESTAMPTZ,
    required BOOLEAN NOT NULL DEFAULT TRUE,
    weight_pct NUMERIC(5, 2) CHECK (
        weight_pct >= 0
        AND weight_pct <= 100
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_thesis_milestones_thesis_id ON public.thesis_milestones (thesis_id);

CREATE INDEX IF NOT EXISTS idx_thesis_milestones_order ON public.thesis_milestones (thesis_id, order_index);

COMMENT ON
TABLE public.thesis_milestones IS 'Milestones for each thesis (progress tracking)';

COMMENT ON COLUMN public.thesis_milestones.weight_pct IS 'Optional weighting for progress calculation';

-- =====================================================
-- 4) THESIS MILESTONE SUBMISSIONS
-- =====================================================

CREATE TABLE IF NOT EXISTS public.thesis_milestone_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    milestone_id UUID NOT NULL REFERENCES public.thesis_milestones (id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status submission_status NOT NULL DEFAULT 'pending',
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (milestone_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_milestone_submissions_milestone ON public.thesis_milestone_submissions (milestone_id);

CREATE INDEX IF NOT EXISTS idx_milestone_submissions_student ON public.thesis_milestone_submissions (student_id);

CREATE INDEX IF NOT EXISTS idx_milestone_submissions_status ON public.thesis_milestone_submissions (status);

COMMENT ON
TABLE public.thesis_milestone_submissions IS 'Student submissions for milestones (approval workflow)';

-- =====================================================
-- 5) THESIS REVIEWS
-- =====================================================

CREATE TABLE IF NOT EXISTS public.thesis_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    thesis_id UUID NOT NULL REFERENCES public.theses (id) ON DELETE CASCADE,
    role review_role NOT NULL,
    reviewer_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    score_pct NUMERIC(5, 2) CHECK (
        score_pct >= 0
        AND score_pct <= 100
    ),
    notes TEXT,
    review_file_path TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_thesis_reviews_thesis_id ON public.thesis_reviews (thesis_id);

CREATE INDEX IF NOT EXISTS idx_thesis_reviews_reviewer ON public.thesis_reviews (reviewer_id);

COMMENT ON
TABLE public.thesis_reviews IS 'Reviews from supervisors/opponents (with optional PDF uploads)';

COMMENT ON COLUMN public.thesis_reviews.review_file_path IS 'Path in thesis-reviews bucket';

-- =====================================================
-- 6) THESIS FILES
-- =====================================================

CREATE TABLE IF NOT EXISTS public.thesis_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    thesis_id UUID NOT NULL REFERENCES public.theses (id) ON DELETE CASCADE,
    milestone_id UUID REFERENCES public.thesis_milestones (id) ON DELETE SET NULL,
    owner_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    file_path TEXT NOT NULL,
    title TEXT,
    size_bytes BIGINT,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_thesis_files_thesis_id ON public.thesis_files (thesis_id);

CREATE INDEX IF NOT EXISTS idx_thesis_files_milestone ON public.thesis_files (thesis_id, milestone_id);

CREATE INDEX IF NOT EXISTS idx_thesis_files_owner ON public.thesis_files (owner_id);

COMMENT ON
TABLE public.thesis_files IS 'Metadata for files in thesis-docs and thesis-reviews buckets';

COMMENT ON COLUMN public.thesis_files.file_path IS 'Full path in Storage bucket';

-- =====================================================
-- 7) THESIS ASSIGNMENT REQUESTS
-- =====================================================

CREATE TABLE IF NOT EXISTS public.thesis_assignment_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    topic_id UUID NOT NULL REFERENCES public.thesis_topics (id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    motivation_text TEXT,
    status request_status NOT NULL DEFAULT 'pending',
    decided_by UUID REFERENCES auth.users (id) ON DELETE SET NULL,
    decided_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (topic_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_assignment_requests_topic ON public.thesis_assignment_requests (topic_id);

CREATE INDEX IF NOT EXISTS idx_assignment_requests_student ON public.thesis_assignment_requests (student_id);

CREATE INDEX IF NOT EXISTS idx_assignment_requests_status ON public.thesis_assignment_requests (status);

COMMENT ON
TABLE public.thesis_assignment_requests IS 'Student requests to be assigned to a thesis topic';

COMMIT;

-- =====================================================
-- SECTION 3: Triggers & Functions
-- =====================================================

-- =====================================================
-- 1) UPDATED_AT Trigger
-- =====================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_thesis_topics_updated_at ON public.thesis_topics;

CREATE TRIGGER set_thesis_topics_updated_at
  BEFORE UPDATE ON public.thesis_topics
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS set_theses_updated_at ON public.theses;

CREATE TRIGGER set_theses_updated_at
  BEFORE UPDATE ON public.theses
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS set_thesis_milestones_updated_at ON public.thesis_milestones;

CREATE TRIGGER set_thesis_milestones_updated_at
  BEFORE UPDATE ON public.thesis_milestones
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS set_milestone_submissions_updated_at ON public.thesis_milestone_submissions;

CREATE TRIGGER set_milestone_submissions_updated_at
  BEFORE UPDATE ON public.thesis_milestone_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS set_thesis_reviews_updated_at ON public.thesis_reviews;

CREATE TRIGGER set_thesis_reviews_updated_at
  BEFORE UPDATE ON public.thesis_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- =====================================================
-- 2) Final Grade Letter Computation
-- =====================================================

CREATE OR REPLACE FUNCTION public.compute_thesis_grade_letter()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.final_grade_pct IS NOT NULL THEN
    -- Map percentage to letter using grade_scale
    SELECT letter INTO NEW.final_grade_letter
    FROM public.grade_scale
    WHERE NEW.final_grade_pct >= lower_pct AND NEW.final_grade_pct <= upper_pct
    LIMIT 1;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS compute_thesis_grade_letter_trigger ON public.theses;

CREATE TRIGGER compute_thesis_grade_letter_trigger
  BEFORE INSERT OR UPDATE OF final_grade_pct ON public.theses
  FOR EACH ROW
  EXECUTE FUNCTION public.compute_thesis_grade_letter();

-- =====================================================
-- 3) Thesis Progress & Status Rollup (optional advanced)
-- =====================================================
-- Note: This is an optional trigger to automatically update thesis status
-- when all required milestones are accepted. For simplicity, we'll manage
-- status transitions manually via server actions in this implementation.

-- =====================================================
-- SECTION 4: Row Level Security (RLS)
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE public.thesis_topics ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.theses ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.thesis_milestones ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.thesis_milestone_submissions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.thesis_reviews ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.thesis_files ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.thesis_assignment_requests ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- THESIS TOPICS Policies
-- =====================================================

-- Students can read published topics
DROP POLICY IF EXISTS "thesis_topics_select_published" ON public.thesis_topics;

CREATE POLICY "thesis_topics_select_published" ON public.thesis_topics FOR
SELECT USING (
        published = TRUE
        OR created_by = auth.uid ()
        OR EXISTS (
            SELECT 1
            FROM public.user_roles
            WHERE
                user_id = auth.uid ()
                AND role_id IN ('admin', 'teacher')
        )
    );

-- Teachers can create topics
DROP POLICY IF EXISTS "thesis_topics_insert_teacher" ON public.thesis_topics;

CREATE POLICY "thesis_topics_insert_teacher" ON public.thesis_topics FOR
INSERT
WITH
    CHECK (
        EXISTS (
            SELECT 1
            FROM public.user_roles
            WHERE
                user_id = auth.uid ()
                AND role_id IN ('admin', 'teacher')
        )
        AND created_by = auth.uid ()
    );

-- Teachers can update/delete their own topics
DROP POLICY IF EXISTS "thesis_topics_update_own" ON public.thesis_topics;

CREATE POLICY "thesis_topics_update_own" ON public.thesis_topics FOR
UPDATE USING (
    created_by = auth.uid ()
    OR EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE
            user_id = auth.uid ()
            AND role_id = 'admin'
    )
);

DROP POLICY IF EXISTS "thesis_topics_delete_own" ON public.thesis_topics;

CREATE POLICY "thesis_topics_delete_own" ON public.thesis_topics FOR DELETE USING (
    created_by = auth.uid ()
    OR EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE
            user_id = auth.uid ()
            AND role_id = 'admin'
    )
);

-- =====================================================
-- THESES Policies
-- =====================================================

-- Students can read their own thesis
-- Teachers can read theses they supervise/opine
-- Admins can read all
DROP POLICY IF EXISTS "theses_select_policy" ON public.theses;

CREATE POLICY "theses_select_policy" ON public.theses FOR
SELECT USING (
        student_id = auth.uid ()
        OR supervisor_id = auth.uid ()
        OR co_supervisor_id = auth.uid ()
        OR opponent_id = auth.uid ()
        OR EXISTS (
            SELECT 1
            FROM public.user_roles
            WHERE
                user_id = auth.uid ()
                AND role_id = 'admin'
        )
    );

-- Only supervisors and admins can insert/update theses (created via approval flow)
DROP POLICY IF EXISTS "theses_insert_supervisor" ON public.theses;

CREATE POLICY "theses_insert_supervisor" ON public.theses FOR
INSERT
WITH
    CHECK (
        supervisor_id = auth.uid ()
        OR EXISTS (
            SELECT 1
            FROM public.user_roles
            WHERE
                user_id = auth.uid ()
                AND role_id = 'admin'
        )
    );

DROP POLICY IF EXISTS "theses_update_policy" ON public.theses;

CREATE POLICY "theses_update_policy" ON public.theses FOR
UPDATE USING (
    supervisor_id = auth.uid ()
    OR co_supervisor_id = auth.uid ()
    OR opponent_id = auth.uid ()
    OR student_id = auth.uid ()
    OR EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE
            user_id = auth.uid ()
            AND role_id = 'admin'
    )
);

-- =====================================================
-- THESIS MILESTONES Policies
-- =====================================================

-- Students can read milestones for their thesis
-- Supervisors can read/write milestones for theses they supervise
DROP POLICY IF EXISTS "milestones_select_policy" ON public.thesis_milestones;

CREATE POLICY "milestones_select_policy" ON public.thesis_milestones FOR
SELECT USING (
        EXISTS (
            SELECT 1
            FROM public.theses t
            WHERE
                t.id = thesis_milestones.thesis_id
                AND (
                    t.student_id = auth.uid ()
                    OR t.supervisor_id = auth.uid ()
                    OR t.co_supervisor_id = auth.uid ()
                    OR t.opponent_id = auth.uid ()
                )
        )
        OR EXISTS (
            SELECT 1
            FROM public.user_roles
            WHERE
                user_id = auth.uid ()
                AND role_id = 'admin'
        )
    );

DROP POLICY IF EXISTS "milestones_insert_supervisor" ON public.thesis_milestones;

CREATE POLICY "milestones_insert_supervisor" ON public.thesis_milestones FOR
INSERT
WITH
    CHECK (
        EXISTS (
            SELECT 1
            FROM public.theses t
            WHERE
                t.id = thesis_milestones.thesis_id
                AND (
                    t.supervisor_id = auth.uid ()
                    OR t.co_supervisor_id = auth.uid ()
                )
        )
        OR EXISTS (
            SELECT 1
            FROM public.user_roles
            WHERE
                user_id = auth.uid ()
                AND role_id = 'admin'
        )
    );

DROP POLICY IF EXISTS "milestones_update_supervisor" ON public.thesis_milestones;

CREATE POLICY "milestones_update_supervisor" ON public.thesis_milestones FOR
UPDATE USING (
    EXISTS (
        SELECT 1
        FROM public.theses t
        WHERE
            t.id = thesis_milestones.thesis_id
            AND (
                t.supervisor_id = auth.uid ()
                OR t.co_supervisor_id = auth.uid ()
            )
    )
    OR EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE
            user_id = auth.uid ()
            AND role_id = 'admin'
    )
);

DROP POLICY IF EXISTS "milestones_delete_supervisor" ON public.thesis_milestones;

CREATE POLICY "milestones_delete_supervisor" ON public.thesis_milestones FOR DELETE USING (
    EXISTS (
        SELECT 1
        FROM public.theses t
        WHERE
            t.id = thesis_milestones.thesis_id
            AND (
                t.supervisor_id = auth.uid ()
                OR t.co_supervisor_id = auth.uid ()
            )
    )
    OR EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE
            user_id = auth.uid ()
            AND role_id = 'admin'
    )
);

-- =====================================================
-- THESIS MILESTONE SUBMISSIONS Policies
-- =====================================================

-- Students can insert/select/update their own submissions
DROP POLICY IF EXISTS "submissions_select_policy" ON public.thesis_milestone_submissions;

CREATE POLICY "submissions_select_policy" ON public.thesis_milestone_submissions FOR
SELECT USING (
        student_id = auth.uid ()
        OR EXISTS (
            SELECT 1
            FROM public.thesis_milestones m
                JOIN public.theses t ON t.id = m.thesis_id
            WHERE
                m.id = thesis_milestone_submissions.milestone_id
                AND (
                    t.supervisor_id = auth.uid ()
                    OR t.co_supervisor_id = auth.uid ()
                    OR t.opponent_id = auth.uid ()
                )
        )
        OR EXISTS (
            SELECT 1
            FROM public.user_roles
            WHERE
                user_id = auth.uid ()
                AND role_id = 'admin'
        )
    );

DROP POLICY IF EXISTS "submissions_insert_student" ON public.thesis_milestone_submissions;

CREATE POLICY "submissions_insert_student" ON public.thesis_milestone_submissions FOR
INSERT
WITH
    CHECK (
        student_id = auth.uid ()
        AND EXISTS (
            SELECT 1
            FROM public.thesis_milestones m
                JOIN public.theses t ON t.id = m.thesis_id
            WHERE
                m.id = thesis_milestone_submissions.milestone_id
                AND t.student_id = auth.uid ()
        )
    );

DROP POLICY IF EXISTS "submissions_update_policy" ON public.thesis_milestone_submissions;

CREATE POLICY "submissions_update_policy" ON public.thesis_milestone_submissions FOR
UPDATE USING (
    student_id = auth.uid ()
    OR EXISTS (
        SELECT 1
        FROM public.thesis_milestones m
            JOIN public.theses t ON t.id = m.thesis_id
        WHERE
            m.id = thesis_milestone_submissions.milestone_id
            AND (
                t.supervisor_id = auth.uid ()
                OR t.co_supervisor_id = auth.uid ()
            )
    )
    OR EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE
            user_id = auth.uid ()
            AND role_id = 'admin'
    )
);

-- =====================================================
-- THESIS REVIEWS Policies
-- =====================================================

-- Reviewers can insert/update their own reviews
-- Students can read reviews when thesis is published
DROP POLICY IF EXISTS "reviews_select_policy" ON public.thesis_reviews;

CREATE POLICY "reviews_select_policy" ON public.thesis_reviews FOR
SELECT USING (
        reviewer_id = auth.uid ()
        OR EXISTS (
            SELECT 1
            FROM public.theses t
            WHERE
                t.id = thesis_reviews.thesis_id
                AND (
                    t.student_id = auth.uid ()
                    AND t.published_at IS NOT NULL
                    OR t.supervisor_id = auth.uid ()
                    OR t.co_supervisor_id = auth.uid ()
                    OR t.opponent_id = auth.uid ()
                )
        )
        OR EXISTS (
            SELECT 1
            FROM public.user_roles
            WHERE
                user_id = auth.uid ()
                AND role_id = 'admin'
        )
    );

DROP POLICY IF EXISTS "reviews_insert_reviewer" ON public.thesis_reviews;

CREATE POLICY "reviews_insert_reviewer" ON public.thesis_reviews FOR
INSERT
WITH
    CHECK (
        reviewer_id = auth.uid ()
        AND EXISTS (
            SELECT 1
            FROM public.theses t
            WHERE
                t.id = thesis_reviews.thesis_id
                AND (
                    t.supervisor_id = auth.uid ()
                    OR t.co_supervisor_id = auth.uid ()
                    OR t.opponent_id = auth.uid ()
                )
        )
    );

DROP POLICY IF EXISTS "reviews_update_reviewer" ON public.thesis_reviews;

CREATE POLICY "reviews_update_reviewer" ON public.thesis_reviews FOR
UPDATE USING (
    reviewer_id = auth.uid ()
    OR EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE
            user_id = auth.uid ()
            AND role_id = 'admin'
    )
);

-- =====================================================
-- THESIS FILES Policies
-- =====================================================

-- Students can insert/select files for their thesis
-- Supervisors can insert/select files for theses they supervise
DROP POLICY IF EXISTS "files_select_policy" ON public.thesis_files;

CREATE POLICY "files_select_policy" ON public.thesis_files FOR
SELECT USING (
        owner_id = auth.uid ()
        OR EXISTS (
            SELECT 1
            FROM public.theses t
            WHERE
                t.id = thesis_files.thesis_id
                AND (
                    t.student_id = auth.uid ()
                    OR t.supervisor_id = auth.uid ()
                    OR t.co_supervisor_id = auth.uid ()
                    OR t.opponent_id = auth.uid ()
                )
        )
        OR EXISTS (
            SELECT 1
            FROM public.user_roles
            WHERE
                user_id = auth.uid ()
                AND role_id = 'admin'
        )
    );

DROP POLICY IF EXISTS "files_insert_owner" ON public.thesis_files;

CREATE POLICY "files_insert_owner" ON public.thesis_files FOR
INSERT
WITH
    CHECK (
        owner_id = auth.uid ()
        AND (
            EXISTS (
                SELECT 1
                FROM public.theses t
                WHERE
                    t.id = thesis_files.thesis_id
                    AND t.student_id = auth.uid ()
            )
            OR EXISTS (
                SELECT 1
                FROM public.theses t
                WHERE
                    t.id = thesis_files.thesis_id
                    AND (
                        t.supervisor_id = auth.uid ()
                        OR t.co_supervisor_id = auth.uid ()
                        OR t.opponent_id = auth.uid ()
                    )
            )
        )
    );

DROP POLICY IF EXISTS "files_delete_owner" ON public.thesis_files;

CREATE POLICY "files_delete_owner" ON public.thesis_files FOR DELETE USING (
    owner_id = auth.uid ()
    OR EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE
            user_id = auth.uid ()
            AND role_id = 'admin'
    )
);

-- =====================================================
-- THESIS ASSIGNMENT REQUESTS Policies
-- =====================================================

-- Students can insert/select/delete their own pending requests
DROP POLICY IF EXISTS "requests_select_policy" ON public.thesis_assignment_requests;

CREATE POLICY "requests_select_policy" ON public.thesis_assignment_requests FOR
SELECT USING (
        student_id = auth.uid ()
        OR EXISTS (
            SELECT 1
            FROM public.thesis_topics tt
            WHERE
                tt.id = thesis_assignment_requests.topic_id
                AND tt.created_by = auth.uid ()
        )
        OR EXISTS (
            SELECT 1
            FROM public.user_roles
            WHERE
                user_id = auth.uid ()
                AND role_id = 'admin'
        )
    );

DROP POLICY IF EXISTS "requests_insert_student" ON public.thesis_assignment_requests;

CREATE POLICY "requests_insert_student" ON public.thesis_assignment_requests FOR
INSERT
WITH
    CHECK (
        student_id = auth.uid ()
        AND EXISTS (
            SELECT 1
            FROM public.user_roles
            WHERE
                user_id = auth.uid ()
                AND role_id = 'student'
        )
        -- Ensure student doesn't already have a thesis
        AND NOT EXISTS (
            SELECT 1
            FROM public.theses
            WHERE
                student_id = auth.uid ()
        )
    );

DROP POLICY IF EXISTS "requests_delete_student" ON public.thesis_assignment_requests;

CREATE POLICY "requests_delete_student" ON public.thesis_assignment_requests FOR DELETE USING (
    student_id = auth.uid ()
    AND status = 'pending'
);

-- Teachers can update requests for their topics (approve/reject)
DROP POLICY IF EXISTS "requests_update_teacher" ON public.thesis_assignment_requests;

CREATE POLICY "requests_update_teacher" ON public.thesis_assignment_requests FOR
UPDATE USING (
    EXISTS (
        SELECT 1
        FROM public.thesis_topics tt
        WHERE
            tt.id = thesis_assignment_requests.topic_id
            AND tt.created_by = auth.uid ()
    )
    OR EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE
            user_id = auth.uid ()
            AND role_id = 'admin'
    )
);

-- =====================================================
-- SECTION 5: Seeds (Sample Data)
-- =====================================================

-- Insert sample thesis topics
-- Note: Replace UUID values with actual teacher user IDs from your database

DO $$
DECLARE
  teacher_id UUID;
BEGIN
  -- Get a teacher user ID (first teacher found)
  SELECT user_id INTO teacher_id
  FROM public.user_roles
  WHERE role_id = 'teacher'
  LIMIT 1;

  -- Only insert if we found a teacher
  IF teacher_id IS NOT NULL THEN
    INSERT INTO public.thesis_topics (title, summary, faculty, department, degree_level, tags, capacity, published, created_by)
    VALUES
      (
        'Machine Learning for Healthcare Analytics',
        'Develop ML models to predict patient outcomes using historical healthcare data. Focus on interpretability and clinical applicability.',
        'Faculty of Informatics',
        'Computer Science',
        'Bachelor',
        ARRAY['machine-learning', 'healthcare', 'data-science'],
        2,
        TRUE,
        teacher_id
      ),
      (
        'Blockchain-based Supply Chain Management',
        'Design and implement a decentralized supply chain tracking system using blockchain technology.',
        'Faculty of Informatics',
        'Computer Science',
        'Master',
        ARRAY['blockchain', 'distributed-systems', 'supply-chain'],
        1,
        TRUE,
        teacher_id
      ),
      (
        'Natural Language Processing for Legal Documents',
        'Build NLP models to extract and classify information from legal texts. Requires understanding of legal terminology.',
        'Faculty of Informatics',
        'Computer Science',
        'Master',
        ARRAY['nlp', 'legal-tech', 'text-mining'],
        1,
        FALSE,
        teacher_id
      ),
      (
        'IoT Security Framework for Smart Homes',
        'Research and develop security protocols for IoT devices in smart home environments.',
        'Faculty of Informatics',
        'Information Security',
        'Bachelor',
        ARRAY['iot', 'security', 'smart-home'],
        2,
        TRUE,
        teacher_id
      )
    ON CONFLICT DO NOTHING;
  END IF;
END $$;

-- =====================================================
-- SECTION 6: Storage Buckets & Policies
-- =====================================================

-- NOTE: Storage buckets must be created manually via Supabase Dashboard
-- Navigate to: Storage → Create Bucket
-- 1. Create bucket: 'thesis-docs' (Private)
-- 2. Create bucket: 'thesis-reviews' (Private)

-- Storage policies must be added via Dashboard or using storage.policies RPC

-- Example Storage Policy SQL (run separately or via Dashboard):
/*

-- THESIS-DOCS Bucket Policies (Student uploads)

-- Students can upload to their own thesis folder
CREATE POLICY "thesis_docs_insert_student"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'thesis-docs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Students can read their own files
CREATE POLICY "thesis_docs_select_student"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'thesis-docs'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (
      SELECT 1 FROM public.theses t
      WHERE t.student_id::text = (storage.foldername(name))[1]
      AND (t.supervisor_id = auth.uid() OR t.co_supervisor_id = auth.uid() OR t.opponent_id = auth.uid())
    )
  )
);

-- THESIS-REVIEWS Bucket Policies (Teacher uploads)

-- Teachers can upload to thesis review folder
CREATE POLICY "thesis_reviews_insert_teacher"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'thesis-reviews'
  AND EXISTS (
    SELECT 1 FROM public.theses t
    WHERE t.id::text = (storage.foldername(name))[1]
    AND (t.supervisor_id = auth.uid() OR t.co_supervisor_id = auth.uid() OR t.opponent_id = auth.uid())
  )
);

-- Teachers and students can read review files
CREATE POLICY "thesis_reviews_select"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'thesis-reviews'
  AND EXISTS (
    SELECT 1 FROM public.theses t
    WHERE t.id::text = (storage.foldername(name))[1]
    AND (
      t.student_id = auth.uid()
      OR t.supervisor_id = auth.uid()
      OR t.co_supervisor_id = auth.uid()
      OR t.opponent_id = auth.uid()
    )
  )
);

*/

-- =====================================================
-- SECTION 7: Verification Queries
-- =====================================================

-- Check all thesis tables exist
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name LIKE 'thesis%'
ORDER BY table_name;

-- Check sample topics were inserted
SELECT id, title, published, created_by FROM public.thesis_topics;

-- Check RLS is enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename LIKE 'thesis%';

-- Count policies per table
SELECT schemaname, tablename, COUNT(*) as policy_count
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename LIKE 'thesis%'
GROUP BY schemaname, tablename
ORDER BY tablename;

-- =====================================================
-- SECTION 8: Rollback (if needed)
-- =====================================================

-- Uncomment and run this section to completely remove Week 10 thesis schema

/*
BEGIN;

-- Drop policies first
DROP POLICY IF EXISTS "thesis_topics_select_published" ON public.thesis_topics;
DROP POLICY IF EXISTS "thesis_topics_insert_teacher" ON public.thesis_topics;
DROP POLICY IF EXISTS "thesis_topics_update_own" ON public.thesis_topics;
DROP POLICY IF EXISTS "thesis_topics_delete_own" ON public.thesis_topics;

DROP POLICY IF EXISTS "theses_select_policy" ON public.theses;
DROP POLICY IF EXISTS "theses_insert_supervisor" ON public.theses;
DROP POLICY IF EXISTS "theses_update_policy" ON public.theses;

DROP POLICY IF EXISTS "milestones_select_policy" ON public.thesis_milestones;
DROP POLICY IF EXISTS "milestones_insert_supervisor" ON public.thesis_milestones;
DROP POLICY IF EXISTS "milestones_update_supervisor" ON public.thesis_milestones;
DROP POLICY IF EXISTS "milestones_delete_supervisor" ON public.thesis_milestones;

DROP POLICY IF EXISTS "submissions_select_policy" ON public.thesis_milestone_submissions;
DROP POLICY IF EXISTS "submissions_insert_student" ON public.thesis_milestone_submissions;
DROP POLICY IF EXISTS "submissions_update_policy" ON public.thesis_milestone_submissions;

DROP POLICY IF EXISTS "reviews_select_policy" ON public.thesis_reviews;
DROP POLICY IF EXISTS "reviews_insert_reviewer" ON public.thesis_reviews;
DROP POLICY IF EXISTS "reviews_update_reviewer" ON public.thesis_reviews;

DROP POLICY IF EXISTS "files_select_policy" ON public.thesis_files;
DROP POLICY IF EXISTS "files_insert_owner" ON public.thesis_files;
DROP POLICY IF EXISTS "files_delete_owner" ON public.thesis_files;

DROP POLICY IF EXISTS "requests_select_policy" ON public.thesis_assignment_requests;
DROP POLICY IF EXISTS "requests_insert_student" ON public.thesis_assignment_requests;
DROP POLICY IF EXISTS "requests_delete_student" ON public.thesis_assignment_requests;
DROP POLICY IF EXISTS "requests_update_teacher" ON public.thesis_assignment_requests;

-- Drop triggers
DROP TRIGGER IF EXISTS set_thesis_topics_updated_at ON public.thesis_topics;
DROP TRIGGER IF EXISTS set_theses_updated_at ON public.theses;
DROP TRIGGER IF EXISTS set_thesis_milestones_updated_at ON public.thesis_milestones;
DROP TRIGGER IF EXISTS set_milestone_submissions_updated_at ON public.thesis_milestone_submissions;
DROP TRIGGER IF EXISTS set_thesis_reviews_updated_at ON public.thesis_reviews;
DROP TRIGGER IF EXISTS compute_thesis_grade_letter_trigger ON public.theses;

-- Drop tables (in reverse dependency order)
DROP TABLE IF EXISTS public.thesis_assignment_requests CASCADE;
DROP TABLE IF EXISTS public.thesis_files CASCADE;
DROP TABLE IF EXISTS public.thesis_reviews CASCADE;
DROP TABLE IF EXISTS public.thesis_milestone_submissions CASCADE;
DROP TABLE IF EXISTS public.thesis_milestones CASCADE;
DROP TABLE IF EXISTS public.theses CASCADE;
DROP TABLE IF EXISTS public.thesis_topics CASCADE;

-- Drop enums
DROP TYPE IF EXISTS request_status CASCADE;
DROP TYPE IF EXISTS review_role CASCADE;
DROP TYPE IF EXISTS submission_status CASCADE;
DROP TYPE IF EXISTS thesis_status CASCADE;

COMMIT;
*/