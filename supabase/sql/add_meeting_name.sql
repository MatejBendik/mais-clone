-- Add name column to class_meetings table
-- This allows categorizing meetings as Lecture, Lab, Exercise, Seminar, etc.

ALTER TABLE class_meetings
ADD COLUMN IF NOT EXISTS name VARCHAR(100);

-- Add a comment explaining the column
COMMENT ON COLUMN class_meetings.name IS 'Type/name of the meeting (e.g., Lecture, Lab, Exercise, Seminar)';