# docs/agent/overview-certificates-messages.md

## Week 11 — Overview: Certificates & Printouts + Messaging

### Goals
Ship student-facing **Certificates & Printouts** and a modern **Messaging** module, with private Storage, signed URLs, and RLS-enforced access. Keep the UI aligned with our shadcn/ui conventions and App Router patterns.

### Success Criteria
- Students can generate multilingual PDFs (Study Confirmation, Accommodation Contract), preview HTML, then **Generate** (PDF → private Storage) and **download via signed URL**.
- A **History** table lists previous printouts. Students can **Request Official Copy**; admins fulfill by uploading a signed/stamped PDF.
- Messaging supports inbox search/filter, read/unread, attachments, compose/reply modals, and per-recipient state.
- **RLS** blocks cross-user access. **Private Storage** + **signed URLs** control file access.
- All mutations via **Server Actions** (or route handlers where streaming/decoupled is needed), validated with **Zod**, and revalidated with `revalidatePath`/tags.

### User Stories
- **Student**: Generate a “Study Confirmation” in EN/SK, provide purpose, preview HTML → generate PDF; see history and download. Request an **Official Copy**. Use Messaging to write to a teacher, attach files, and track unread.
- **Admin**: Manage **Official Copy Requests**, upload a final signed PDF, mark fulfilled; audit Messaging when needed.
- **Teacher**: Use Messaging (receive/send), read attachments via signed URLs.

### UX Guardrails
- Clean, paginated tables; toolbar with AY selector and filters.
- Status chips (draft/generated/requested_official/fulfilled/failed).
- Skeletons/empty states; toast feedback for all writes.
- Respect mobile: stacked cards for list views; modal details.

### Roles & Access
- Reuse role model (student/teacher/admin). Admin oversees templates/requests and audits messages. Students only see their own certificate requests and messages; recipients-only visibility for inbox content. Attachments are private and scoped to sender/recipients via signed URLs.
