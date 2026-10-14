# Project Memory

No Obsidian MCP is exposed in this Codex runtime. This repository file is the project memory fallback.

## Current web app architecture and invariants

- `design.md` is the source of truth. TVCI accounts use only usernames and passwords; auth stores password, session, and recovery hashes, role/status, and terms acceptance metadata. Normal protected app access requires current terms acceptance. Users can change passwords after confirming the current password. Admin views consent metadata but cannot accept terms for users.
- The TVCI database does not persist document bodies, personal templates, Knowledge, References, prompts, or AI responses. It stores account/security data, consent history, minimal Drive metadata, encrypted Drive credentials, short-lived hashed OAuth state, and only spell-check terms that users explicitly add to their account dictionary. Document text is spell-checked locally in the browser.
- Google Drive is optional, uses only the `drive.file` OAuth scope, and stores content only after the user requests a save. The app manages tagged files under its own `TVCI Document Platform` folders; `AppData/manifest.json` stores metadata. Disconnect and account deletion remove local credentials and attempt remote revocation but never delete or alter Drive files. Normal users can self-delete after confirmation; superadmin self-deletion is blocked.
- Knowledge and Reference items are not automatically learned or added to requests. The user explicitly selects items for the next AI request; only checked items are added as resource context alongside the user's prompt/text. The selection and loaded content stay in workspace memory, appear in a removable queue, and clear after success, document edits, or reset.

## Resolved recovery and context issues

- Recovery is one-use under concurrency: after password hashing, SQLite claims the matching unconsumed credential conditionally inside `BEGIN IMMEDIATE`; password replacement and deletion of all sessions commit in the same transaction. Concurrent attempts cannot both consume the same credential.
- AI context state belongs to the editor workspace, not the conditionally mounted Personal/AI panels. Selection toggles and panel switches therefore cannot leave an unselected payload queued. Only checked resource content is added as context; success clears the queue, a failed request leaves it available for retry, and document edits or creating a new document clear it.

## Interim release checkpoint — 2026-10-11

Status is as of this note, not final deployment. The repository contains two apps: the Office.js Word add-in at the repo root and the standalone Next.js editor in `web_app/`.

Recent code present in the working tree: IEMM/TVCI login experiences; A4 canvas scrolling and zoom with disclaimer; editing and spelling flows plus proofreading approval; explicitly selected AI mock mode and local AI-key handling; dirty-draft unload protection; single-flight Drive actions; DOCX export guard; and the template catalog. Presence in source does not itself establish release acceptance.

### Test and verification evidence

No test, build, typecheck, manifest-validation, or browser acceptance command was run for this documentation checkpoint. The latest suite results recorded in the repository are from 2026-10-03 and predate the current working-tree edits:

- Root Jest (`npm test`): 316 passed.
- `web_app` Vitest (`npm --prefix web_app test -- --run`): 409 passed. The horizontal merged-cell DOCX round-trip using `w:gridSpan` is currently a known failure pending the importer fix; the prior passing count does not cover the present unresolved defect.
- Canonical-template Python unit suite (`python -m unittest discover -s tests/templates -p "test_canonical_template_*.py" -v`): 21 passed.
- Node QA (`npm run test:qa`): 290 passed, 1 failed. The recorded failure is the legacy `qa/template-form-xml.node.test.ts` expectation for SDT controls absent from the generated placeholder-based documents.
- Root and web-app typechecks, root production build, and Office manifest validation were recorded as passing on 2026-10-03; they have not been rerun against the current edits.

### Open release blockers

- DOCX horizontal merged `gridSpan` round-trip failed; importer fix remains pending.
- Recovery data storage in IndexedDB exists; recovery UI integration remains pending.
- The 23/23 canonical templates have not been independently verified against official-source originals.
- Post-login browser acceptance is unavailable and remains unverified.
- Release commit and Docker production deployment remain pending.

For rollback planning, preserve a consistent backup or snapshot of the `web_app` Docker Compose named SQLite volume `tvci_sqlite_data` before replacing or restoring containers. Retain the prior image/tag and Compose configuration, keep the host port `2350` binding accounted for, and do not remove the named volume as part of a container rollback. This checkpoint contains no secrets or personal account data. Update final release status separately after verification.
