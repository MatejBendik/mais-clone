# docs/agent/db-sql-plan-certificates-messages.md

## DB SQL Plan — Spec for Copilot to Expand (Supabase Dashboard)

> This file is a **spec**. Copilot will replace each step with full SQL blocks and Storage policies. Keep table/constraint names consistent with the blueprint.

### 1) Create Tables (order matters)
1. `certificate_templates`
2. `certificate_requests`
3. `print_jobs` (optional)
4. `messages`
5. `message_recipients` (UNIQUE `(message_id, recipient_id)`)
6. `message_attachments`

Add `created_at default now()`, `updated_at` triggers where appropriate.

### 2) Enable RLS on All Tables
- `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`

### 3) Policies
- **certificate_templates**
  - `SELECT` active for all authenticated; `INSERT/UPDATE/DELETE` only for admins.
- **certificate_requests**
  - Owner (`user_id = auth.uid()`) may `SELECT/INSERT/UPDATE` while not `fulfilled`.
  - Only admins can set `status='fulfilled'`, `official_file_path`, and `fulfilled_*`.
- **print_jobs** (optional, admin-only)
  - Admin `SELECT/INSERT/UPDATE`.
- **messages**
  - `INSERT` any authenticated (as `sender_id = auth.uid()`).
  - `SELECT` permitted to `sender_id = auth.uid()` or to users that appear in `message_recipients` for that `message_id`. Admin unrestricted.
- **message_recipients**
  - `SELECT/UPDATE` where `recipient_id = auth.uid()` (update only `read_at`, `archived`).
  - Sender may `SELECT` linked rows for messages they sent (for participant listing).
- **message_attachments**
  - `SELECT` for `sender_id` of parent message or users in `message_recipients` for that `message_id`. Admin unrestricted.
  - `INSERT` only by `sender_id` at message creation time.

> Copilot: implement these with secure `USING` and `WITH CHECK` clauses and indexes for performance.

### 4) Storage Buckets (all **private**)
- `certificates`, `official-certificates`, `messages-attachments`

Storage policies must mirror DB:
- **certificates/official-certificates**: object path includes `user_id` or `request_id`. Owner & admin may `select`; only generator/admin may `insert`.
- **messages-attachments**: path `messages/<message_id>/<filename>`; only message sender and listed recipients may `select`; sender may `insert` on compose.

### 5) Seed Data
- `certificate_templates` seeds (EN/SK) for:
  - `study_confirmation` — variables: `full_name`, `birth_date`, `programme`, `academic_year`, `study_form`, `duration`, `purpose`.
  - `accommodation_contract` — variables: `full_name`, `address`, `dormitory`, `block`, `room`, `academic_year`, `contact`.

### 6) Verification Queries
- Student cannot access other users’ `certificate_requests` or `messages`.
- Sender can see their own messages; recipients can see where they are listed; attachments scoped accordingly.
- Admin can read all tables and Storage via policies.

### 7) Rollback
- Drop in reverse dependency order: policies → attachments → recipients → messages → print_jobs → certificate_requests → templates; then buckets (if required).
