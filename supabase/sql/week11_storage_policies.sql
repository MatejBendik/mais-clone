-- Week 11: Storage RLS Policies for Certificates and Messages
-- Make sure you've already created these buckets manually in Supabase Dashboard:
-- 1. certificates (private)
-- 2. official-certificates (private)
-- 3. messages-attachments (private)

-- ============================================
-- CERTIFICATES BUCKET POLICIES
-- ============================================
-- Path format: {user_id}/{request_id}.pdf

-- Drop existing policies if any
DROP POLICY IF EXISTS "Users can view own certificates" ON storage.objects;

DROP POLICY IF EXISTS "Admins can view all certificates" ON storage.objects;

DROP POLICY IF EXISTS "Service can insert certificates" ON storage.objects;

-- Users can view their own certificates
CREATE POLICY "Users can view own certificates"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'certificates' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Admins can view all certificates
CREATE POLICY "Admins can view all certificates" ON storage.objects FOR
SELECT USING (
        bucket_id = 'certificates'
        AND is_admin (auth.uid ())
    );

-- Users can insert their own certificates (via server actions)
CREATE POLICY "Service can insert certificates"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'certificates' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================
-- OFFICIAL CERTIFICATES BUCKET POLICIES
-- ============================================
-- Path format: {request_id}.pdf

-- Drop existing policies if any
DROP POLICY IF EXISTS "Users can view own official certificates" ON storage.objects;

DROP POLICY IF EXISTS "Admins can view all official certificates" ON storage.objects;

DROP POLICY IF EXISTS "Admins can insert official certificates" ON storage.objects;

-- Users can view official certificates for their requests
CREATE POLICY "Users can view own official certificates" ON storage.objects FOR
SELECT USING (
        bucket_id = 'official-certificates'
        AND EXISTS (
            SELECT 1
            FROM certificate_requests
            WHERE
                certificate_requests.official_file_path = storage.objects.name
                AND certificate_requests.user_id = auth.uid ()
        )
    );

-- Admins can view all official certificates
CREATE POLICY "Admins can view all official certificates" ON storage.objects FOR
SELECT USING (
        bucket_id = 'official-certificates'
        AND is_admin (auth.uid ())
    );

-- Admins can insert official certificates
CREATE POLICY "Admins can insert official certificates" ON storage.objects FOR
INSERT
WITH
    CHECK (
        bucket_id = 'official-certificates'
        AND is_admin (auth.uid ())
    );

-- ============================================
-- MESSAGES ATTACHMENTS BUCKET POLICIES
-- ============================================
-- Path format: {message_id}/{filename}

-- Drop existing policies if any
DROP POLICY IF EXISTS "Senders can view message attachments" ON storage.objects;

DROP POLICY IF EXISTS "Recipients can view message attachments" ON storage.objects;

DROP POLICY IF EXISTS "Senders can insert message attachments" ON storage.objects;

DROP POLICY IF EXISTS "Admins can view all message attachments" ON storage.objects;

-- Senders can view attachments of their messages
CREATE POLICY "Senders can view message attachments"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'messages-attachments' AND
    EXISTS (
      SELECT 1 FROM messages
      WHERE (storage.foldername(name))[1] = messages.id::text
      AND messages.sender_id = auth.uid()
    )
  );

-- Recipients can view attachments of messages they received
CREATE POLICY "Recipients can view message attachments"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'messages-attachments' AND
    EXISTS (
      SELECT 1 FROM message_recipients
      JOIN messages ON messages.id = message_recipients.message_id
      WHERE (storage.foldername(name))[1] = messages.id::text
      AND message_recipients.recipient_id = auth.uid()
    )
  );

-- Senders can insert attachments for their messages
CREATE POLICY "Senders can insert message attachments"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'messages-attachments' AND
    EXISTS (
      SELECT 1 FROM messages
      WHERE (storage.foldername(name))[1] = messages.id::text
      AND messages.sender_id = auth.uid()
    )
  );

-- Admins can view all message attachments
CREATE POLICY "Admins can view all message attachments" ON storage.objects FOR
SELECT USING (
        bucket_id = 'messages-attachments'
        AND is_admin (auth.uid ())
    );