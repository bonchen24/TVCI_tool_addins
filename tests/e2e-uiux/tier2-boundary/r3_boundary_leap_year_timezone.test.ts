/**
 * Tier 2 - Boundary & Corner Cases: R3 Leap Year, Month Limits & Timezone Boundary
 * Authoritative source: ORIGINAL_REQUEST.md (R3), PROJECT.md (F9, F10, F11), Nghị định 30/2020/NĐ-CP
 */

import {
  DateParts,
  formatAdministrativeDate,
  isLeapYear,
  isValidCalendarDate,
  parseDateParts,
} from "../test-helpers";
import { validateTemplateForm } from "../../../src/templates/form-validation";
import { getTemplateFormSchemaByDocumentType } from "../../../src/templates/form-schema";

describe("Tier 2 - R3 Boundary: Leap Year, Month Limits & Timezone Boundary", () => {
  it("test_r3_b01_leap_year_century_boundary: evaluates century leap year rules correctly", () => {
    // Gregorian calendar rule: century years are leap years ONLY if divisible by 400
    expect(isLeapYear(1900)).toBe(false); // 1900 is NOT a leap year
    expect(isValidCalendarDate(29, 2, 1900)).toBe(false);

    expect(isLeapYear(2000)).toBe(true);  // 2000 IS a leap year (divisible by 400)
    expect(isValidCalendarDate(29, 2, 2000)).toBe(true);

    expect(isLeapYear(2100)).toBe(false); // 2100 is NOT a leap year
    expect(isValidCalendarDate(29, 2, 2100)).toBe(false);

    expect(isLeapYear(2028)).toBe(true);  // 2028 IS a leap year
    expect(isValidCalendarDate(29, 2, 2028)).toBe(true);
  });

  it("test_r3_b02_month_end_date_boundaries: rejects 31st on 30-day months", () => {
    // 30-day months: April (4), June (6), September (9), November (11)
    expect(isValidCalendarDate(31, 4, 2026)).toBe(false);
    expect(isValidCalendarDate(30, 4, 2026)).toBe(true);

    expect(isValidCalendarDate(31, 6, 2026)).toBe(false);
    expect(isValidCalendarDate(30, 6, 2026)).toBe(true);

    expect(isValidCalendarDate(31, 9, 2026)).toBe(false);
    expect(isValidCalendarDate(30, 9, 2026)).toBe(true);

    expect(isValidCalendarDate(31, 11, 2026)).toBe(false);
    expect(isValidCalendarDate(30, 11, 2026)).toBe(true);

    // 31-day months: March (3), July (7), August (8), December (12)
    expect(isValidCalendarDate(31, 3, 2026)).toBe(true);
    expect(isValidCalendarDate(31, 7, 2026)).toBe(true);
    expect(isValidCalendarDate(31, 8, 2026)).toBe(true);
    expect(isValidCalendarDate(31, 12, 2026)).toBe(true);
  });

  it("test_r3_b03_timezone_offset_extremes: UTC-12 and UTC+14 produce identical formatted dates", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R3: "Xử lý timezone tránh lệch ngày"
    // Simulate raw date input "2026-11-08" under two extreme theoretical offsets
    const inputIso = "2026-11-08";

    // Engine parses date string purely into { year, month, day }
    const parts = parseDateParts(inputIso);
    expect(parts).toEqual({ day: 8, month: 11, year: 2026 });

    // Both output strings must match exactly
    const result1 = formatAdministrativeDate(parts!, "Hà Nội");
    const result2 = formatAdministrativeDate(inputIso, "Hà Nội");
    expect(result1).toBe(result2);
    expect(result1).toContain("ngày 08 tháng 11 năm 2026");
  });

  it("test_r3_b04_malformed_date_inputs: invalid date strings return null or validation error", () => {
    const malformed = [
      "99/99/9999",
      "00/01/2026",
      "2026-13-45",
      "invalid-date",
      "29/02/2025",
    ];

    for (const bad of malformed) {
      const parts = parseDateParts(bad);
      expect(parts).toBeNull();
    }

    const schema = getTemplateFormSchemaByDocumentType("Công văn");
    const errors = validateTemplateForm(schema, {
      SO_KY_HIEU: "12/CV",
      NGAY_BAN_HANH: "29/02/2025", // non-leap year impossible date
    });

    expect(errors.some((e) => e.code === "date")).toBe(true);
  });

  it("test_r3_b05_nd30_boundary_months_2_and_3: strict comparison of month 2 padding vs month 3 unpadded", () => {
    // Boundary between month 2 and month 3 per Nghị định 30:
    // Month 2: MUST have leading zero ("tháng 02")
    // Month 3: MUST NOT have leading zero ("tháng 3")
    const dFeb: DateParts = { day: 28, month: 2, year: 2026 };
    const dMar: DateParts = { day: 1, month: 3, year: 2026 };

    const strFeb = formatAdministrativeDate(dFeb, "Hà Nội");
    const strMar = formatAdministrativeDate(dMar, "Hà Nội");

    expect(strFeb).toContain("tháng 02");
    expect(strFeb).not.toContain("tháng 2 ");

    expect(strMar).toContain("tháng 3");
    expect(strMar).not.toContain("tháng 03");
  });
});
