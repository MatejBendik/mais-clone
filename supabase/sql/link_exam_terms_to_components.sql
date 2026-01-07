-- Add a column to exam_terms to link to an assessment component
-- This allows final exam terms to automatically populate grades

ALTER TABLE public.exam_terms
ADD COLUMN IF NOT EXISTS component_id UUID REFERENCES public.assessment_components (id) ON DELETE SET NULL;

-- Add index for the new foreign key
CREATE INDEX IF NOT EXISTS exam_terms_component_idx ON public.exam_terms (component_id);

-- Create a function to sync exam term attendance to component grades
-- When a student is marked as 'attended' for a final exam term that has a linked component,
-- we create/update their component grade with the max points (passing grade)

CREATE OR REPLACE FUNCTION sync_exam_attendance_to_grade()
RETURNS TRIGGER AS $$
DECLARE
  v_component_id UUID;
  v_max_points INTEGER;
  v_offering_id UUID;
BEGIN
  -- Only process if status changed to 'attended'
  IF NEW.status = 'attended' AND (OLD.status IS NULL OR OLD.status != 'attended') THEN
    
    -- Get the component_id and offering_id from the exam term
    SELECT et.component_id, et.offering_id, ac.max_points
    INTO v_component_id, v_offering_id, v_max_points
    FROM public.exam_terms et
    LEFT JOIN public.assessment_components ac ON ac.id = et.component_id
    WHERE et.id = NEW.term_id;
    
    -- Only proceed if this term is linked to a component
    IF v_component_id IS NOT NULL THEN
      
      -- Upsert the component grade with max points (student passed the exam)
      INSERT INTO public.component_grades (
        component_id,
        student_id,
        points_earned,
        graded_by,
        graded_at
      )
      VALUES (
        v_component_id,
        NEW.student_id,
        v_max_points,
        auth.uid(), -- The teacher marking attendance
        NOW()
      )
      ON CONFLICT (component_id, student_id)
      DO UPDATE SET
        points_earned = v_max_points,
        graded_by = auth.uid(),
        graded_at = NOW();
      
    END IF;
    
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on exam_registrations
DROP TRIGGER IF EXISTS sync_exam_attendance_trigger ON public.exam_registrations;

CREATE TRIGGER sync_exam_attendance_trigger
  AFTER INSERT OR UPDATE OF status
  ON public.exam_registrations
  FOR EACH ROW
  EXECUTE FUNCTION sync_exam_attendance_to_grade();

COMMENT ON COLUMN public.exam_terms.component_id IS 'Optional link to assessment component - when students attend this exam term, their grade for this component is automatically set';

COMMENT ON FUNCTION sync_exam_attendance_to_grade () IS 'Automatically creates/updates component grade when student attendance is marked as attended for linked exam terms';