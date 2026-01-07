-- Remove the automatic grading trigger
-- The component_id link will remain for reference/organization only

DROP TRIGGER IF EXISTS sync_exam_attendance_trigger ON public.exam_registrations;

DROP FUNCTION IF EXISTS sync_exam_attendance_to_grade ();

-- Update comment to reflect the new purpose
COMMENT ON COLUMN public.exam_terms.component_id IS 'Optional reference to assessment component - links exam term to grading component for organizational purposes';