# TVCI Platform — End-to-End Test Infrastructure Specification (TEST_INFRA.md)

## 1. Test Architecture & Verification Philosophy

The TVCI Document & Institution Platform test infrastructure implements an **opaque-box, requirement-driven, contract-based verification model** strictly derived from:
1. `ORIGINAL_REQUEST.md` (Requirements R1 through R6).
2. `PROJECT.md` (Features F1 through F23, interface contracts, and milestone dependencies).
3. **Nghị định số 30/2020/NĐ-CP** của Chính phủ (về công tác văn thư, Phụ lục I - Quy cách và thể thức văn bản hành chính).
4. Standard OpenXML specification (ISO/IEC 29500) for DOCX layout, fonts, and clean paragraph deletion.

### Core Principles
- **Opaque-Box Verification**: Tests exercise public interfaces, form schemas, validation pipelines, responsive layouts, and OpenXML output structures without inspecting internal private state.
- **Authoritative Expected Output Derivation**: Every test assertion is derived from the legislative specifications of NĐ 30/2020/NĐ-CP or explicit project contracts in `PROJECT.md`.
- **Progressive Testability & Isolation**: Tests are self-contained, idempotent, and execute cleanly in any sequence without shared state bleed.
- **Adversarial & Boundary Rigor**: Includes extreme viewports (320px–2560px), virtual keyboard occlusion (50% viewport drop), complex Vietnamese diacritic combinations (ă, â, đ, ê, ô, ơ, ư with tone marks), century leap-year boundaries (1900, 2000, 2024, 2025, 2028, 2100), and XML meta-character escaping (`< > & " '`).

---

## 2. Requirement Coverage Matrix (R1 to R6)

| Req | Requirement Name | Scope / Interface Contract | Target Test Files | Tier 1 | Tier 2 | Tier 3 | Tier 4 |
|:---:|:---|:---|:---|:---:|:---:|:---:|:---:|
| **R1** | Loại bỏ trường trùng lặp & đồng bộ trạng thái | `DocumentMetadataValues`, unified place/date, signer auto-sync (`CHU_TRI`/`THU_KY`), Công văn recipient auto-lead (`"- Như trên;"`), session persistence | `tier1-features/r1_ssot_duplicate_elimination.test.ts`<br>`tier2-boundary/r1_boundary_state_persistence.test.ts` | 6 | 5 | 3 | 4 |
| **R2** | Dropdown tìm kiếm tiếng Việt (Searchable Select) | `searchVietnamese`, keyword tokenization, unaccented matching (`ha noi` -> `Hà Nội`), keyboard navigation, touch targets >= 40px, custom unlisted values | `tier1-features/r2_searchable_select_vietnamese.test.ts`<br>`tier2-boundary/r2_boundary_diacritics_stress.test.ts` | 6 | 5 | 3 | 4 |
| **R3** | Chuẩn hóa DatePicker & Ngày tháng NĐ 30 | `formatAdministrativeDate`, `formatDateForUi`, dd/mm/yyyy display, auto-slashing, leap year math, timezone isolation engine, month padding (`tháng 01/02` vs `tháng 3..12`) | `tier1-features/r3_vietnamese_datepicker_nd30.test.ts`<br>`tier2-boundary/r3_boundary_leap_year_timezone.test.ts` | 6 | 5 | 3 | 4 |
| **R4** | Thiết kế Form Groups & Tối ưu Responsive | Groups A (Thông tin văn bản), B (Nội dung), C (Ký và phát hành); breakpoints 360px/390px/768px/1024px/1440px; scroll margins for virtual keyboard; touch targets | `tier1-features/r4_form_layout_responsive.test.ts`<br>`tier2-boundary/r4_boundary_viewport_keyboard.test.ts` | 5 | 5 | 2 | 4 |
| **R5** | Chuẩn hóa hành động DOCX & Độ chuẩn xác | "Tạo văn bản theo mẫu" vs "Điền vào văn bản hiện tại"; safe in-place field update; zero blank line artifacts (`paragraph.delete()`); Times New Roman, standard A4 margins | `tier1-features/r5_docx_actions_fidelity.test.ts`<br>`tier2-boundary/r5_boundary_docx_safe_filling.test.ts` | 5 | 5 | 3 | 4 |
| **R6** | Rà soát 15 màn hình & Kiểm soát Git | 15 screens audit; manifest XML integrity; design system tokens; zero leaked secrets; automated verification scripts pass | `tier1-features/r6_screen_audit_git_integrity.test.ts`<br>`tier2-boundary/r6_boundary_edge_conditions.test.ts` | 5 | 5 | 1 | 4 |

---

## 3. 4-Tier Test Architecture Layout

The complete E2E UI/UX test suite is co-located in `tests/e2e-uiux/` under root Jest configuration:

```
tests/e2e-uiux/
├── test-helpers.ts                           # Shared testing oracles, ND 30 calendar math, XML validators
├── tier1-features/                           # Tier 1: Core Feature Coverage (>= 5 tests per feature, 33 total)
│   ├── r1_ssot_duplicate_elimination.test.ts # R1: SSOT metadata, eliminate duplicate place, signer auto-sync
│   ├── r2_searchable_select_vietnamese.test.ts# R2: Vietnamese search, unaccented matching, keyboard & touch
│   ├── r3_vietnamese_datepicker_nd30.test.ts # R3: dd/mm/yyyy, auto-slashing, timezone isolation, ND 30 rules
│   ├── r4_form_layout_responsive.test.ts     # R4: Groups A-B-C, responsive 360/390/768/1024/1440px
│   ├── r5_docx_actions_fidelity.test.ts      # R5: Standard action naming, safe in-place fill, zero blank lines
│   └── r6_screen_audit_git_integrity.test.ts # R6: 15-screen audit, manifest XML, design tokens, git cleanliness
├── tier2-boundary/                           # Tier 2: Boundary & Corner Cases (>= 5 tests per feature, 30 total)
│   ├── r1_boundary_state_persistence.test.ts # Empty form values, 2000-char strings, XML escaping, rapid tabs
│   ├── r2_boundary_diacritics_stress.test.ts # Diacritic permutations (Đắk Lắk), 5000-item filter, control chars
│   ├── r3_boundary_leap_year_timezone.test.ts# Century leap years (1900/2000/2100), month ends, UTC-12/UTC+14
│   ├── r4_boundary_viewport_keyboard.test.ts # 320px compact mobile, 2560px 4K, 50% virtual keyboard shrink
│   ├── r5_boundary_docx_safe_filling.test.ts # 0-match controls, partial matches, consecutive blank lines
│   └── r6_boundary_edge_conditions.test.ts   # Offline fallback, corrupted localStorage, modal stack safety
├── tier3-pairwise/                           # Tier 3: Multidimensional Pairwise Combinations (10 tests)
│   ├── pairwise_doc_type_actions_matrix.test.ts      # [Doc Types] x [Actions] x [Place / Date types]
│   ├── pairwise_select_signer_sync_matrix.test.ts    # [Search Query types] x [Signer Sync / Override modes]
│   ├── pairwise_responsive_form_groups_matrix.test.ts# [Breakpoints 360-1440px] x [Groups A-B-C] x [Keyboards]
│   └── pairwise_session_persistence_matrix.test.ts   # [Interruption types] x [Data states] x [Storage limits]
└── tier4-workloads/                          # Tier 4: Real-World Administrative Workload Scenarios (4 tests)
    ├── workload_cong_van_hanh_chinh.test.ts  # End-to-end Official Dispatch (Công văn) with auto '- Như trên;'
    ├── workload_quyet_dinh_ban_hanh.test.ts  # End-to-end Decision (Quyết định) with safe in-place filling
    ├── workload_to_trinh_de_an.test.ts       # End-to-end Proposal (Tờ trình) with timezone isolation & ND 30
    └── workload_bien_ban_giao_ban.test.ts    # End-to-end Meeting Minutes (Biên bản) with chair/secretary sync
```

---

## 4. Test Execution & Verification Commands

### Standard Jest Runner
```bash
# Run the entire 4-tier E2E UI/UX test suite (20 suites, 77 tests)
npm test -- tests/e2e-uiux/

# Run Tier 1 only (Core Feature Coverage)
npm test -- tests/e2e-uiux/tier1-features/

# Run Tier 2 only (Boundary & Corner Cases)
npm test -- tests/e2e-uiux/tier2-boundary/

# Run Tier 3 only (Pairwise Interaction Matrix)
npm test -- tests/e2e-uiux/tier3-pairwise/

# Run Tier 4 only (Real-World Workloads)
npm test -- tests/e2e-uiux/tier4-workloads/
```

### Full Repository Verification Suite
```bash
# 1. Type check
npm run typecheck

# 2. Complete unit, integration, and E2E tests
npm test

# 3. Web App typecheck
npm --prefix web_app run typecheck

# 4. Web App standalone E2E runner
node web_app/e2e-tests/runner.js

# 5. Manifest schema validation
npm run validate-manifest

# 6. Production build check
npm run build
```

---

## 5. Pass / Fail Semantics

- **Exit Code 0**: 100% of test assertions passed cleanly. Zero unhandled rejections or unhandled exceptions.
- **Exit Code 1**: One or more assertions failed. Jest outputs the exact failing suite, file path, line number, expected vs actual diff, and execution time.
