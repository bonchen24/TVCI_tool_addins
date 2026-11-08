import {
  isLeapYear,
  getDaysInMonth,
  isValidCalendarDate,
  isValidDate,
  parseDateParts,
  parseDateString,
  formatDateForUi,
  normalizeDateInputValue,
  formatDateInput,
  formatToIso,
  formatAdministrativeDate,
  getDayOfWeekMondayFirst,
  getTodayParts,
  getCalendarMonthGrid,
  DateParts,
} from "../../src/utils/vietnamese-calendar";

describe("vietnamese-calendar unit tests", () => {
  describe("isLeapYear", () => {
    it("identifies regular leap years correctly", () => {
      expect(isLeapYear(2024)).toBe(true);
      expect(isLeapYear(2028)).toBe(true);
      expect(isLeapYear(2020)).toBe(true);
      expect(isLeapYear(2023)).toBe(false);
      expect(isLeapYear(2025)).toBe(false);
      expect(isLeapYear(2026)).toBe(false);
    });

    it("evaluates Gregorian century leap rules", () => {
      expect(isLeapYear(1900)).toBe(false);
      expect(isLeapYear(2100)).toBe(false);
      expect(isLeapYear(2000)).toBe(true);
      expect(isLeapYear(2400)).toBe(true);
    });

    it("returns false for invalid or negative years", () => {
      expect(isLeapYear(0)).toBe(false);
      expect(isLeapYear(-2024)).toBe(false);
    });
  });

  describe("getDaysInMonth", () => {
    it("returns correct days for all months in common and leap years", () => {
      // February
      expect(getDaysInMonth(2, 2024)).toBe(29);
      expect(getDaysInMonth(2, 2025)).toBe(28);
      expect(getDaysInMonth(2, 1900)).toBe(28);
      expect(getDaysInMonth(2, 2000)).toBe(29);

      // 30-day months: 4, 6, 9, 11
      expect(getDaysInMonth(4, 2026)).toBe(30);
      expect(getDaysInMonth(6, 2026)).toBe(30);
      expect(getDaysInMonth(9, 2026)).toBe(30);
      expect(getDaysInMonth(11, 2026)).toBe(30);

      // 31-day months: 1, 3, 5, 7, 8, 10, 12
      expect(getDaysInMonth(1, 2026)).toBe(31);
      expect(getDaysInMonth(3, 2026)).toBe(31);
      expect(getDaysInMonth(5, 2026)).toBe(31);
      expect(getDaysInMonth(7, 2026)).toBe(31);
      expect(getDaysInMonth(8, 2026)).toBe(31);
      expect(getDaysInMonth(10, 2026)).toBe(31);
      expect(getDaysInMonth(12, 2026)).toBe(31);

      // Invalid months
      expect(getDaysInMonth(0, 2026)).toBe(0);
      expect(getDaysInMonth(13, 2026)).toBe(0);
    });
  });

  describe("isValidCalendarDate & isValidDate", () => {
    it("validates legitimate dates correctly", () => {
      expect(isValidCalendarDate(8, 11, 2026)).toBe(true);
      expect(isValidCalendarDate(29, 2, 2024)).toBe(true);
      expect(isValidCalendarDate(31, 12, 2026)).toBe(true);
      expect(isValidCalendarDate(30, 4, 2026)).toBe(true);
    });

    it("rejects impossible days for month", () => {
      expect(isValidCalendarDate(29, 2, 2025)).toBe(false);
      expect(isValidCalendarDate(31, 4, 2026)).toBe(false);
      expect(isValidCalendarDate(31, 6, 2026)).toBe(false);
      expect(isValidCalendarDate(31, 9, 2026)).toBe(false);
      expect(isValidCalendarDate(31, 11, 2026)).toBe(false);
      expect(isValidCalendarDate(32, 1, 2026)).toBe(false);
      expect(isValidCalendarDate(0, 1, 2026)).toBe(false);
      expect(isValidCalendarDate(-5, 5, 2026)).toBe(false);
    });

    it("supports polymorphic signature isValidDate(string) and isValidDate(d,m,y)", () => {
      expect(isValidDate(8, 11, 2026)).toBe(true);
      expect(isValidDate("08/11/2026")).toBe(true);
      expect(isValidDate("2026-11-08")).toBe(true);
      expect(isValidDate("29/02/2024")).toBe(true);
      expect(isValidDate("29/02/2025")).toBe(false);
      expect(isValidDate("invalid-date")).toBe(false);
    });
  });

  describe("parseDateParts & parseDateString", () => {
    it("parses Vietnamese slash format (dd/mm/yyyy)", () => {
      expect(parseDateParts("08/11/2026")).toEqual({ day: 8, month: 11, year: 2026 });
      expect(parseDateParts("5/4/2026")).toEqual({ day: 5, month: 4, year: 2026 });
    });

    it("parses ISO format (yyyy-mm-dd)", () => {
      expect(parseDateParts("2026-11-08")).toEqual({ day: 8, month: 11, year: 2026 });
      expect(parseDateParts("2026-4-5")).toEqual({ day: 5, month: 4, year: 2026 });
    });

    it("parses raw 8 digits (ddmmyyyy)", () => {
      expect(parseDateParts("08112026")).toEqual({ day: 8, month: 11, year: 2026 });
      expect(parseDateString("29022024")).toEqual({ day: 29, month: 2, year: 2024 });
      expect(parseDateParts("29022025")).toBeNull();
    });

    it("parses administrative text strings", () => {
      const text = "Quảng Ninh, ngày 08 tháng 11 năm 2026";
      expect(parseDateParts(text)).toEqual({ day: 8, month: 11, year: 2026 });
    });

    it("parses DateParts objects and Date instances", () => {
      const obj: DateParts = { day: 15, month: 8, year: 2026 };
      expect(parseDateParts(obj)).toEqual(obj);

      const dateInstance = new Date(2026, 10, 8); // November 8, 2026
      expect(parseDateParts(dateInstance)).toEqual({ day: 8, month: 11, year: 2026 });
    });

    it("returns null for malformed or impossible dates", () => {
      expect(parseDateParts("32/01/2026")).toBeNull();
      expect(parseDateParts("29/02/2025")).toBeNull();
      expect(parseDateParts("hello")).toBeNull();
      expect(parseDateParts("")).toBeNull();
      expect(parseDateParts(null)).toBeNull();
    });
  });

  describe("formatDateForUi & formatToIso", () => {
    it("formats to strictly dd/mm/yyyy for UI", () => {
      expect(formatDateForUi("2026-11-08")).toBe("08/11/2026");
      expect(formatDateForUi({ day: 5, month: 4, year: 2026 })).toBe("05/04/2026");
    });

    it("formats to standard ISO yyyy-mm-dd", () => {
      expect(formatToIso("08/11/2026")).toBe("2026-11-08");
      expect(formatToIso({ day: 5, month: 4, year: 2026 })).toBe("2026-04-05");
      expect(formatToIso("invalid")).toBe("");
    });
  });

  describe("normalizeDateInputValue & formatDateInput", () => {
    it("auto-slashes raw numeric strings", () => {
      expect(normalizeDateInputValue("08")).toBe("08");
      expect(normalizeDateInputValue("0811")).toBe("08/11");
      expect(normalizeDateInputValue("08112026")).toBe("08/11/2026");
      expect(formatDateInput("08/11/2026")).toBe("08/11/2026");
    });

    it("preserves empty input and cleans non-digit characters", () => {
      expect(normalizeDateInputValue("")).toBe("");
      expect(normalizeDateInputValue("  ")).toBe("");
      expect(normalizeDateInputValue("abc")).toBe("");
    });
  });

  describe("formatAdministrativeDate (NĐ 30/2020/NĐ-CP)", () => {
    it("strictly pads days 01-09 with leading zero", () => {
      expect(formatAdministrativeDate({ day: 1, month: 5, year: 2026 }, "Hà Nội")).toContain("ngày 01");
      expect(formatAdministrativeDate({ day: 9, month: 5, year: 2026 }, "Hà Nội")).toContain("ngày 09");
      expect(formatAdministrativeDate({ day: 10, month: 5, year: 2026 }, "Hà Nội")).toContain("ngày 10");
    });

    it("strictly pads month 01 and 02 with leading zero", () => {
      expect(formatAdministrativeDate({ day: 15, month: 1, year: 2026 }, "Hà Nội")).toContain("tháng 01");
      expect(formatAdministrativeDate({ day: 15, month: 2, year: 2026 }, "Hà Nội")).toContain("tháng 02");
    });

    it("strictly leaves months 3-12 unpadded", () => {
      expect(formatAdministrativeDate({ day: 15, month: 3, year: 2026 }, "Hà Nội")).toContain("tháng 3");
      expect(formatAdministrativeDate({ day: 15, month: 3, year: 2026 }, "Hà Nội")).not.toContain("tháng 03");
      expect(formatAdministrativeDate({ day: 15, month: 9, year: 2026 }, "Hà Nội")).toContain("tháng 9");
      expect(formatAdministrativeDate({ day: 15, month: 12, year: 2026 }, "Hà Nội")).toContain("tháng 12");
    });

    it("integrates dynamic place and supports polymorphic signatures", () => {
      expect(formatAdministrativeDate("08/11/2026", "Quảng Ninh")).toBe("Quảng Ninh, ngày 08 tháng 11 năm 2026");
      expect(formatAdministrativeDate("Cẩm Phả", "08/11/2026")).toBe("Cẩm Phả, ngày 08 tháng 11 năm 2026");
      expect(formatAdministrativeDate("08/11/2026")).toBe("Hà Nội, ngày 08 tháng 11 năm 2026");
    });
  });

  describe("getDayOfWeekMondayFirst & getCalendarMonthGrid", () => {
    it("calculates Monday-first day of week correctly (0 = Monday, ..., 6 = Sunday)", () => {
      // 2026-11-01 is Sunday -> index 6
      expect(getDayOfWeekMondayFirst(1, 11, 2026)).toBe(6);
      // 2026-11-02 is Monday -> index 0
      expect(getDayOfWeekMondayFirst(2, 11, 2026)).toBe(0);
      // 2026-11-07 is Saturday -> index 5
      expect(getDayOfWeekMondayFirst(7, 11, 2026)).toBe(5);
    });

    it("generates complete 42 calendar grid cells for monthly view", () => {
      const grid = getCalendarMonthGrid(2026, 11, { day: 8, month: 11, year: 2026 });
      expect(grid).toHaveLength(42);

      // Current month days
      const currentMonthDays = grid.filter((c) => c.isCurrentMonth);
      expect(currentMonthDays).toHaveLength(30); // November has 30 days

      // Selected date
      const selected = grid.find((c) => c.isSelected);
      expect(selected).toBeDefined();
      expect(selected?.day).toBe(8);
      expect(selected?.month).toBe(11);
      expect(selected?.year).toBe(2026);
    });

    it("returns today parts matching local calendar numbers", () => {
      const today = getTodayParts();
      expect(today.year).toBeGreaterThanOrEqual(2024);
      expect(today.month).toBeGreaterThanOrEqual(1);
      expect(today.month).toBeLessThanOrEqual(12);
      expect(today.day).toBeGreaterThanOrEqual(1);
      expect(today.day).toBeLessThanOrEqual(31);
    });
  });
});
