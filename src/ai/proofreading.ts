export type ProofreadingCategory = "spelling" | "grammar" | "capitalization" | "punctuation" | "administrative_style";

export interface ProofreadingIssue {
  category: ProofreadingCategory;
  original: string;
  suggestion: string;
  explanation: string;
  position?: number;
  context?: string;
}

export interface ProofreadingResult {
  revisedText: string;
  issues: ProofreadingIssue[];
}

const CATEGORIES = new Set<ProofreadingCategory>([
  "spelling",
  "grammar",
  "capitalization",
  "punctuation",
  "administrative_style",
]);
const PROTECTED_FACT_WORDS = new Set([
  "không", "chưa", "đã", "sẽ", "đang", "vừa", "mới", "từng", "chỉ", "được", "bị", "phải",
  "mọi", "tất", "cả", "một", "nhiều", "ít", "trước", "sau", "từ", "đến", "trong", "ngoài",
  "tại", "vào", "ngày", "tháng", "năm", "giờ", "phút", "giây", "số", "mã", "model", "tiêu",
  "chuẩn", "đơn", "vị", "tỉnh", "thành", "phố", "quận", "huyện", "xã", "phường", "mỏ",
  "kg", "g", "mg", "km", "m", "cm", "mm", "l", "ml", "vnd", "đồng",
]);

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1] ?? text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("AI không trả về JSON proofreading hợp lệ.");
  return candidate.slice(start, end + 1);
}

export function buildProofreadingPrompt(text: string): string {
  if (!text.trim()) throw new Error("Chưa có nội dung để kiểm tra.");
  return [
    "Bạn là bộ kiểm tra tiếng Việt cho văn bản VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN / TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP.",
    "Kiểm tra từng lỗi và phân loại chính xác vào 5 nhóm: spelling (chính tả, dấu tiếng Việt), grammar (ngữ pháp), capitalization (viết hoa), punctuation (dấu câu), administrative_style (văn phong hành chính).",
    "Chỉ đề xuất sửa lỗi có căn cứ ngay trong văn bản. Giữ nguyên ý nghĩa; không tự ý thêm dữ kiện, nguyên nhân, kết luận, thời gian, chủ thể, địa điểm, số lượng hoặc nội dung mới. revisedText phải giữ nguyên văn bản nguồn ngoài đúng các thay đổi đã liệt kê trong issues; không tự viết lại hoặc thêm sửa đổi chưa được liệt kê.",
    "Không thay đổi tên riêng, tên người/cơ quan/địa danh, mã định danh, số hiệu hồ sơ, model, tiêu chuẩn, ký hiệu kỹ thuật, ngày tháng, số liệu hay đơn vị đo nếu văn bản không cung cấp đủ căn cứ rõ ràng. Nếu chưa chắc, giữ nguyên và không tạo đề xuất sửa cho phần đó.",
    "Với mỗi lỗi, ghi original là đoạn trích nguyên văn, suggestion là phần thay thế chính xác, explanation ngắn nêu lý do và category thuộc đúng 5 giá trị đã nêu. Không tạo lỗi rỗng, trùng lặp, hoặc lỗi mà original và suggestion giống nhau.",
    "Trả về DUY NHẤT JSON theo dạng {\"revisedText\":\"...\",\"issues\":[{\"category\":\"spelling\",\"original\":\"...\",\"suggestion\":\"...\",\"explanation\":\"...\",\"position\":0,\"context\":\"...\"}]}. position là số nguyên bắt đầu từ 0 trong văn bản nguồn; context là đoạn trích nguyên văn. Chỉ thêm position/context khi xác định chính xác, nếu không hãy bỏ hẳn trường đó, không dùng null.",
    `Văn bản cần kiểm tra:\n${text.trim()}`,
  ].join("\n\n");
}

function tokens(text: string): string[] {
  return text.match(/[\p{L}\p{N}]+/gu) ?? [];
}

function normalizedToken(token: string): string {
  return token.normalize("NFC").toLocaleLowerCase("vi");
}

function removeVietnameseDiacritics(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[đĐ]/g, (letter) => letter === "Đ" ? "D" : "d")
    .toLocaleLowerCase("vi");
}

function countTokens(values: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
}

function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) dp[i][j] = dp[i - 1][j - 1];
      else dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

function sameCounts(left: string[], right: string[]): boolean {
  const leftCounts = countTokens(left);
  const rightCounts = countTokens(right);
  return leftCounts.size === rightCounts.size && [...leftCounts].every(([token, count]) => rightCounts.get(token) === count);
}

function hasUnsupportedAddedFacts(category: ProofreadingCategory, original: string, suggestion: string): boolean {
  const originalNumbers = original.match(/[0-9]+(?:[.,/-][0-9]+)*/g) ?? [];
  const suggestedNumbers = suggestion.match(/[0-9]+(?:[.,/-][0-9]+)*/g) ?? [];
  if (!sameCounts(originalNumbers, suggestedNumbers)) return true;

  const originalTokens = tokens(original);
  const suggestedTokens = tokens(suggestion);
  const available = countTokens(originalTokens.map(normalizedToken));
  const protectedOriginalTokens = originalTokens.filter((token) =>
    /[0-9]/.test(token)
    || /^\p{Lu}{2,}$/u.test(token)
    || /^\p{Lu}\p{Ll}+$/u.test(token)
    || PROTECTED_FACT_WORDS.has(normalizedToken(token)),
  );
  const protectedAvailable = countTokens(protectedOriginalTokens.map(normalizedToken));

  for (const token of suggestedTokens) {
    const normalized = normalizedToken(token);
    const exactCount = available.get(normalized) ?? 0;
    if (exactCount > 0) {
      available.set(normalized, exactCount - 1);
    } else if (category === "spelling") {
      const accentFolded = removeVietnameseDiacritics(token).toLocaleLowerCase("vi");
      const matchingOriginal = originalTokens.find((candidate) => {
        if ((available.get(normalizedToken(candidate)) ?? 0) <= 0) return false;
        const candidateFolded = removeVietnameseDiacritics(candidate).toLocaleLowerCase("vi");
        return candidateFolded === accentFolded || editDistance(candidateFolded, accentFolded) <= 2;
      });
      if (!matchingOriginal || protectedAvailable.has(normalizedToken(matchingOriginal))) return true;
      const matchingKey = normalizedToken(matchingOriginal);
      available.set(matchingKey, (available.get(matchingKey) ?? 0) - 1);
    } else {
      return true;
    }

    const protectedCount = protectedAvailable.get(normalized);
    if (protectedCount !== undefined && protectedCount > 0) {
      protectedAvailable.set(normalized, protectedCount - 1);
    }
  }

  return protectedAvailable.size > 0 && [...protectedAvailable.values()].some((count) => count > 0);
}

function findOccurrences(text: string, search: string): number[] {
  const positions: number[] = [];
  if (!search) return positions;
  let from = 0;
  while (from <= text.length - search.length) {
    const found = text.indexOf(search, from);
    if (found < 0) break;
    positions.push(found);
    from = found + 1;
  }
  return positions;
}

function getPosition(issue: JsonRecord, original: string, sourceText?: string): number | undefined {
  const candidate = issue.position;
  if (typeof candidate !== "number" || !Number.isInteger(candidate) || candidate < 0) return undefined;
  if (sourceText !== undefined && sourceText.slice(candidate, candidate + original.length) !== original) return undefined;
  return candidate;
}

function isValidContext(context: unknown, original: string, sourceText: string | undefined, position: number | undefined): context is string {
  if (typeof context !== "string" || !context.trim() || !context.includes(original)) return false;
  if (sourceText === undefined) return true;
  const contextStart = sourceText.indexOf(context);
  if (contextStart < 0) return false;
  const originalOffset = context.indexOf(original);
  return position === undefined || contextStart + originalOffset === position;
}

function locateIssue(original: string, sourceText: string, position: number | undefined, context: string | undefined): number | undefined {
  if (position !== undefined && sourceText.slice(position, position + original.length) === original) return position;
  const occurrences = findOccurrences(sourceText, original);
  if (context) {
    const contextStart = sourceText.indexOf(context);
    const offset = context.indexOf(original);
    const candidate = contextStart < 0 || offset < 0 ? -1 : contextStart + offset;
    if (candidate >= 0 && occurrences.includes(candidate)) return candidate;
  }
  return occurrences.length === 1 ? occurrences[0] : undefined;
}

function validateRevisedText(revisedText: string, sourceText: string, issues: ProofreadingIssue[]): void {
  const replacements = issues.map((issue) => {
    const start = locateIssue(issue.original, sourceText, issue.position, issue.context);
    if (start === undefined) throw new Error("AI đề xuất sửa đoạn không xác định được duy nhất trong văn bản nguồn.");
    return { start, end: start + issue.original.length, suggestion: issue.suggestion };
  }).sort((left, right) => left.start - right.start);

  for (let index = 1; index < replacements.length; index += 1) {
    if (replacements[index].start < replacements[index - 1].end) {
      throw new Error("AI trả về các đề xuất sửa bị chồng lấn.");
    }
  }

  let expected = sourceText;
  for (const replacement of replacements.reverse()) {
    expected = `${expected.slice(0, replacement.start)}${replacement.suggestion}${expected.slice(replacement.end)}`;
  }
  if (revisedText !== expected) {
    throw new Error("Bản hiệu chỉnh có thay đổi ngoài các lỗi đã nêu hoặc thêm dữ kiện không có căn cứ.");
  }
}

export function parseProofreadingResult(text: string, sourceText?: string): ProofreadingResult {
  if (typeof text !== "string") throw new Error("AI không trả về văn bản proofreading hợp lệ.");
  const parsed: unknown = JSON.parse(extractJson(text));
  if (!isRecord(parsed)) throw new Error("AI không trả về đối tượng JSON proofreading hợp lệ.");

  if (typeof parsed.revisedText !== "string" || !parsed.revisedText.trim()) {
    throw new Error("AI không trả về revisedText hợp lệ.");
  }
  if (sourceText !== undefined && (typeof sourceText !== "string" || !sourceText.trim())) {
    throw new Error("Văn bản nguồn proofreading không hợp lệ.");
  }

  const revisedText = parsed.revisedText.trim();
  const source = sourceText?.trim();
  const seen = new Set<string>();
  const issues: ProofreadingIssue[] = [];
  let unsafeCorrection = false;

  if (Array.isArray(parsed.issues)) {
    for (const item of parsed.issues) {
      if (!isRecord(item)) continue;
      if (typeof item.category !== "string" || !CATEGORIES.has(item.category as ProofreadingCategory)) continue;
      if (typeof item.original !== "string" || typeof item.suggestion !== "string" || typeof item.explanation !== "string") continue;

      const category = item.category as ProofreadingCategory;
      const original = item.original;
      const suggestion = item.suggestion;
      const explanation = item.explanation.trim();
      if (!original.trim() || !suggestion.trim() || !explanation || original === suggestion) continue;
      if (hasUnsupportedAddedFacts(category, original, suggestion)) {
        unsafeCorrection = true;
        continue;
      }

      const key = [category, original.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("vi"), suggestion.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("vi")].join("\u0000");
      if (seen.has(key)) continue;
      seen.add(key);

      const position = getPosition(item, original, source);
      const context = isValidContext(item.context, original, source, position) ? item.context.trim() : undefined;
      issues.push({ category, original, suggestion, explanation, position, context });
    }
  }

  if (unsafeCorrection) throw new Error("AI đề xuất thay đổi số liệu, tên riêng hoặc thêm nội dung chưa có căn cứ.");
  if (source !== undefined) validateRevisedText(revisedText, source, issues);
  return { revisedText, issues };
}
