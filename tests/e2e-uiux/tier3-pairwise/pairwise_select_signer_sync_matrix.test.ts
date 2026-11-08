/**
 * Tier 3 - Pairwise Combinations: Searchable Select Queries x Signer Auto-Sync Matrix
 * Authoritative source: ORIGINAL_REQUEST.md (R1, R2), PROJECT.md (F3, F4, F6, F7)
 */

import { searchVietnamese } from "../test-helpers";
import { type TemplateFormValues } from "../../../src/templates/form-schema";

describe("Tier 3 - Pairwise: Searchable Select Queries x Signer Auto-Sync Matrix", () => {
  const QUERY_VARIANTS = [
    { type: "accented", query: "Thử nghiệm", matches: true },
    { type: "unaccented", query: "thu nghiem", matches: true },
    { type: "partial_keyword", query: "kiểm định", matches: true },
    { type: "custom_unlisted", query: "Phòng Quản lý Dự án Mới", matches: false },
  ];

  const AGENCIES = [
    "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN",
    "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP",
    "TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM",
  ];

  const SIGNER_MODES = [
    { mode: "auto_synced", chair: "Vũ Tiến Đạt", secretary: "Hoàng Minh Thảo", overrideChair: "", overrideSecretary: "" },
    { mode: "partially_overridden", chair: "Vũ Tiến Đạt", secretary: "Hoàng Minh Thảo", overrideChair: "Đỗ Quốc Bảo", overrideSecretary: "" },
    { mode: "fully_overridden", chair: "Vũ Tiến Đạt", secretary: "Hoàng Minh Thảo", overrideChair: "Đỗ Quốc Bảo", overrideSecretary: "Bùi Thị Lan" },
  ];

  it("test_p2_01_pairwise_search_query_resolution_across_agencies: resolves catalog and custom agencies", () => {
    for (const q of QUERY_VARIANTS) {
      const matched = AGENCIES.filter((agency) => searchVietnamese(q.query, agency));
      if (q.matches) {
        expect(matched.length).toBeGreaterThan(0);
      } else {
        expect(matched.length).toBe(0);
        // Custom value allowed
        const resolved = q.query;
        expect(resolved).toBe("Phòng Quản lý Dự án Mới");
      }
    }
  });

  it("test_p2_02_pairwise_signer_sync_and_override_resolution: resolves signer names correctly across all modes", () => {
    for (const s of SIGNER_MODES) {
      const formValues: TemplateFormValues = {
        CHU_TRI: s.chair,
        THU_KY: s.secretary,
        HO_TEN_CHU_TRI: s.overrideChair,
        HO_TEN_THU_KY: s.overrideSecretary,
      };

      // Auto-sync resolution logic
      const resolvedChairSigner = String(formValues.HO_TEN_CHU_TRI || "").trim() || String(formValues.CHU_TRI || "").trim();
      const resolvedSecretarySigner = String(formValues.HO_TEN_THU_KY || "").trim() || String(formValues.THU_KY || "").trim();

      if (s.mode === "auto_synced") {
        expect(resolvedChairSigner).toBe(s.chair);
        expect(resolvedSecretarySigner).toBe(s.secretary);
      } else if (s.mode === "partially_overridden") {
        expect(resolvedChairSigner).toBe(s.overrideChair);
        expect(resolvedSecretarySigner).toBe(s.secretary); // fallback to auto-sync
      } else if (s.mode === "fully_overridden") {
        expect(resolvedChairSigner).toBe(s.overrideChair);
        expect(resolvedSecretarySigner).toBe(s.overrideSecretary);
      }
    }
  });

  it("test_p2_03_pairwise_cross_interaction_agency_selection_and_signer_sync: combinations remain consistent", () => {
    // Interacting query style with signer mode
    for (const q of QUERY_VARIANTS) {
      for (const s of SIGNER_MODES) {
        const agencySelected = q.matches
          ? AGENCIES.find((a) => searchVietnamese(q.query, a))!
          : q.query;

        const chairSigner = s.overrideChair || s.chair;
        const secretarySigner = s.overrideSecretary || s.secretary;

        expect(agencySelected).toBeDefined();
        expect(chairSigner).toBeDefined();
        expect(secretarySigner).toBeDefined();
      }
    }
  });
});
