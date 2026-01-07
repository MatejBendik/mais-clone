-- Add missing columns to courses table

-- Add description column to courses table
ALTER TABLE courses ADD COLUMN IF NOT EXISTS description TEXT;

-- Optional: Add some sample descriptions for existing courses
-- UPDATE courses
-- SET description = 'Course description here'
-- WHERE description IS NULL;