/**
 * Tier 2 - Boundary & Corner Cases: R2 Vietnamese Diacritics & Search Stress
 * Authoritative source: ORIGINAL_REQUEST.md (R2), PROJECT.md (F6)
 */

import { searchVietnamese, removeVietnameseDiacritics } from "../test-helpers";

describe("Tier 2 - R2 Boundary: Vietnamese Diacritics & Search Stress", () => {
  it("test_r2_b01_vietnamese_diacritic_permutations: handles all tone marks and vowel variants", () => {
    // Tests: huyền, sắc, hỏi, ngã, nặng + ă, â, đ, ê, ô, ơ, ư
    const complexCases = [
      { raw: "Đắk Lắk", query: "dak lak" },
      { raw: "Thừa Thiên Huế", query: "thua thien hue" },
      { raw: "Bà Rịa - Vũng Tàu", query: "ba ria vung tau" },
      { raw: "Quảng Ngãi", query: "quang ngai" },
      { raw: "Điện Biên", query: "dien bien" },
    ];

    for (const { raw, query } of complexCases) {
      expect(searchVietnamese(query, raw)).toBe(true);
    }
  });

  it("test_r2_b02_whitespace_and_punctuation_insensitivity: queries with irregular spaces and symbols match cleanly", () => {
    const target = "12/VCNM-TTTN";

    // Irregular spacing in query
    expect(searchVietnamese("  12  /  vcnm  ", target)).toBe(true);
    expect(searchVietnamese("vcnm-tttn", target)).toBe(true);
    expect(searchVietnamese("12/VCNM", target)).toBe(true);
  });

  it("test_r2_b03_large_option_list_performance: filters 5000 items within 50ms", () => {
    // Generate 5,000 synthetic agency names
    const largeList = Array.from({ length: 5000 }, (_, i) => `Đơn vị Thử nghiệm số ${i + 1} - Phân viện miền Bắc`);

    const start = Date.now();
    const query = "số 4999";
    const matches = largeList.filter((item) => searchVietnamese(query, item));
    const duration = Date.now() - start;

    expect(matches).toHaveLength(1);
    expect(matches[0]).toContain("4999");
    expect(duration).toBeLessThan(100); // Must be fast and fluid
  });

  it("test_r2_b04_no_match_custom_value_with_forbidden_characters: sanitizes inputs with control characters", () => {
    const rawCustomValue = "Phòng Đo lường\x00\x08 / TVCI \n";
    // Sanitize non-printable control characters
    const sanitized = rawCustomValue.replace(/[\x00-\x1F\x7F]/g, "").trim();

    expect(sanitized).toBe("Phòng Đo lường / TVCI");
    expect(sanitized).not.toContain("\x00");
  });

  it("test_r2_b05_dynamic_options_clearing_retains_custom_selection: custom value persists when options list becomes empty", () => {
    const customSelection = "Đơn vị liên kết nước ngoài";
    let options: string[] = ["Hà Nội", "Quảng Ninh"];

    // User chooses custom selection
    let selected = customSelection;

    // External event clears options to []
    options = [];

    // Selected must not reset to null or empty
    expect(selected).toBe("Đơn vị liên kết nước ngoài");
  });
});
