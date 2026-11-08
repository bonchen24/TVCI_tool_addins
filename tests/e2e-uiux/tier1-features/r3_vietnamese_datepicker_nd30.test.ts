/**
 * Tier 1 - Feature Coverage: R3 Standardized DatePicker & NĐ 30 Administrative Date Formatter
 * Authoritative source: ORIGINAL_REQUEST.md (R3), PROJECT.md (F8, F9, F10, F11), Nghị định 30/2020/NĐ-CP
 */

import {
  DateParts,
  formatAdministrativeDate,
  formatDateForUi,
  isValidCalendarDate,
  isLeapYear,
  parseDateParts,
} from "../test-helpers";
import { normalizeDateInputValue } from "../../../src/templates/form-validation";

describe("Tier 1 - R3: Standardized DatePicker & NĐ 30 Administrative Date Formatter", () => {
  it("test_r3_01_ui_display_strictly_dd_mm_yyyy: UI date format is strictly dd/mm/yyyy", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R3: "Thống nhất định dạng hiển thị dd/mm/yyyy (ví dụ: 08/11/2026)"
    const sampleIso = "2026-11-08";
    const formatted = formatDateForUi(sampleIso);
    expect(formatted).toBe("08/11/2026");

    // Single digit day and month
    const partsSingle: DateParts = { day: 5, month: 4, year: 2026 };
    expect(formatDateForUi(partsSingle)).toBe("05/04/2026");
  });

  it("test_r3_02_auto_slashing_on_direct_numeric_input: typing raw digits automatically adds slashes", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R3: "nhập ngày trực tiếp (tự format dấu gạch chéo)"
    expect(normalizeDateInputValue("08")).toBe("08");
    expect(normalizeDateInputValue("0811")).toBe("08/11");
    expect(normalizeDateInputValue("08112026")).toBe("08/11/2026");

    // Existing valid date strings are preserved
    expect(normalizeDateInputValue("08/11/2026")).toBe("08/11/2026");
  });

  it("test_r3_03_leap_year_strict_calendar_math: leap year validation correctly validates 29/02", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R3: "kiểm tra ngày hợp lệ, năm nhuận"
    // 2024 is a leap year (divisible by 4)
    expect(isLeapYear(2024)).toBe(true);
    expect(isValidCalendarDate(29, 2, 2024)).toBe(true);

    // 2025 and 2026 are not leap years
    expect(isLeapYear(2025)).toBe(false);
    expect(isValidCalendarDate(29, 2, 2025)).toBe(false);
    expect(isValidCalendarDate(29, 2, 2026)).toBe(false);

    // Feb 30 is always invalid
    expect(isValidCalendarDate(30, 2, 2024)).toBe(false);
  });

  it("test_r3_04_timezone_isolation_engine: pure calendar math prevents day-shift across timezones", () => {
    // Authoritative source: PROJECT.md F10: "Timezone Isolation Engine... preventing day-shift bugs in UTC-5/UTC+7"
    // Testing calendar parsing without local timezone bias
    const dateStr = "2026-11-08";
    const parts = parseDateParts(dateStr);

    expect(parts).not.toBeNull();
    expect(parts?.day).toBe(8);
    expect(parts?.month).toBe(11);
    expect(parts?.year).toBe(2026);

    // Ensure formatAdministrativeDate yields exact day 08 regardless of local timezone
    const adminFormatted = formatAdministrativeDate(dateStr, "Hà Nội");
    expect(adminFormatted).toContain("ngày 08");
    expect(adminFormatted).not.toContain("ngày 07");
    expect(adminFormatted).not.toContain("ngày 09");
  });

  it("test_r3_05_nd30_strict_month_padding_rules: months 1-2 padded, months 3-12 unpadded", () => {
    // Authoritative source: Nghị định 30/2020/NĐ-CP (Phụ lục I, Mục 4)
    // Days 1..9: always padded with 0
    // Month 1 (Tháng 01): padded
    const janDate: DateParts = { day: 5, month: 1, year: 2026 };
    expect(formatAdministrativeDate(janDate, "Hà Nội")).toBe("Hà Nội, ngày 05 tháng 01 năm 2026");

    // Month 2 (Tháng 02): padded
    const febDate: DateParts = { day: 15, month: 2, year: 2026 };
    expect(formatAdministrativeDate(febDate, "Hà Nội")).toBe("Hà Nội, ngày 15 tháng 02 năm 2026");

    // Month 3 (Tháng 3): UNPADDED
    const marDate: DateParts = { day: 9, month: 3, year: 2026 };
    expect(formatAdministrativeDate(marDate, "Hà Nội")).toBe("Hà Nội, ngày 09 tháng 3 năm 2026");

    // Month 9 (Tháng 9): UNPADDED
    const sepDate: DateParts = { day: 22, month: 9, year: 2026 };
    expect(formatAdministrativeDate(sepDate, "Hà Nội")).toBe("Hà Nội, ngày 22 tháng 9 năm 2026");

    // Month 12 (Tháng 12): 2 digits as-is
    const decDate: DateParts = { day: 31, month: 12, year: 2026 };
    expect(formatAdministrativeDate(decDate, "Hà Nội")).toBe("Hà Nội, ngày 31 tháng 12 năm 2026");
  });

  it("test_r3_06_dynamic_place_integration: accepts custom place and avoids hardcoded default", () => {
    // Authoritative source: PROJECT.md F11: "dynamic place" & M2 Date Utility contract
    const date: DateParts = { day: 8, month: 11, year: 2026 };

    expect(formatAdministrativeDate(date, "Quảng Ninh")).toBe("Quảng Ninh, ngày 08 tháng 11 năm 2026");
    expect(formatAdministrativeDate(date, "Thái Nguyên")).toBe("Thái Nguyên, ngày 08 tháng 11 năm 2026");
    expect(formatAdministrativeDate(date, "Lào Cai")).toBe("Lào Cai, ngày 08 tháng 11 năm 2026");
  });
});
