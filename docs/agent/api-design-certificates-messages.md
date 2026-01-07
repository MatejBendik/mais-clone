# docs/agent/api-design-certificates-messages.md

## API Design — Server Actions vs Route Handlers

### Choose the Primitive
- **Server Actions**: user-initiated form submits (preview, generate PDF, send message, mark read, fulfill official copy).
- **Route Handlers**: streaming PDF responses (optional), or future queued exports.

### Validation & Errors
- **Zod** for inputs; return structured error objects with field-level messages for RHF.
- Toast-friendly success/failure messages.

### Revalidation
- Use `revalidatePath` or **tags** for:
  - `'/certificates'` (student history)
  - `'/admin/certificates/requests'` (admin queue)
  - `'/messages'` and unread counters

### Security
- Never trust client role flags. Server reads session via **@supabase/ssr** helper; verify **ownership** (request `user_id`) and **membership** (recipient list, admin role).
- RLS remains the backstop; all SQL and Storage policies align with the blueprint.
