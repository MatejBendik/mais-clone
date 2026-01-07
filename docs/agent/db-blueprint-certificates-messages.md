# docs/agent/db-blueprint-certificates-messages.md

## DB Blueprint — Certificates & Messaging

### Certificates (entities)
- **certificate_templates**
  - `id (uuid PK)`, `type (text enum: study_confirmation|accommodation_contract|...)`, `version (int)`, `language (text)`, `title (text)`
  - `schema_json (jsonb)` — expected variables and i18n labels
  - `is_active (bool, default true)`, `created_by (uuid -> profiles.id)`, `created_at (timestamptz default now())`, `updated_at (timestamptz)`
  - Indexes: `(type, language, is_active)`, `(created_by)`
- **certificate_requests**
  - `id (uuid PK)`, `user_id (uuid -> auth.users.id)`, `type (text)`, `language (text)`, `purpose (text)`
  - `academic_year (text)`, `status (text enum: draft|generated|requested_official|fulfilled|failed default 'draft')`
  - `generated_file_path (text?)`, `official_file_path (text?)`, `notes (text?)`
  - Timestamps: `created_at`, `generated_at?`, `fulfilled_at?`, `fulfilled_by? (uuid -> profiles.id)`
  - Indexes: `(user_id, created_at desc)`, `(status)`, `(academic_year)`
- **print_jobs (optional)**
  - `id (uuid PK)`, `request_id (uuid -> certificate_requests.id)`, `engine (text)`, `status (text)`, `log_text (text?)`
  - `started_at`, `finished_at?`
  - Index: `(request_id)`

**Storage buckets (private)**:
- `certificates` — auto-generated PDFs
- `official-certificates` — signed/stamped PDFs uploaded by admin

### Messaging (entities)
- **messages**
  - `id (uuid PK)`, `sender_id (uuid -> auth.users.id)`, `subject (text)`, `body_md (text)`
  - `has_attachments (bool default false)`, `created_at (timestamptz default now())`
  - Indexes: `(sender_id, created_at desc)`, `(created_at desc)`
- **message_recipients**
  - `id (uuid PK)`, `message_id (uuid -> messages.id)`, `recipient_id (uuid -> auth.users.id)`
  - `read_at (timestamptz?)`, `archived (bool default false)`, `created_at (timestamptz default now())`
  - Unique: `(message_id, recipient_id)`
  - Indexes: `(recipient_id, created_at desc)`, `(read_at)`, `(archived)`
- **message_attachments**
  - `id (uuid PK)`, `message_id (uuid -> messages.id)`
  - `file_path (text)`, `filename (text)`, `size_bytes (bigint)`, `mime (text)`, `created_at (timestamptz default now())`
  - Indexes: `(message_id)`, `(created_at desc)`

**Storage buckets (private)**:
- `messages-attachments` — files per message (path: `messages/<message_id>/<filename>`)

### Derived Values & Behaviors
- **Certificates**:
  - `status` transitions: `draft → generated → requested_official → fulfilled` (or `failed`).
  - History lists both generated and official PDFs.
- **Messaging**:
  - Unread counts via `message_recipients.read_at is null`; per-recipient state.
  - `has_attachments` flag for quick filtering.

### Ownership & Authorization (RLS model)
- `certificate_requests`: owner can `select/insert/update` own rows; only admin can set `fulfilled_*` fields and write `official_file_path`.
- `certificate_templates`: read active templates; admin-only `insert/update`.
- `messages`: sender can `select` their own messages; any authenticated can `insert`; admin can audit.
- `message_recipients`: visible to the `recipient_id`; sender visibility via join for the parent message; recipient can update `read_at/archived`.
- `message_attachments`: only sender and listed recipients of the parent message can `select`; admin can audit.
