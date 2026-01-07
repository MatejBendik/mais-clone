# docs/agent/tasks-admin-certificates.md

## Admin — Certificates Requests (UI + Actions)

### Route
- `app/(dashboard)/admin/certificates/requests/page.tsx`
  - Filters: status/type/AY/user; table with pagination.
  - Row actions: **Fulfill** (upload signed PDF), **Add note**, **View request**.

### Server Actions
- `fulfillOfficialCopy(requestId, file)` — upload to `official-certificates/<request_id>.pdf`, set `official_file_path`, `status='fulfilled'`, `fulfilled_at`, `fulfilled_by`.
- `updateRequestStatus(requestId, status, note?)` — admin-only status transitions (including `failed`).

### Audit
- Persist `notes` for context. Consider optional `print_jobs` logging for generator diagnostics.
- Revalidate list & detail; toast on success/failure.
