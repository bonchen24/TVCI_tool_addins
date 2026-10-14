# Administrative Rule Widths Implementation Plan

**Goal:** Make agency, national motto, and subject rules use the legal text-relative lengths in editor previews and exported DOCX, while retaining legacy AST and import/export support.

**Architecture:** Store `adminRule.attrs.widthPt` as an absolute point length. A shared deterministic text-width estimator measures the longest visual line after wrapping to its available cell/page width; agency and abstract rules use 0.4 of that line, while motto rules use the full line. The web AST path normalizes older `widthPercent` nodes with neighboring text. The separate canonical DOCX generator applies the same point-based geometry from its source spec and regenerates its outputs.

**Tech Stack:** TypeScript, Tiptap JSONContent, docx, Vitest, Python, python-docx, unittest.

**Spec:** User-provided TASK 7 requirements and Nghị định 30/2020/NĐ-CP, Phụ lục I, sections 1(b), 2(b), and 4(a).

## Global Constraints

- Keep `AGENCY`, `MOTTO`, and `ABSTRACT` distinct; retain rule presence from existing templates/specs.
- Render a separate centered solid line, never a text underline.
- Clamp line width to the containing cell or page content width.
- Do not modify Header, Sidebar, toolbar, or `web_app/tsconfig.tsbuildinfo`.
- Do not commit or push.

---

### Task 1: Specify the shared width behavior with failing tests

**Files:**
- Create: `web_app/tests/unit/admin-rule-sizing.test.ts`
- Modify: `web_app/tests/unit/template-engine.test.ts`
- Modify: `web_app/tests/unit/editor-extensions.test.ts`
- Modify: `web_app/tests/unit/docx-export.test.ts`
- Modify: `web_app/tests/unit/docx-import.test.ts`
- Modify: `tests/templates/test_canonical_docx_generator.py`

- [x] Assert agency/abstract use 40% of the longest wrapped text line and motto uses 100%.
- [x] Assert multiline/wrapped lines stay within the supplied cell width and are centered.
- [x] Assert legacy `widthPercent` AST nodes normalize from adjacent source text while keeping their kind and order.
- [x] Assert exported DOCX XML contains centered `w:jc`, symmetric `w:ind`, and a single bottom border whose measured dxa width matches the expected kind-specific length.
- [x] Assert importer roundtrip returns all three rule kinds with absolute `widthPt` values.
- [x] Assert canonical generated agency, motto, and configured subject borders have distinct text-relative lengths.
- [x] Add tests before implementation and verify the focused suite passes after implementation.

### Task 2: Implement shared TypeScript sizing and web AST/rendering

**Files:**
- Create: `web_app/src/formatting/admin-rules.ts`
- Modify: `web_app/src/templates/engine.ts`
- Modify: `web_app/src/editor/schema.ts`
- Modify: `web_app/src/editor/extensions.ts`
- Modify: `web_app/src/docx/types.ts`
- Modify: `design.md` section 5 for the durable `adminRule` width unit.

- [x] Implement deterministic glyph-width estimation, word wrapping, kind-specific ratios, width clamping, and legacy AST normalization.
- [x] Generate agency width from the issuing-agency name, motto width from the motto line, and abstract width from its subject; do not create rules for missing subjects.
- [x] Replace sample `widthPercent` values with sample `widthPt` values.
- [x] Render width in CSS points with `max-width: 100%`, auto side margins, and a separate solid rule element.
- [x] Preserve imported/current rule kinds and nodes during normalization.

### Task 3: Implement DOCX geometry and importer compatibility

**Files:**
- Modify: `web_app/src/docx/exporter.ts`
- Modify: `web_app/src/docx/importer.ts`
- Modify: focused DOCX tests from Task 1.

- [x] Serialize `widthPt` to symmetric paragraph indents in dxa, clamped to the parent width, with centered alignment and a single bottom border.
- [x] Recognize bottom paragraph borders on import, infer AGENCY/MOTTO from header cells and ABSTRACT from body context, then normalize widths from adjacent text.
- [x] Normalize legacy AST before serialization so saved documents using `widthPercent` remain exportable.
- [x] Verify export/import/export preserves rule kind, presence, and measured width.

### Task 4: Update and regenerate the root canonical DOCX source

**Files:**
- Modify: `templates/specs/administrative-templates.v1.json`
- Modify: `scripts/generate-canonical-templates.py`
- Modify: `tests/templates/test_canonical_docx_generator.py`
- Regenerate: `canonical_templates/generated/**` through the canonical generator only.

- [x] Add explicit 0.4 and 1.0 width ratios to existing agency, motto, and configured subject rule styles; keep existing `bottomRule` presence flags.
- [x] Set centered symmetric paragraph indents from measured wrapped text width in points before applying the solid bottom border.
- [x] Bump the rule-spec and generator versions, then regenerate canonical DOCX and provenance through the generator.
- [x] Verify generated geometry and deterministic generation without direct edits to generated files; all 23 files pass structural, semantic, deterministic, and visual QA, then sync byte-exact runtime copies.

### Task 5: Verify and preserve workspace state

- [x] Run focused web tests and canonical generator tests.
- [x] Run `npm run typecheck`, `npm test`, `npm run build`, and `npm run validate-manifest` where available.
- [x] Confirm `web_app/tsconfig.tsbuildinfo` is byte-identical to its initial dirty state and inspect the final diff for unrelated changes.
- [x] Report canonical-generator scope and any fixed-template limitations.
