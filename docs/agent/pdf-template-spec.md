# docs/agent/pdf-template-spec.md

## PDF Template & Rendering Spec

### Rendering Strategy
- Server-side PDF generation in the **Node** runtime.
- Two viable approaches (choose one based on deployment constraints; document choice in the runbook):
  1) **HTML → PDF via Puppeteer** for pixel-accurate output (headers/footers, page breaks).
  2) **@react-pdf/renderer** for React-based declarative PDFs (less HTML/CSS reuse, but no headless Chrome).

### Template Model
- **certificate_templates.schema_json** describes:
  - **variables**: keys & types (string/date/enum/number) and labels per language.
  - **layout**: optional sections, header/footer image paths, signature block switches.
- Templates are language-specific with `type + version + language`.
- The API fills variables from DB (profile/enrollment/accommodation) + form inputs.

### File Naming & Paths
- Generated student PDFs → `certificates/<user_id>/<request_id>.pdf`
- Admin official copies → `official-certificates/<request_id>.pdf`

### Accessibility & i18n
- Font embedding with language coverage; date/number **locale-aware** formatting.
- Support LTR for now; keep layout resilient for future RTL.

### Runtime & Streaming
- Use a **route handler** when streaming/large output is needed; otherwise a **server action** that generates and uploads the PDF, returning Storage metadata + signed URL.
