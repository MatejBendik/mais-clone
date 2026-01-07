# docs/agent/tasks-messages.md

## Messaging — Inbox, View, Compose

### Route
- `app/(dashboard)/messages/page.tsx`
  - Toolbar: search (`subject|sender`), filter: **All / Unread / With attachment**.
  - **Table** (desktop) / **DataList** (mobile).
  - **Message modal**: full body, metadata (From, Date), recipients, attachments (download via signed URL), **Reply**.
  - **Compose modal**: To (user lookup), CC (optional), Subject, Body (Markdown), **Attach files**.

### Server Actions
- `sendMessage({to: uuid[], cc?: uuid[], subject, body, files?})`
  - Create `messages` (sender = `auth.uid()`), `message_recipients` rows, upload attachments to `messages-attachments/messages/<message_id>/...`, set `has_attachments`.
- `markRead(messageId)` — update `message_recipients.read_at` only for the current recipient.
- `toggleArchive(messageId)` — flip `archived` for current recipient row.

### Validation & Limits
- **Zod** schemas; file size caps; allowed MIME whitelist.
- Pagination & index usage (`created_at desc`).

### Security
- Render only messages where the user is sender or recipient; limit attachment signed URLs accordingly.
