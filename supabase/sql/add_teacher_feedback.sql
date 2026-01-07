-- Add teacher feedback column to thesis_milestone_submissions

ALTER TABLE thesis_milestone_submissions
ADD COLUMN IF NOT EXISTS teacher_feedback TEXT;