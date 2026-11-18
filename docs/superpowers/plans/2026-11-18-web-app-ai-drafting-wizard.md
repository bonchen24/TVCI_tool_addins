# Web App AI Drafting Wizard Plan

## Scope and decisions

Implement the approved five-step AI drafting flow only in `web_app/`. Keep the Word Add-in and the existing AI sidebar intact. The wizard stages one source, editable body, field map, and revision history; it applies only after explicit confirmation to the existing Tiptap A4 editor through the verified template renderer.

Use only `isOfficialTemplateVerified` templates. Copy recipients only from explicit `Kính gửi:` lines. Leave issue date and document identifiers blank unless the user edits them. Include the complete original source in every generation request. Keep AI revisions as candidates until accepted. With no real provider key, continue in manual mode and never call the mock provider. Confirm before replacing text already in A4; cancellation keeps the wizard open.

## Files and test boundaries

- `web_app/src/ai/drafting-wizard.ts`: conservative field extraction, request construction, and verified-template rendering.
- `web_app/src/ai/drafting-wizard.test.ts`: explicit recipients, blank issue date/identifier, retained source facts, and canonical render.
- `web_app/src/components/ai/AiDraftingWizardModal.tsx`: accessible five-step flow, manual mode, refinement candidates, editable fields/body, and final confirmation.
- `web_app/src/components/ai/AiDraftingWizardModal.test.tsx`: transitions, manual fallback, revision preservation, and apply callback.
- `web_app/src/components/layout/Header.tsx` and `Header.test.tsx`: discoverable entry point.
- `web_app/src/components/editor/EditorWorkspace.tsx`: open modal and apply reviewed template/body to the existing editor with overwrite confirmation.
- `design.md` and `docs/README.md`: record the persistent workflow and index this plan.

## Tasks

1. Implement wizard helpers to pass their focused tests; verify recipients and dates against the supplied IEMM sample shape.
2. Implement the modal against transition and apply tests; retain source, current edits, accepted fields, and unaccepted AI candidates separately.
3. Wire the Header entry and editor apply callback; test that a canceled overwrite does not change the editor or close the wizard.
4. Update the design SSOT and documentation index; run the focused tests, `pnpm run typecheck`, and `pnpm run build` from `web_app/`. Run the Impeccable detector on changed UI files. Do not deploy or commit.

## Verification contract

- Focused tests prove all five steps, strict recipient extraction, no receipt-date promotion, no mock call without a configured key, preservation of edited text when a revision is generated, and explicit apply semantics.
- Typecheck and production build pass from `web_app/`.
- No Word Add-in files change. No Docker deployment is run.
