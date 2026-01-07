# docs/agent/tasks-student-certificates.md

## Student — Certificates & Printouts (UI + Actions)

### Routes
- `app/(dashboard)/certificates/page.tsx`
  - **AY selector**, tabs for **Study Certificates** / **Accommodation**.
  - **Generate New** form (RHF + Zod): `type`, `language`, `purpose`.
  - **Preview** (HTML snapshot) and **Generate** (PDF).
  - **History table**: type, AY, created date, status, language, purpose, **Download** via signed URL, and **Request Official Copy**.

### Server Actions
- `createCertificateRequest(payload)` — create `draft`.
- `previewCertificate(requestId)` — render HTML in-memory.
- `generateCertificatePDF(requestId)` — render PDF, upload → `certificates`, set `status='generated'`, `generated_file_path`.
- `requestOfficialCopy(requestId)` — set `status='requested_official'`.

All mutations validate with **Zod**; on success, call `revalidatePath('/certificates')` and toast.

### Data Binding
- Inputs hydrate from `profile` + `enrollment` + optional accommodation info.
- Preview substitutes variables from DB + input; PDF uses same mapping.

### Security & Storage
- Student can act only on their requests; **signed URL** used for download. No access to other users’ files.
