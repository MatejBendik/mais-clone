# docs/agent/db-sql-plan-certificates-messages.md

## DB SQL Plan — Complete Implementation for Supabase Dashboard

### 1) Create Tables (execute in order)

```sql
-- 1.1) certificate_templates
CREATE TABLE certificate_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('study_confirmation', 'accommodation_contract')),
  version int NOT NULL DEFAULT 1,
  language text NOT NULL CHECK (language IN ('en', 'sk')),
  title text NOT NULL,
  schema_json jsonb NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (type, version, language)
);

CREATE INDEX idx_certificate_templates_type_lang_active ON certificate_templates(type, language, is_active);
CREATE INDEX idx_certificate_templates_created_by ON certificate_templates(created_by);

-- updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_certificate_templates_updated_at
  BEFORE UPDATE ON certificate_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- 1.2) certificate_requests
CREATE TABLE certificate_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('study_confirmation', 'accommodation_contract')),
  language text NOT NULL CHECK (language IN ('en', 'sk')),
  purpose text,
  academic_year text NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'generated', 'requested_official', 'fulfilled', 'failed')),
  generated_file_path text,
  official_file_path text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  generated_at timestamptz,
  fulfilled_at timestamptz,
  fulfilled_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_certificate_requests_user_created ON certificate_requests(user_id, created_at DESC);
CREATE INDEX idx_certificate_requests_status ON certificate_requests(status);
CREATE INDEX idx_certificate_requests_academic_year ON certificate_requests(academic_year);

CREATE TRIGGER set_certificate_requests_updated_at
  BEFORE UPDATE ON certificate_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- 1.3) print_jobs (optional, for diagnostics)
CREATE TABLE print_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES certificate_requests(id) ON DELETE CASCADE,
  engine text NOT NULL,
  status text NOT NULL CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  log_text text,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);

CREATE INDEX idx_print_jobs_request_id ON print_jobs(request_id);

-- 1.4) messages
CREATE TABLE messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject text NOT NULL,
  body_md text NOT NULL,
  has_attachments boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_messages_sender_created ON messages(sender_id, created_at DESC);
CREATE INDEX idx_messages_created ON messages(created_at DESC);

-- 1.5) message_recipients
CREATE TABLE message_recipients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  read_at timestamptz,
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (message_id, recipient_id)
);

CREATE INDEX idx_message_recipients_recipient_created ON message_recipients(recipient_id, created_at DESC);
CREATE INDEX idx_message_recipients_read_at ON message_recipients(read_at);
CREATE INDEX idx_message_recipients_archived ON message_recipients(archived);
CREATE INDEX idx_message_recipients_message_id ON message_recipients(message_id);

-- 1.6) message_attachments
CREATE TABLE message_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  file_path text NOT NULL,
  filename text NOT NULL,
  size_bytes bigint NOT NULL,
  mime text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_message_attachments_message_id ON message_attachments(message_id);
CREATE INDEX idx_message_attachments_created ON message_attachments(created_at DESC);
```

### 2) Enable RLS on All Tables

```sql
ALTER TABLE certificate_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificate_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE print_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_attachments ENABLE ROW LEVEL SECURITY;
```

### 3) RLS Policies

```sql
-- Helper function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin(user_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = $1 AND role_id = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3.1) certificate_templates policies
-- SELECT active templates for all authenticated
CREATE POLICY "Authenticated users can view active templates"
  ON certificate_templates FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Admins can insert/update/delete templates
CREATE POLICY "Admins can insert templates"
  ON certificate_templates FOR INSERT
  TO authenticated
  WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "Admins can update templates"
  ON certificate_templates FOR UPDATE
  TO authenticated
  USING (is_admin(auth.uid()))
  WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "Admins can delete templates"
  ON certificate_templates FOR DELETE
  TO authenticated
  USING (is_admin(auth.uid()));

-- 3.2) certificate_requests policies
-- Owner can select their own requests
CREATE POLICY "Users can view own certificate requests"
  ON certificate_requests FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR is_admin(auth.uid()));

-- Owner can insert their own requests
CREATE POLICY "Users can create own certificate requests"
  ON certificate_requests FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Owner can update their own requests (but not fulfilled fields)
CREATE POLICY "Users can update own certificate requests"
  ON certificate_requests FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid() AND
    (status != 'fulfilled' OR is_admin(auth.uid()))
  );

-- Admins can update any request (including fulfilled fields)
CREATE POLICY "Admins can update any certificate request"
  ON certificate_requests FOR UPDATE
  TO authenticated
  USING (is_admin(auth.uid()))
  WITH CHECK (is_admin(auth.uid()));

-- 3.3) print_jobs policies (admin only)
CREATE POLICY "Admins can view print jobs"
  ON print_jobs FOR SELECT
  TO authenticated
  USING (is_admin(auth.uid()));

CREATE POLICY "Admins can insert print jobs"
  ON print_jobs FOR INSERT
  TO authenticated
  WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "Admins can update print jobs"
  ON print_jobs FOR UPDATE
  TO authenticated
  USING (is_admin(auth.uid()))
  WITH CHECK (is_admin(auth.uid()));

-- 3.4) messages policies
-- Any authenticated user can insert messages (as sender)
CREATE POLICY "Users can send messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (sender_id = auth.uid());

-- Sender can view their own sent messages
CREATE POLICY "Senders can view own messages"
  ON messages FOR SELECT
  TO authenticated
  USING (sender_id = auth.uid());

-- Recipients can view messages sent to them
CREATE POLICY "Recipients can view received messages"
  ON messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM message_recipients
      WHERE message_recipients.message_id = messages.id
      AND message_recipients.recipient_id = auth.uid()
    )
  );

-- Admins can view all messages
CREATE POLICY "Admins can view all messages"
  ON messages FOR SELECT
  TO authenticated
  USING (is_admin(auth.uid()));

-- 3.5) message_recipients policies
-- Recipients can view their own recipient records
CREATE POLICY "Recipients can view own recipient records"
  ON message_recipients FOR SELECT
  TO authenticated
  USING (recipient_id = auth.uid());

-- Senders can view recipient lists for their messages
CREATE POLICY "Senders can view recipients of own messages"
  ON message_recipients FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM messages
      WHERE messages.id = message_recipients.message_id
      AND messages.sender_id = auth.uid()
    )
  );

-- Admins can view all recipient records
CREATE POLICY "Admins can view all recipient records"
  ON message_recipients FOR SELECT
  TO authenticated
  USING (is_admin(auth.uid()));

-- Recipients can update their own read_at and archived status
CREATE POLICY "Recipients can update own recipient records"
  ON message_recipients FOR UPDATE
  TO authenticated
  USING (recipient_id = auth.uid())
  WITH CHECK (recipient_id = auth.uid());

-- System can insert recipient records (sender at message creation)
CREATE POLICY "Senders can insert recipients"
  ON message_recipients FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM messages
      WHERE messages.id = message_recipients.message_id
      AND messages.sender_id = auth.uid()
    )
  );

-- 3.6) message_attachments policies
-- Sender can view attachments of their messages
CREATE POLICY "Senders can view attachments of own messages"
  ON message_attachments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM messages
      WHERE messages.id = message_attachments.message_id
      AND messages.sender_id = auth.uid()
    )
  );

-- Recipients can view attachments of messages they received
CREATE POLICY "Recipients can view attachments of received messages"
  ON message_attachments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM message_recipients
      WHERE message_recipients.message_id = message_attachments.message_id
      AND message_recipients.recipient_id = auth.uid()
    )
  );

-- Admins can view all attachments
CREATE POLICY "Admins can view all attachments"
  ON message_attachments FOR SELECT
  TO authenticated
  USING (is_admin(auth.uid()));

-- Sender can insert attachments at message creation
CREATE POLICY "Senders can insert attachments"
  ON message_attachments FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM messages
      WHERE messages.id = message_attachments.message_id
      AND messages.sender_id = auth.uid()
    )
  );
```

### 4) Storage Buckets & Policies

```sql
-- Create storage buckets (execute in Supabase Dashboard → Storage)
-- All buckets must be PRIVATE

-- Bucket: certificates
INSERT INTO storage.buckets (id, name, public)
VALUES ('certificates', 'certificates', false);

-- Bucket: official-certificates
INSERT INTO storage.buckets (id, name, public)
VALUES ('official-certificates', 'official-certificates', false);

-- Bucket: messages-attachments
INSERT INTO storage.buckets (id, name, public)
VALUES ('messages-attachments', 'messages-attachments', false);

-- Storage policies for 'certificates' bucket
-- Path format: certificates/{user_id}/{request_id}.pdf

-- Users can view their own certificates
CREATE POLICY "Users can view own certificates"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'certificates' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Admins can view all certificates
CREATE POLICY "Admins can view all certificates"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'certificates' AND
    is_admin(auth.uid())
  );

-- System/server can insert certificates (via service role in server actions)
CREATE POLICY "Service can insert certificates"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'certificates' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Storage policies for 'official-certificates' bucket
-- Path format: official-certificates/{request_id}.pdf

-- Users can view official certificates for their requests
CREATE POLICY "Users can view own official certificates"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'official-certificates' AND
    EXISTS (
      SELECT 1 FROM certificate_requests
      WHERE certificate_requests.official_file_path = storage.objects.name
      AND certificate_requests.user_id = auth.uid()
    )
  );

-- Admins can view all official certificates
CREATE POLICY "Admins can view all official certificates"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'official-certificates' AND
    is_admin(auth.uid())
  );

-- Admins can insert official certificates
CREATE POLICY "Admins can insert official certificates"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'official-certificates' AND
    is_admin(auth.uid())
  );

-- Storage policies for 'messages-attachments' bucket
-- Path format: messages-attachments/messages/{message_id}/{filename}

-- Senders can view attachments of their messages
CREATE POLICY "Senders can view message attachments"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'messages-attachments' AND
    EXISTS (
      SELECT 1 FROM messages
      WHERE (storage.foldername(name))[2] = messages.id::text
      AND messages.sender_id = auth.uid()
    )
  );

-- Recipients can view attachments of messages they received
CREATE POLICY "Recipients can view message attachments"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'messages-attachments' AND
    EXISTS (
      SELECT 1 FROM message_recipients
      JOIN messages ON messages.id = message_recipients.message_id
      WHERE (storage.foldername(name))[2] = messages.id::text
      AND message_recipients.recipient_id = auth.uid()
    )
  );

-- Admins can view all message attachments
CREATE POLICY "Admins can view all message attachments"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'messages-attachments' AND
    is_admin(auth.uid())
  );

-- Senders can insert attachments when composing
CREATE POLICY "Senders can insert message attachments"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'messages-attachments' AND
    EXISTS (
      SELECT 1 FROM messages
      WHERE (storage.foldername(name))[2] = messages.id::text
      AND messages.sender_id = auth.uid()
    )
  );
```

### 5) Seed Data

```sql
-- Seed certificate_templates for study_confirmation (EN & SK)
INSERT INTO certificate_templates (type, version, language, title, schema_json, is_active)
VALUES
  (
    'study_confirmation',
    1,
    'en',
    'Study Confirmation Certificate',
    '{
      "variables": {
        "full_name": {"type": "string", "label": "Full Name"},
        "birth_date": {"type": "date", "label": "Date of Birth"},
        "programme": {"type": "string", "label": "Study Programme"},
        "academic_year": {"type": "string", "label": "Academic Year"},
        "study_form": {"type": "string", "label": "Study Form"},
        "duration": {"type": "string", "label": "Study Duration"},
        "purpose": {"type": "string", "label": "Purpose"}
      },
      "layout": {
        "header": true,
        "footer": true,
        "signature": true
      }
    }'::jsonb,
    true
  ),
  (
    'study_confirmation',
    1,
    'sk',
    'Potvrdenie o štúdiu',
    '{
      "variables": {
        "full_name": {"type": "string", "label": "Celé meno"},
        "birth_date": {"type": "date", "label": "Dátum narodenia"},
        "programme": {"type": "string", "label": "Študijný program"},
        "academic_year": {"type": "string", "label": "Akademický rok"},
        "study_form": {"type": "string", "label": "Forma štúdia"},
        "duration": {"type": "string", "label": "Dĺžka štúdia"},
        "purpose": {"type": "string", "label": "Účel"}
      },
      "layout": {
        "header": true,
        "footer": true,
        "signature": true
      }
    }'::jsonb,
    true
  );

-- Seed certificate_templates for accommodation_contract (EN & SK)
INSERT INTO certificate_templates (type, version, language, title, schema_json, is_active)
VALUES
  (
    'accommodation_contract',
    1,
    'en',
    'Accommodation Contract',
    '{
      "variables": {
        "full_name": {"type": "string", "label": "Full Name"},
        "address": {"type": "string", "label": "Permanent Address"},
        "dormitory": {"type": "string", "label": "Dormitory"},
        "block": {"type": "string", "label": "Block"},
        "room": {"type": "string", "label": "Room Number"},
        "academic_year": {"type": "string", "label": "Academic Year"},
        "contact": {"type": "string", "label": "Contact Information"}
      },
      "layout": {
        "header": true,
        "footer": true,
        "signature": true
      }
    }'::jsonb,
    true
  ),
  (
    'accommodation_contract',
    1,
    'sk',
    'Zmluva o ubytovaní',
    '{
      "variables": {
        "full_name": {"type": "string", "label": "Celé meno"},
        "address": {"type": "string", "label": "Trvalá adresa"},
        "dormitory": {"type": "string", "label": "Internát"},
        "block": {"type": "string", "label": "Blok"},
        "room": {"type": "string", "label": "Číslo izby"},
        "academic_year": {"type": "string", "label": "Akademický rok"},
        "contact": {"type": "string", "label": "Kontaktné informácie"}
      },
      "layout": {
        "header": true,
        "footer": true,
        "signature": true
      }
    }'::jsonb,
    true
  );
```

### 6) Verification Queries

```sql
-- Test as student (set session user via Supabase SQL Editor)
-- Verify student cannot access other users' certificate_requests
SELECT * FROM certificate_requests WHERE user_id != auth.uid();
-- Should return empty

-- Verify student can see their own requests
SELECT * FROM certificate_requests WHERE user_id = auth.uid();
-- Should return only own requests

-- Verify student cannot see messages they didn't send or receive
SELECT * FROM messages
WHERE sender_id != auth.uid()
AND id NOT IN (
  SELECT message_id FROM message_recipients WHERE recipient_id = auth.uid()
);
-- Should return empty

-- Test as admin
-- Admins should see all certificate_requests
SELECT COUNT(*) FROM certificate_requests;
-- Should return all rows

-- Admins should see all messages
SELECT COUNT(*) FROM messages;
-- Should return all rows
```

### 7) Rollback (if needed)

```sql
-- Drop policies first
DROP POLICY IF EXISTS "Users can view active templates" ON certificate_templates;
DROP POLICY IF EXISTS "Admins can insert templates" ON certificate_templates;
DROP POLICY IF EXISTS "Admins can update templates" ON certificate_templates;
DROP POLICY IF EXISTS "Admins can delete templates" ON certificate_templates;

DROP POLICY IF EXISTS "Users can view own certificate requests" ON certificate_requests;
DROP POLICY IF EXISTS "Users can create own certificate requests" ON certificate_requests;
DROP POLICY IF EXISTS "Users can update own certificate requests" ON certificate_requests;
DROP POLICY IF EXISTS "Admins can update any certificate request" ON certificate_requests;

DROP POLICY IF EXISTS "Admins can view print jobs" ON print_jobs;
DROP POLICY IF EXISTS "Admins can insert print jobs" ON print_jobs;
DROP POLICY IF EXISTS "Admins can update print jobs" ON print_jobs;

DROP POLICY IF EXISTS "Users can send messages" ON messages;
DROP POLICY IF EXISTS "Senders can view own messages" ON messages;
DROP POLICY IF EXISTS "Recipients can view received messages" ON messages;
DROP POLICY IF EXISTS "Admins can view all messages" ON messages;

DROP POLICY IF EXISTS "Recipients can view own recipient records" ON message_recipients;
DROP POLICY IF EXISTS "Senders can view recipients of own messages" ON message_recipients;
DROP POLICY IF EXISTS "Admins can view all recipient records" ON message_recipients;
DROP POLICY IF EXISTS "Recipients can update own recipient records" ON message_recipients;
DROP POLICY IF EXISTS "Senders can insert recipients" ON message_recipients;

DROP POLICY IF EXISTS "Senders can view attachments of own messages" ON message_attachments;
DROP POLICY IF EXISTS "Recipients can view attachments of received messages" ON message_attachments;
DROP POLICY IF EXISTS "Admins can view all attachments" ON message_attachments;
DROP POLICY IF EXISTS "Senders can insert attachments" ON message_attachments;

-- Drop storage policies
DROP POLICY IF EXISTS "Users can view own certificates" ON storage.objects;
DROP POLICY IF EXISTS "Admins can view all certificates" ON storage.objects;
DROP POLICY IF EXISTS "Service can insert certificates" ON storage.objects;
DROP POLICY IF EXISTS "Users can view own official certificates" ON storage.objects;
DROP POLICY IF EXISTS "Admins can view all official certificates" ON storage.objects;
DROP POLICY IF EXISTS "Admins can insert official certificates" ON storage.objects;
DROP POLICY IF EXISTS "Senders can view message attachments" ON storage.objects;
DROP POLICY IF EXISTS "Recipients can view message attachments" ON storage.objects;
DROP POLICY IF EXISTS "Admins can view all message attachments" ON storage.objects;
DROP POLICY IF EXISTS "Senders can insert message attachments" ON storage.objects;

-- Drop tables in reverse dependency order
DROP TABLE IF EXISTS message_attachments CASCADE;
DROP TABLE IF EXISTS message_recipients CASCADE;
DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS print_jobs CASCADE;
DROP TABLE IF EXISTS certificate_requests CASCADE;
DROP TABLE IF EXISTS certificate_templates CASCADE;

-- Drop helper function
DROP FUNCTION IF EXISTS is_admin(uuid);
DROP FUNCTION IF EXISTS update_updated_at_column();

-- Drop storage buckets (via Dashboard or SQL)
DELETE FROM storage.buckets WHERE id IN ('certificates', 'official-certificates', 'messages-attachments');
```
