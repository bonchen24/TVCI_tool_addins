# Shared Form Metadata and Mobile Sidebar Implementation Plan

> **For agentic workers:** Work through the checkboxes in order. Write and run each regression test before changing the production behavior it covers.

**Goal:** Keep form metadata coherent from entry through template changes to DOCX output, make catalog entry rules explicit, and make the template sidebar usable on mobile.

**Architecture:** Keep one canonical form value for administrative locality (`place`) and issue date (`NGAY_BAN_HANH`); resolve schema-specific IDs and DOCX tags at the form/template boundary. Keep semantically distinct event venue and event time fields independent. Reuse the existing Vietnamese search and date picker components, with per-field custom-value policy and responsive touch sizing.

**Tech Stack:** React 18, TypeScript, Next.js, Tailwind CSS, Vitest, Testing Library, Tiptap, DOCX exporter/importer.

**Spec:** `design.md` §14; accepted task requirements in the user request.

## Global Constraints

- Preserve each template's existing field IDs, tags, aliases, document structure, and verified canonical DOCX mappings.
- `DIA_DIEM` (event venue) and `THOI_GIAN` (event time) remain distinct from administrative locality and issue date.
- No new UI dependency; use the existing searchable select, date picker, template engine, and draft store.
- Keep free-form entry available for business-entered metadata; finite enumerations must reject custom values.
- Do not deploy or modify production data.

---

### Task 1: Canonical metadata state and template mapping

**Files:**
- Modify: `web_app/src/templates/form-draft-store.ts`
- Modify: `web_app/src/templates/form-validation.ts`
- Modify: `web_app/src/templates/engine.ts` only if regression tests show a missing schema-tag lookup
- Modify: `web_app/src/components/layout/Sidebar.tsx`
- Modify: `src/word/form-content-control.service.ts` if the existing document-number DOCX regression remains reproducible
- Test: `web_app/tests/unit/form-persistence.test.tsx`
- Test: `web_app/tests/unit/form-schema.test.ts`
- Test: `web_app/tests/unit/template-engine.test.ts`
- Test: `tests/templates/m1-ssot-sync.test.ts`

- [x] Add failing tests proving a single entered `place` and issue date survive template switches where field IDs differ (`place`/`DIA_DANH`, `NGAY_BAN_HANH`/`NGAY_THANG`) and are projected to the destination schema's tag.
- [x] Add failing tests proving `DIA_DIEM` and `THOI_GIAN` remain independent values and never overwrite administrative place/date.
- [x] Run only the affected Vitest files and confirm each new assertion fails for the expected mapping/state reason.
- [x] Implement canonical state lookup and schema-specific projection at the boundary; keep field IDs and DOCX tags intact.
- [x] Fix the baseline duplicate-suffix defect in `preserveTemplateDocumentNumber` with the existing failing regression; keep its template label and suffix behavior.
- [x] Run the affected Vitest files and confirm both the new tests and existing persistence/template mapping tests pass.

### Task 2: Searchable select policy and date validation

**Files:**
- Modify: `web_app/src/templates/types.ts`
- Modify: `web_app/src/components/ui/SearchableSelect.tsx`
- Modify: `web_app/src/components/ui/VietnameseDatePicker.tsx`
- Test: `web_app/src/components/ui/SearchableSelect.test.tsx`
- Test: `web_app/src/components/ui/VietnameseDatePicker.test.tsx`
- Test: `web_app/tests/unit/form-schema.test.ts`

- [x] Add failing component tests for accented/unaccented search, keyboard selection, custom-value enabled/disabled behavior, and retaining a selected value that is absent from refreshed options.
- [x] Add failing date-picker tests for `dd/mm/yyyy` display, direct-entry slash formatting, leap-year validity, invalid calendar dates, and stable date parts for ISO values.
- [x] Run the new tests and confirm they fail because the tested contract is absent or incorrect.
- [x] Add explicit `allowCustomValue` field metadata; default finite select fields to catalog-only, while allowing free-form business metadata where configured.
- [x] Preserve the existing date picker behavior and tighten only any validation gaps revealed by tests. Keep touch targets at least 44px on mobile and the compact desktop sizing.
- [x] Run the affected Vitest files and confirm all pass.

### Task 3: Sidebar labels, single locality input, and mobile layout

**Files:**
- Modify: `web_app/src/components/layout/Sidebar.tsx`
- Test: `web_app/src/components/layout/Sidebar.template-replacement.test.tsx`
- Test: `web_app/tests/unit/template-ui.test.tsx`

- [x] Add failing tests for user-facing action labels and explanatory copy, one locality input per selected schema, field-level custom-value policy, and mobile drawer/field scrolling without fixed-height clipping.
- [x] Run the affected component tests and confirm the expected failures.
- [x] Wire the searchable-select policy from schema metadata, show the single canonical locality field and reuse it in date previews, and retain schema-tagged values at the action boundary.
- [x] Replace visible “Tier 1/2” labels with “Tạo văn bản theo mẫu” and “Điền vào văn bản hiện tại”, with concise descriptions.
- [x] Adapt the drawer to the mobile header and dynamic viewport; make the form region scroll within available height, inputs usable with the software keyboard, and mobile touch targets at least 44px. Keep the existing desktop sidebar behavior.
- [x] Run the affected component tests and inspect the rendered UI at 360px, 390px, 768px, 1024px, and 1440px where browser tooling is available.

### Task 4: DOCX regression and final verification

**Files:**
- Modify: `web_app/tests/unit/docx-roundtrip-regression.test.ts`
- Modify: `web_app/tests/unit/template-engine.test.ts`
- Modify: `design.md` §14 to record which locality/date tags share administrative metadata and which event fields remain distinct.

- [x] Add a failing DOCX regression proving canonical locality and date values render once in the correct administrative header/date fields, while event venue/time values remain in their own fields.
- [x] Run the focused DOCX and template-engine tests and confirm the regression fails before implementation.
- [x] Implement the smallest mapping change needed to pass; verify template IDs/tags and document structure remain unchanged.
- [x] Run focused DOCX regression tests, then the requested root typecheck, full unit suite, production build, manifest validation, and the web app typecheck/test/build commands.
- [x] Run browser checks at five viewport widths; this repository has no Playwright test project/config, so used a headless Chromium smoke check for tabs, drawer bounds, scrolling, and the single locality field.
- [x] Review the complete diff, scan for destructive SQL, commit only this task's plan/code/tests, and report the branch commit SHA plus any integration blocker.

## Verification Results

- Root `npm run typecheck`, `npm test -- --runInBand` (93 suites / 553 tests), `npm run build`, and `npm run validate-manifest` passed.
- Web app `pnpm run typecheck` and `pnpm run build` passed. Full Vitest completed with 88 suites passing and 2 failing tests (567 passed / 2 failed) in untouched `src/components/editor/EditorToolbar.test.tsx`; the same two failures reproduce in isolation.
- Focused form, selector, date-picker, template-engine, Sidebar, and DOCX round-trip tests passed. The DOCX regression failed against the old engine lookup and passed after adding `NGAY_THANG`/`issueDate` support.
- `npm run test:docx` could not start because this Windows runner has no Python interpreter or `py` launcher; `python.exe` resolves only to the Microsoft Store app alias.
- Headless Chromium checks passed at 360, 390, 768, 1024, and 1440 CSS px. The local preview logs a pre-existing 404 for `/brand/tvci.png`; no page JavaScript errors occurred.
- The repository scan found an existing legacy-schema `DROP TABLE` path in `web_app/src/db/schema.ts`; that file was not changed and no database migration or deployment was run.
