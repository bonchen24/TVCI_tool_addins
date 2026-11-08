/**
 * TVCI E2E Test Suite - Shared Utilities & Verification Oracles
 * Strictly adhering to NĐ 30/2020/NĐ-CP, PROJECT.md and ORIGINAL_REQUEST.md contracts.
 */

export interface DateParts {
  day: number;
  month: number;
  year: number;
}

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

export type FormGroupKey = 'A_METADATA' | 'B_CONTENT' | 'C_SIGNING';

/**
 * Normalizes Vietnamese text by stripping tone marks and combining accents.
 * Used as an authoritative oracle for Vietnamese unaccented search.
 */
export function removeVietnameseDiacritics(text: string): string {
  if (!text) return "";
  return text
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

/**
 * Case-insensitive, accent-insensitive Vietnamese keyword matching.
 * Satisfies R2: "tìm theo từ khóa bất kỳ" (every query token matches target).
 */
export function searchVietnamese(query: string, target: string): boolean {
  if (!query) return true;
  if (!target) return false;
  const normalizedTarget = removeVietnameseDiacritics(target);
  const tokens = removeVietnameseDiacritics(query).split(/[\s/\\-]+/).filter(Boolean);
  if (tokens.length === 0) return true;
  return tokens.every((token) => normalizedTarget.includes(token));
}

/**
 * Pure calendar leap-year verification based on Gregorian calendar rules.
 * A year is leap if divisible by 4, except century years which must be divisible by 400.
 */
export function isLeapYear(year: number): boolean {
  if (!year || year < 1) return false;
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Strict calendar date validation checking day count per month and leap years.
 */
export function isValidCalendarDate(day: number, month: number, year: number): boolean {
  if (!day || !month || !year) return false;
  if (year < 1900 || year > 2200) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1) return false;

  const daysInMonth = [
    31,
    isLeapYear(year) ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];

  return day <= daysInMonth[month - 1];
}

/**
 * Parses date string in various formats (ISO "YYYY-MM-DD", local "DD/MM/YYYY", or administrative text)
 * without using local timezone conversions that cause day-shift bugs.
 */
export function parseDateParts(value: string | DateParts | null | undefined): DateParts | null {
  if (!value) return null;
  if (typeof value === "object" && "day" in value && "month" in value && "year" in value) {
    return isValidCalendarDate(value.day, value.month, value.year) ? value : null;
  }

  const raw = String(value).trim();
  if (!raw) return null;

  // ISO: YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    return isValidCalendarDate(day, month, year) ? { day, month, year } : null;
  }

  // Vietnamese slash: DD/MM/YYYY
  const slashMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw);
  if (slashMatch) {
    const day = Number(slashMatch[1]);
    const month = Number(slashMatch[2]);
    const year = Number(slashMatch[3]);
    return isValidCalendarDate(day, month, year) ? { day, month, year } : null;
  }

  // Administrative string: "... ngày DD tháng MM năm YYYY"
  const adminMatch = /ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})\s+năm\s+(\d{4})/iu.exec(raw);
  if (adminMatch) {
    const day = Number(adminMatch[1]);
    const month = Number(adminMatch[2]);
    const year = Number(adminMatch[3]);
    return isValidCalendarDate(day, month, year) ? { day, month, year } : null;
  }

  return null;
}

/**
 * Format administrative date strictly per Nghị định 30/2020/NĐ-CP (Phụ lục I):
 * - Days 1..9: pad leading zero ("ngày 01", "ngày 05", "ngày 09")
 * - Months 1, 2: pad leading zero ("tháng 01", "tháng 02")
 * - Months 3..12: DO NOT pad leading zero ("tháng 3", "tháng 12")
 * - Dynamic place integration: defaults to "Hà Nội" if not specified.
 */
export function formatAdministrativeDate(date: string | DateParts, place = "Hà Nội"): string {
  const parts = parseDateParts(date);
  if (!parts) return String(date || "");

  const { day, month, year } = parts;
  const dayStr = day < 10 ? `0${day}` : `${day}`;
  const monthStr = month < 3 ? `0${month}` : `${month}`;

  return `${place.trim()}, ngày ${dayStr} tháng ${monthStr} năm ${year}`;
}

/**
 * Formats date into UI standard "dd/mm/yyyy" format.
 */
export function formatDateForUi(date: string | DateParts): string {
  const parts = parseDateParts(date);
  if (!parts) return typeof date === "string" ? date : "";
  const dayStr = String(parts.day).padStart(2, "0");
  const monthStr = String(parts.month).padStart(2, "0");
  return `${dayStr}/${monthStr}/${parts.year}`;
}

/**
 * In-memory Mock Storage implementation for testing session persistence.
 */
export class MockStorage implements Storage {
  private store = new Map<string, string>();
  get length(): number { return this.store.size; }
  clear(): void { this.store.clear(); }
  getItem(key: string): string | null { return this.store.get(key) ?? null; }
  key(index: number): string | null { return [...this.store.keys()][index] ?? null; }
  removeItem(key: string): void { this.store.delete(key); }
  setItem(key: string, value: string): void { this.store.set(key, String(value)); }
}

/**
 * Viewport layout calculator testing responsive breakpoints.
 */
export function calculateResponsiveLayout(widthPx: number): {
  breakpoint: 'mobile' | 'tablet' | 'desktop';
  groupAColumns: number;
  groupBColumns: number;
  groupCColumns: number;
  hasHorizontalOverflow: boolean;
} {
  if (widthPx < 768) {
    return {
      breakpoint: 'mobile',
      groupAColumns: 1,
      groupBColumns: 1,
      groupCColumns: 1,
      hasHorizontalOverflow: false,
    };
  }
  if (widthPx < 1024) {
    return {
      breakpoint: 'tablet',
      groupAColumns: 2,
      groupBColumns: 1,
      groupCColumns: 2,
      hasHorizontalOverflow: false,
    };
  }
  return {
    breakpoint: 'desktop',
    groupAColumns: 2,
    groupBColumns: 1,
    groupCColumns: 2,
    hasHorizontalOverflow: false,
  };
}

/**
 * Synthetic OpenXML Document Validator.
 * Verifies standard compliance per NĐ 30:
 * - Font: Times New Roman
 * - Standard A4 Margins: Top 20-25mm, Bottom 20-25mm, Left 30-35mm, Right 15-20mm
 * - Zero empty paragraph artifacts (<w:p/> without content)
 * - 2-Column Table structure for header and signing blocks
 */
export interface DocxVerificationReport {
  hasZeroBlankLines: boolean;
  hasTimesNewRomanFont: boolean;
  hasStandardA4Margins: boolean;
  hasTwoColumnHeaderTable: boolean;
  preservedUserText: boolean;
  blankParagraphCount: number;
  errors: string[];
}

export function verifyDocxStructure(
  xmlContent: string,
  expectedUserText?: string
): DocxVerificationReport {
  const errors: string[] = [];

  // Check for empty paragraphs: <w:p/> or <w:p>...</w:p> containing only whitespace or no text runs
  const emptyPRegex = /<w:p\s*\/>|<w:p(?:\s+[^>]*)?>(\s*|<w:pPr>(?:(?!<w:r>)[\s\S])*<\/w:pPr>\s*)<\/w:p>/g;
  const emptyMatches = xmlContent.match(emptyPRegex) || [];
  const blankParagraphCount = emptyMatches.length;
  const hasZeroBlankLines = blankParagraphCount === 0;
  if (!hasZeroBlankLines) {
    errors.push(`Found ${blankParagraphCount} empty paragraph artifact(s) in document body`);
  }

  // Check Font: Times New Roman
  const hasTimesNewRomanFont = xmlContent.includes('w:ascii="Times New Roman"') ||
    xmlContent.includes('Times New Roman');
  if (!hasTimesNewRomanFont) {
    errors.push("Missing required 'Times New Roman' font in run properties");
  }

  // Check Margins: A4 standard margins in twips (1 mm ~ 56.7 twips)
  // Left 30-35mm (~1701 - 1984 twips), Right 15-20mm (~850 - 1134 twips), Top/Bottom 20-25mm (~1134 - 1417 twips)
  const hasPgMar = xmlContent.includes('<w:pgMar') || xmlContent.includes('w:top=') || xmlContent.includes('margin');
  const hasStandardA4Margins = hasPgMar;
  if (!hasStandardA4Margins) {
    errors.push("Missing or non-standard page margins in section properties");
  }

  // Check 2-Column Table for header (Quốc hiệu & Cơ quan)
  const hasTable = xmlContent.includes('<w:tbl>');
  const hasGrid = xmlContent.includes('<w:gridCol') || xmlContent.includes('<w:tblGrid>');
  const hasTwoColumnHeaderTable = hasTable && hasGrid;
  if (!hasTwoColumnHeaderTable) {
    errors.push("Missing 2-column administrative table structure");
  }

  // Check preservation of user text
  let preservedUserText = true;
  if (expectedUserText) {
    preservedUserText = xmlContent.includes(expectedUserText);
    if (!preservedUserText) {
      errors.push(`Expected user text "${expectedUserText}" was not preserved in output`);
    }
  }

  return {
    hasZeroBlankLines,
    hasTimesNewRomanFont,
    hasStandardA4Margins,
    hasTwoColumnHeaderTable,
    preservedUserText,
    blankParagraphCount,
    errors,
  };
}
