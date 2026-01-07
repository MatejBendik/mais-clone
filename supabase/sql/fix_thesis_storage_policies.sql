-- Fix storage policies for thesis-docs bucket

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Students can upload thesis documents" ON storage.objects;

DROP POLICY IF EXISTS "Students can view their own thesis documents" ON storage.objects;

DROP POLICY IF EXISTS "Teachers can view supervised thesis documents" ON storage.objects;

DROP POLICY IF EXISTS "Users can delete their own thesis documents" ON storage.objects;

-- Allow students to upload files to their thesis folders
CREATE POLICY "Students can upload thesis documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'thesis-docs' AND
  (storage.foldername(name))[1] IN (
    SELECT id::text FROM theses WHERE student_id = auth.uid()
  )
);

-- Allow students to view their own thesis files
CREATE POLICY "Students can view their own thesis documents"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'thesis-docs' AND
  (storage.foldername(name))[1] IN (
    SELECT id::text FROM theses WHERE student_id = auth.uid()
  )
);

-- Allow teachers to view files from theses they supervise
CREATE POLICY "Teachers can view supervised thesis documents"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'thesis-docs' AND
  (storage.foldername(name))[1] IN (
    SELECT id::text FROM theses WHERE supervisor_id = auth.uid()
  )
);

-- Allow users to delete their own uploaded files
CREATE POLICY "Users can delete their own thesis documents"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'thesis-docs' AND
  (storage.foldername(name))[1] IN (
    SELECT id::text FROM theses WHERE student_id = auth.uid()
  )
);