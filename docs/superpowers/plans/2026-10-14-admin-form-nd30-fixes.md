# Task 8 — Administrative form fixes against Nghị định 30/2020/NĐ-CP

## Scope

- Preserve existing Task 7 changes, especially `adminRule` width work in `engine.ts`, `editor/schema.ts`, and roundtrip tests.
- Do not edit UI Header or toolbar files, canonical DOCX assets, or `web_app/tsconfig.tsbuildinfo`.
- Change only behavior that can be tied to the regulation, existing schema contracts, or explicit placeholders. Record ambiguous authority and recipient choices for manual review.

## Checklist

- [x] Add failing schema and render tests for Công văn, Quyết định, Thông báo, Báo cáo, and Kế hoạch/Biên bản; cover safe defaults, type-specific title/abstract placement, recipient labels, and missing-value placeholders.
- [x] Add failing evaluator tests for a one-recipient inline `Kính gửi` ending in ordinary punctuation and for `Kính gửi` in an unsupported document type.
- [x] Neutralize fabricated document numbers, dates, personal signers, routing recipients, and sample event/body claims in form defaults and catalog output; retain verified issuing-organization profile labels.
- [x] Render Công văn with `V/v` under the number/symbol and without a `CÔNG VĂN` title; render named document types with their own type and unprefixed user trích yếu.
- [x] Add only schema-supported recipient labels; stop generic `Kính gửi` insertion for types without an explicit addressee contract.
- [x] Use visible placeholders for missing date, number, body, recipient, and signer fields; avoid generated current dates and authority/signature claims.
- [x] Keep the A4 geometry from `docx/styles.ts`; inspect export roundtrip and avoid empty signature paragraphs or explicit page breaks.
- [x] Run focused tests, web_app typecheck/build, and required repository verification where feasible; confirm `tsconfig.tsbuildinfo` hash is unchanged.

## Verification evidence

- Focused Vitest suites: template engine, form schema, catalog, rule evaluator, and DOCX roundtrip.
- `web_app` typecheck and production build.
- Root project tests/typecheck/build/manifest validation if dependencies and runtime make them feasible.
- `git diff --check`, targeted diff review, and before/after hash for `web_app/tsconfig.tsbuildinfo`.

## Manual review notes

- `KT.`, `TL.`, and `TUQ.` depend on actual delegation/authorization and must remain user-entered; the template cannot infer authority.
- Exact recipients, archival units, signer role/name, factual legal bases, and internal profile hierarchy need verification by the issuing organization before issuance.
- Optional `Kính gửi` usage varies by document purpose; only explicit schema contracts should cause the renderer to add a label.
