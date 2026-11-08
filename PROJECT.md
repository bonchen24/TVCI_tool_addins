# Project: TVCI Document & Institution Platform — UI/UX & DOCX Overhaul

## Architecture
Comprehensive UI/UX overhaul, form optimization, responsive design, Vietnamese search, and DOCX fidelity across TVCI Word Add-in (`src/`) and TVCI Web App (`web_app/`):
- **Data & State Layer**: Unified Single Source of Truth (SSOT) `DocumentMetadataModel` binding issuing agency, parent agency, document symbol/number, place, date, signers, and recipients without duplication or cross-view data loss.
- **Component Layer**: Reusable zero-dependency `SearchableSelect` with Vietnamese diacritics/unaccented search, and `VietnameseDatePicker` with dd/mm/yyyy direct input, calendar popover, leap-year validation, and timezone isolation.
- **Presentation & Responsive Layer**: Structured 3-tier form layout: Group A (Thông tin văn bản), Group B (Nội dung), Group C (Ký và phát hành). Responsive across Mobile (360px, 390px), Tablet (768px), and Desktop (1024px, 1440px) without header overlap or virtual keyboard occlusion.
- **DOCX Interoperability & Fidelity Layer**: User-friendly action naming ("Tạo văn bản theo mẫu" replacing Tier 1, "Điền vào văn bản hiện tại" replacing Tier 2), clean paragraph removal (`paragraph.delete()`) with zero blank line artifacts, 100% field mapping to OpenXML content controls/tokens while preserving user content.
- **Quality & Verification Layer**: Root test suite (`npm run typecheck`, `npm test`, `npm run build`, `npm run validate-manifest`), Web App test suite, independent 4-tier E2E testing track, and Tier 5 adversarial hardening.

## Feature Inventory
| # | Feature | Description | Milestone | Source | Status |
|---|---------|-------------|-----------|--------|--------|
| F1 | Unified Document Metadata Model (SSOT) | Shared state for agency, symbol, place, date, signers, recipients across all views and settings | M1 | Survey 1, Survey 2 | DONE |
| F2 | Elimination of Duplicate "Địa danh" | Remove duplicate place input inside date field renderer in Sidebar; single source of truth | M1 | Survey 1, Survey 2 | DONE |
| F3 | Automatic Signer / Chair Sync in Minutes | Auto-sync `HO_TEN_CHU_TRI` from `CHU_TRI` and `HO_TEN_THU_KY` from `THU_KY` with optional override | M1 | Survey 2 | DONE |
| F4 | Automatic Recipient Lead in Official Letters | Auto-populate first recipient bullet with "- Như trên;" based on `KINH_GUI` in Công văn | M1 | Survey 2 | DONE |
| F5 | Cross-Template Session & Persistent Form State | Preserve `formValues` across sidebar close and tab switch; expand session tags in Word Add-in | M1 | Survey 1, Survey 3 | DONE |
| F6 | Reusable Searchable Select Component | Zero-dependency dropdown with Vietnamese accented/unaccented search, keyboard navigation, touch, custom values | M2 | Survey 1 | PLANNED |
| F7 | Searchable Select Field Integration | Wire Searchable Select into Place, Agency, Document Type, Signer, Department, Recipients | M2 | Survey 1 | PLANNED |
| F8 | Vietnamese DatePicker Component | Dual-mode input: formatted dd/mm/yyyy text input with auto-slashing + calendar popover | M2 | Survey 1, Survey 2 | PLANNED |
| F9 | Pure Calendar & Leap Year Validation | Strict math-based validation blocking impossible dates (29/02 non-leap, 31st on 30-day months) | M2 | Survey 1, Survey 2 | PLANNED |
| F10 | Timezone Isolation Engine | Pure local calendar math `{day, month, year}` preventing day-shift bugs in UTC-5/UTC+7 | M2 | Survey 1, Survey 2 | PLANNED |
| F11 | NĐ 30 Administrative Date Formatter | Strict padding: months 1-2 padded (`tháng 01`), months 3-12 unpadded (`tháng 3`); dynamic place | M2 | Survey 1, Survey 2 | PLANNED |
| F12 | Form Layout Redesign into Groups A, B, C | Group A (Thông tin văn bản), Group B (Nội dung), Group C (Ký và phát hành) across all forms | M3 | Survey 3 | PLANNED |
| F13 | Mobile Responsiveness & Keyboard Occlusion Fix | Fix Header 88px vs Sidebar top-14 overlap; 360/390px overflow; virtual keyboard scroll-margin | M3 | Survey 3 | PLANNED |
| F14 | Tablet & Desktop Horizontal Optimization | 2-column alignment for related fields (A & C); full width for B; sidebar docking at 1024px+ | M3 | Survey 3 | PLANNED |
| F15 | Standardized DOCX Action Terminology | Rename to "Tạo văn bản theo mẫu" & "Điền vào văn bản hiện tại" with descriptions & overwrite warning | M4 | Survey 2, Survey 3 | PLANNED |
| F16 | Safe In-Place DOCX Field Filling | Update Content Controls/tokens without deleting or modifying user-authored body paragraphs | M4 | Survey 2, Survey 3 | PLANNED |
| F17 | Zero Blank Line Clean-Up Artifacts | Clean instruction paragraphs using `paragraph.delete()`; remove initial empty paragraph on insert | M4 | Survey 2, Survey 3 | PLANNED |
| F18 | Template Layout & 2-Column Table Integrity | Maintain font, A4 standard margins, and borderless 2-column header/footer tables | M4 | Survey 2, Survey 3 | PLANNED |
| F19 | Comprehensive 15-Screen Audit & Polish | Audit all 15 screens/panels across Word Add-in and Web App | M5 | Survey 3 | PLANNED |
| F20 | Automated Verification & Test Stabilization | Fix existing vitest failures; 100% pass on typecheck, test, build, validate-manifest | M5 | Survey 3 | PLANNED |
| F21 | Design System & `design.md` Documentation | Update `design.md` with UI/UX decisions, component specifications, and responsive rules | M5 | Survey 2, Survey 3 | PLANNED |
| F22 | Opaque-Box E2E Test Suite (Tiers 1-4) | Independent test suite covering features, boundaries, pairwise combinations, workloads | E2E Track | ORIGINAL_REQUEST | DONE |
| F23 | Adversarial Coverage Hardening (Tier 5) | White-box adversarial testing, edge cases, and final forensic integrity verification | M5 | ORIGINAL_REQUEST | PLANNED |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | `data-model-state-ssot` | Unified metadata model, eliminate duplicate place/fields, auto-sync signers/recipients, form state persistence | none | **DONE** |
| M2 | `searchable-select-datepicker` | SearchableSelect (Vietnamese accent/no-accent), VietnameseDatePicker (dd/mm/yyyy, leap year, timezone isolation, NĐ 30 format) | M1 contracts | **IN_PROGRESS** |
| M3 | `form-groups-responsive` | Form redesign into Groups A-B-C, mobile 360/390px keyboard/header fix, tablet/desktop 2-column optimization | M1, M2 | PLANNED |
| M4 | `docx-action-fidelity` | Action rename ("Tạo văn bản theo mẫu", "Điền vào văn bản hiện tại"), zero blank lines, safe in-place filling, layout fidelity | M1, M2 | PLANNED |
| M5 | `final-convergence-verification` | 15-screen audit, test stabilization, 100% test/build/manifest pass, design.md update, Tier 5 hardening, git commit | M1, M2, M3, M4, E2E Track | PLANNED |
| E2E | `e2e-testing-track` | Independent opaque-box test suite (Tiers 1-4) covering R1-R6, publishes TEST_READY.md | none (parallel) | **DONE** |

## Interface Contracts

### M1 Metadata Model ↔ M2 Components
```typescript
export interface DocumentMetadataValues {
  place: string;                  // e.g. "Hà Nội", "Quảng Ninh"
  date: string;                   // ISO "YYYY-MM-DD" or formatted "dd/mm/yyyy"
  agencyName: string;             // Cơ quan ban hành
  parentAgencyName?: string;       // Cơ quan cấp trên / chủ quản
  documentNumber?: string;        // Số văn bản (e.g. "12")
  documentSymbol?: string;        // Ký hiệu (e.g. "VCNM-TTTN")
  fullSymbol?: string;            // e.g. "12/VCNM-TTTN"
  title: string;                  // Trích yếu
  signerRole: string;             // Chức vụ người ký
  signerName: string;             // Họ tên người ký
  recipients: string[];           // Nơi nhận
}
```

### M2 Date Utility ↔ M4 DOCX Formatting
```typescript
export interface DateParts {
  day: number;
  month: number;
  year: number;
}
export function formatAdministrativeDate(date: string | DateParts, place?: string): string;
// Output: "[place], ngày dd tháng mm/m năm yyyy" per NĐ 30/2020/NĐ-CP
```

### M3 Form Groups ↔ M1 Schemas
```typescript
export type FormGroupKey = 'A_METADATA' | 'B_CONTENT' | 'C_SIGNING';
export interface GroupedFormField {
  group: FormGroupKey;
  gridSpan: 'full' | 'half';
  field: FormFieldDefinition;
}
```

## Code Layout
- Word Add-in: `src/` (components in `src/taskpane/components/`, templates in `src/templates/`, styles in `src/taskpane/styles.css`)
- Web App: `web_app/src/` (components in `web_app/src/components/`, templates in `web_app/src/templates/`, styles in `web_app/src/app/globals.css`)
- Tests: `tests/` (root Jest tests) and `web_app/tests/` (Vitest and E2E runner)
