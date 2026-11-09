/**
 * Vietnamese Normalization & Intelligent Search Engine
 * Conforms to:
 * - ORIGINAL_REQUEST.md (Requirement R2)
 * - PROJECT.md (Features F6 & F7)
 * - M2 Explorer 1 Technical Specification
 */

/**
 * Strips all Vietnamese tone marks, combining accents, and converts 'đ'/'Đ' to 'd'.
 * Returns lowercase, trimmed canonical text.
 */
export function removeVietnameseTones(text: string): string {
  if (!text) return "";
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .trim();
}

/** Alias for backward compatibility with E2E test helpers */
export const removeVietnameseDiacritics = removeVietnameseTones;

/**
 * Extracts normalized word initials (acronym) from a string.
 * Example: "Quyết định" -> "qd"
 * Example: "Bộ Công Thương" -> "bct"
 */
export function extractInitials(text: string): string {
  if (!text) return "";
  const normalized = removeVietnameseTones(text);
  const words = normalized.split(/[\s/\\_.,:;+()\-]+/).filter((w) => /^[a-z0-9]/i.test(w));
  return words.map((w) => w.charAt(0)).join("");
}

/**
 * Sanitizes input text by stripping non-printable control characters.
 * Prevents XML/DOCX corruption per test_r2_b04.
 */
export function sanitizeSearchInput(input: string): string {
  if (!input) return "";
  return input.replace(/[\x00-\x1F\x7F]/g, "").trim();
}

/**
 * Intelligent Vietnamese search matcher:
 * 1. Substring match on normalized text (case-insensitive, diacritic-insensitive)
 * 2. Initials/acronym match (e.g. "qd" -> "Quyết định", "cv" -> "Công văn")
 * 3. Multi-token match: every query token matches somewhere in target or initials
 */
export function searchVietnamese(query: string, target: string): boolean {
  const cleanQuery = sanitizeSearchInput(query);
  if (!cleanQuery) return true;
  if (!target) return false;

  const normTarget = removeVietnameseTones(target);
  const normQuery = removeVietnameseTones(cleanQuery);

  // 1. Exact normalized substring match
  if (normTarget.includes(normQuery)) {
    return true;
  }

  // 2. Acronym / initials matching (e.g., "qd" -> "Quyết định", "cv" -> "Công văn")
  const targetInitials = extractInitials(target);
  const cleanQueryInitials = normQuery.replace(/[\s/\\_.,:;+()\-]+/g, "");
  if (cleanQueryInitials.length >= 2 && targetInitials.includes(cleanQueryInitials)) {
    return true;
  }

  // 3. Multi-token matching: all query words must match either target or target initials
  const queryTokens = normQuery.split(/[\s/\\_.,:;+()\-]+/).filter(Boolean);
  if (queryTokens.length === 0) return true;

  return queryTokens.every(
    (token) => normTarget.includes(token) || (token.length >= 2 && targetInitials.includes(token))
  );
}

/** Alias per DISPATCH.md contract */
export const matchesVietnameseSearch = searchVietnamese;

export interface IndexedOption<T> {
  raw: T;
  value: string;
  label: string;
  _normLabel: string;
  _initials: string;
}

/**
 * Memoized option pre-indexer for high-volume catalogs (5,000+ items < 50ms).
 */
export function indexOptions<T>(
  options: T[],
  getOptionValue: (opt: T) => string = (opt: T) => {
    if (typeof opt === "string") return opt;
    if (opt && typeof opt === "object" && "value" in opt) {
      return String((opt as { value: unknown }).value);
    }
    return String(opt);
  },
  getOptionLabel: (opt: T) => string = (opt: T) => {
    if (typeof opt === "string") return opt;
    if (opt && typeof opt === "object") {
      const record = opt as Record<string, unknown>;
      if ("label" in record && record.label != null) return String(record.label);
      if ("value" in record && record.value != null) return String(record.value);
    }
    return String(opt);
  }
): IndexedOption<T>[] {
  return options.map((opt) => {
    const value = getOptionValue(opt);
    const label = getOptionLabel(opt);
    return {
      raw: opt,
      value,
      label,
      _normLabel: removeVietnameseTones(label),
      _initials: extractInitials(label),
    };
  });
}
