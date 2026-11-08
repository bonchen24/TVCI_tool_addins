/**
 * Vietnamese Calendar Math & Administrative Date Formatting Engine
 * Strictly conforms to:
 * - Nghị định 30/2020/NĐ-CP (Phụ lục I, Mục 4: Thể thức trình bày địa danh và ngày, tháng, năm ban hành)
 * - PROJECT.md (Features F8, F9, F10, F11)
 * - ORIGINAL_REQUEST.md (Requirement R3)
 */

export interface DateParts {
  day: number;   // 1 .. 31
  month: number; // 1 .. 12
  year: number;  // 1900 .. 2200
}

export interface CalendarGridCell {
  day: number;
  month: number;
  year: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  dateString: string; // "dd/mm/yyyy"
}

/**
 * Pure Gregorian leap year verification.
 * A year is a leap year if divisible by 4, except century years which must be divisible by 400.
 */
export function isLeapYear(year: number): boolean {
  if (!year || year < 1) return false;
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Returns number of days in a given month (1-indexed: 1 = January, 12 = December).
 */
export function getDaysInMonth(month: number, year: number): number {
  if (month < 1 || month > 12) return 0;
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  // April, June, September, November have 30 days
  if (month === 4 || month === 6 || month === 9 || month === 11) {
    return 30;
  }
  return 31;
}

/**
 * Pure calendar date validation without timezone conversions.
 * Strict limits:
 * - Year: 1900 .. 2200
 * - Month: 1 .. 12
 * - Day: 1 .. getDaysInMonth(month, year)
 */
export function isValidCalendarDate(day: number, month: number, year: number): boolean {
  if (typeof day !== "number" || typeof month !== "number" || typeof year !== "number") {
    return false;
  }
  if (isNaN(day) || isNaN(month) || isNaN(year)) return false;
  if (year < 1900 || year > 2200) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1) return false;

  const maxDays = getDaysInMonth(month, year);
  return day <= maxDays;
}

/**
 * Polymorphic date validator:
 * isValidDate(day, month, year) OR isValidDate("dd/mm/yyyy")
 */
export function isValidDate(
  dayOrString: number | string,
  month?: number,
  year?: number
): boolean {
  if (typeof dayOrString === "string") {
    const parts = parseDateParts(dayOrString);
    return parts !== null;
  }
  if (typeof dayOrString === "number" && typeof month === "number" && typeof year === "number") {
    return isValidCalendarDate(dayOrString, month, year);
  }
  return false;
}

/**
 * Parses date inputs into { day, month, year } without timezone shift.
 * Supports:
 * - Vietnamese slash: "DD/MM/YYYY" or "D/M/YYYY"
 * - ISO: "YYYY-MM-DD" or "YYYY-M-D"
 * - Raw 8 digits: "DDMMYYYY" (e.g. "08112026")
 * - Administrative text: "... ngày DD tháng MM năm YYYY"
 * - DateParts object
 * - Date instance (reads local getDate/getMonth/getFullYear)
 */
export function parseDateParts(value: string | DateParts | Date | null | undefined): DateParts | null {
  if (!value) return null;

  if (typeof value === "object") {
    if ("day" in value && "month" in value && "year" in value) {
      return isValidCalendarDate(value.day, value.month, value.year)
        ? { day: Number(value.day), month: Number(value.month), year: Number(value.year) }
        : null;
    }
    if (value instanceof Date) {
      if (isNaN(value.getTime())) return null;
      const day = value.getDate();
      const month = value.getMonth() + 1;
      const year = value.getFullYear();
      return isValidCalendarDate(day, month, year) ? { day, month, year } : null;
    }
  }

  const raw = String(value).trim();
  if (!raw) return null;

  // 1. Vietnamese slash: DD/MM/YYYY or D/M/YYYY
  const slashMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw);
  if (slashMatch) {
    const day = Number(slashMatch[1]);
    const month = Number(slashMatch[2]);
    const year = Number(slashMatch[3]);
    return isValidCalendarDate(day, month, year) ? { day, month, year } : null;
  }

  // 2. ISO format: YYYY-MM-DD or YYYY-M-D
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    return isValidCalendarDate(day, month, year) ? { day, month, year } : null;
  }

  // 3. Raw 8 digits: DDMMYYYY
  const digitsMatch = /^(\d{2})(\d{2})(\d{4})$/.exec(raw);
  if (digitsMatch) {
    const day = Number(digitsMatch[1]);
    const month = Number(digitsMatch[2]);
    const year = Number(digitsMatch[3]);
    return isValidCalendarDate(day, month, year) ? { day, month, year } : null;
  }

  // 4. Administrative text: "... ngày DD tháng MM năm YYYY"
  const adminMatch = /ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})\s+năm\s+(\d{4})/iu.exec(raw);
  if (adminMatch) {
    const day = Number(adminMatch[1]);
    const month = Number(adminMatch[2]);
    const year = Number(adminMatch[3]);
    return isValidCalendarDate(day, month, year) ? { day, month, year } : null;
  }

  return null;
}

/** Alias per DISPATCH.md contract */
export const parseDateString = parseDateParts;

/**
 * Standard UI Date string: strictly "dd/mm/yyyy" (e.g. "08/11/2026").
 * Returns raw string if not parseable.
 */
export function formatDateForUi(value: string | DateParts | Date | null | undefined): string {
  const parts = parseDateParts(value);
  if (!parts) return typeof value === "string" ? value : "";
  const dayStr = String(parts.day).padStart(2, "0");
  const monthStr = String(parts.month).padStart(2, "0");
  return `${dayStr}/${monthStr}/${parts.year}`;
}

/**
 * Normalizes input value for direct typing.
 * Auto-slashes raw numeric strings:
 * - "08" -> "08"
 * - "0811" -> "08/11"
 * - "08112026" -> "08/11/2026"
 * Preserves existing slashes and valid dates.
 * Strips non-digit characters.
 */
export function normalizeDateInputValue(value: string): string {
  const raw = value.trim();
  if (!raw) return "";

  // If already matches full valid date (with slashes or hyphens), format cleanly
  const existingParts = parseDateParts(raw);
  if (existingParts && (raw.includes("/") || raw.includes("-"))) {
    return formatDateForUi(existingParts);
  }

  // Keep only digits
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (!digits) return "";
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/** Alias per DISPATCH.md contract */
export const formatDateInput = normalizeDateInputValue;

/**
 * Formats date into standard ISO "YYYY-MM-DD" for form state storage or API payloads.
 */
export function formatToIso(value: string | DateParts | Date | null | undefined): string {
  const parts = parseDateParts(value);
  if (!parts) return "";
  const dayStr = String(parts.day).padStart(2, "0");
  const monthStr = String(parts.month).padStart(2, "0");
  return `${parts.year}-${monthStr}-${dayStr}`;
}

/**
 * Format administrative date strictly per Nghị định 30/2020/NĐ-CP (Phụ lục I, Mục 4):
 * Output: "[Địa danh], ngày dd tháng mm/m năm yyyy"
 *
 * Padding Rules:
 * - Days 1..9: ALWAYS pad leading 0 ("ngày 01", "ngày 05", "ngày 09")
 * - Days 10..31: 2 digits as-is ("ngày 10", "ngày 28", "ngày 31")
 * - Months 1, 2: ALWAYS pad leading 0 ("tháng 01", "tháng 02")
 * - Months 3..12: DO NOT pad leading 0 ("tháng 3", "tháng 9", "tháng 12")
 * - Dynamic Place: uses SSOT `place` parameter; defaults to "Hà Nội" only if empty.
 *
 * Supports polymorphic signatures:
 *   formatAdministrativeDate(date, place?)
 *   formatAdministrativeDate(place, date)
 */
export function formatAdministrativeDate(
  valueOrPlace: string | DateParts | Date,
  placeOrDate?: string | DateParts | Date
): string {
  let targetDate: string | DateParts | Date = valueOrPlace;
  let targetPlace: string | undefined = typeof placeOrDate === "string" ? placeOrDate : undefined;

  // Polymorphic check: reverse order (place, date) if first arg is not a parseable date
  if (typeof valueOrPlace === "string" && !parseDateParts(valueOrPlace) && placeOrDate) {
    targetPlace = valueOrPlace;
    targetDate = placeOrDate;
  }

  let raw = "";
  if (typeof targetDate === "string") {
    raw = targetDate.trim();
  }

  const parts = parseDateParts(targetDate);
  if (!parts) {
    return raw || String(targetDate ?? "");
  }

  let resolvedPlace = targetPlace?.trim();
  if (!resolvedPlace) {
    if (raw) {
      const existingPlaceMatch = /^([^,]+),\s*ngày\b/iu.exec(raw);
      resolvedPlace = existingPlaceMatch ? existingPlaceMatch[1].trim() : "Hà Nội";
    } else {
      resolvedPlace = "Hà Nội";
    }
  }

  const { day, month, year } = parts;
  const dayStr = day < 10 ? `0${day}` : `${day}`;
  const monthStr = month < 3 ? `0${month}` : `${month}`;

  return `${resolvedPlace}, ngày ${dayStr} tháng ${monthStr} năm ${year}`;
}

/**
 * Pure integer Day-of-Week formula (Tomohiko Sakamoto algorithm).
 * Returns:
 * 0 = Monday, 1 = Tuesday, 2 = Wednesday, 3 = Thursday, 4 = Friday, 5 = Saturday, 6 = Sunday.
 * (Adjusted for standard Vietnamese working week starting on Monday).
 */
export function getDayOfWeekMondayFirst(day: number, month: number, year: number): number {
  const t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
  let y = year;
  if (month < 3) y -= 1;
  const sundayZero = (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + t[month - 1] + day) % 7;
  return (sundayZero + 6) % 7;
}

/**
 * Returns today's date in local calendar numbers.
 */
export function getTodayParts(): DateParts {
  const now = new Date();
  return {
    day: now.getDate(),
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  };
}

/**
 * Generates 42 calendar grid cells (6 rows x 7 cols) for a given month and year.
 * Starts on Monday (T2) and ends on Sunday (CN).
 */
export function getCalendarMonthGrid(
  year: number,
  month: number,
  selectedParts?: DateParts | null
): CalendarGridCell[] {
  const cells: CalendarGridCell[] = [];
  const today = getTodayParts();

  const daysInCurrentMonth = getDaysInMonth(month, year);

  // Previous month info
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;
  const daysInPrevMonth = getDaysInMonth(prevMonth, prevYear);

  // Next month info
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;

  // Day of week of the 1st day of current month (0 = Monday, ..., 6 = Sunday)
  const firstDayOfWeek = getDayOfWeekMondayFirst(1, month, year);

  // 1. Leading days from previous month
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i;
    const isToday = today.day === d && today.month === prevMonth && today.year === prevYear;
    const isSelected = selectedParts
      ? selectedParts.day === d && selectedParts.month === prevMonth && selectedParts.year === prevYear
      : false;

    cells.push({
      day: d,
      month: prevMonth,
      year: prevYear,
      isCurrentMonth: false,
      isToday,
      isSelected,
      dateString: `${String(d).padStart(2, "0")}/${String(prevMonth).padStart(2, "0")}/${prevYear}`,
    });
  }

  // 2. Days of current month
  for (let d = 1; d <= daysInCurrentMonth; d++) {
    const isToday = today.day === d && today.month === month && today.year === year;
    const isSelected = selectedParts
      ? selectedParts.day === d && selectedParts.month === month && selectedParts.year === year
      : false;

    cells.push({
      day: d,
      month,
      year,
      isCurrentMonth: true,
      isToday,
      isSelected,
      dateString: `${String(d).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`,
    });
  }

  // 3. Trailing days from next month to fill complete 6 rows (42 cells)
  const remainingCells = 42 - cells.length;
  for (let d = 1; d <= remainingCells; d++) {
    const isToday = today.day === d && today.month === nextMonth && today.year === nextYear;
    const isSelected = selectedParts
      ? selectedParts.day === d && selectedParts.month === nextMonth && selectedParts.year === nextYear
      : false;

    cells.push({
      day: d,
      month: nextMonth,
      year: nextYear,
      isCurrentMonth: false,
      isToday,
      isSelected,
      dateString: `${String(d).padStart(2, "0")}/${String(nextMonth).padStart(2, "0")}/${nextYear}`,
    });
  }

  return cells;
}
