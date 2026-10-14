/**
 * 5-Category Administrative Proofreading Subsystem
 * Categories: spelling, grammar, capitalization, punctuation, administrative_style.
 */

import {
  ProofreadCategory,
  ProofreadIssue,
  ProofreadingRequest,
  ProofreadingResult,
  AiClientConfig,
} from './types';
import { ADMINISTRATIVE_AI_RULES_STRING, isInjectionAttempt } from './administrative-rules';
import { DirectAiClient, isMockConfig } from './direct-client';
import { handleMockProofreading } from './mock-provider';

export const VALID_PROOFREAD_CATEGORIES: ProofreadCategory[] = [
  'spelling',
  'grammar',
  'capitalization',
  'punctuation',
  'administrative_style',
];

const VALID_SET = new Set<string>(VALID_PROOFREAD_CATEGORIES);
const FACT_WORDS = new Set([
  'không', 'chẳng', 'chưa', 'đã', 'sẽ', 'đang', 'vừa', 'mới', 'từng', 'chỉ',
  'mọi', 'tất', 'cả', 'một', 'nhiều', 'ít', 'hơn', 'kém', 'trước', 'sau',
  'từ', 'đến', 'trong', 'ngoài', 'tại', 'vào', 'ngày', 'tháng', 'năm', 'quý',
  'giờ', 'phút', 'giây', 'số', 'mã', 'model', 'tiêu', 'chuẩn', 'đơn', 'vị',
  'tỉnh', 'thành', 'phố', 'quận', 'huyện', 'xã', 'phường', 'mỏ', 'kg', 'g',
  'mg', 'km', 'm', 'cm', 'mm', 'l', 'ml', 'vnd', 'đồng', 'tấn', 'triệu', 'tỷ',
].map((word) => normalizeForFactComparison(word)));

type JsonRecord = Record<string, unknown>;
type TextToken = { value: string; start: number; end: number };

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeToken(value: string): string {
  return value.normalize('NFC').toLocaleLowerCase('vi');
}

function removeDiacritics(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[đĐ]/g, (letter) => letter === 'Đ' ? 'D' : 'd')
    .toLocaleLowerCase('vi');
}

function normalizeForFactComparison(value: string): string {
  return removeDiacritics(value);
}

function getTokens(value: string): TextToken[] {
  const tokens: TextToken[] = [];
  for (const match of value.matchAll(/[\p{L}\p{N}]+/gu)) {
    if (match.index !== undefined) {
      tokens.push({ value: match[0], start: match.index, end: match.index + match[0].length });
    }
  }
  return tokens;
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

function resolveSourcePosition(record: JsonRecord, original: string, sourceText?: string): number | undefined {
  if (sourceText === undefined) return undefined;

  const position = record.position;
  const endIndex = record.endIndex;
  if (typeof position === 'number' && Number.isInteger(position) && position >= 0) {
    const computedEnd = position + original.length;
    const endMatches = endIndex === undefined
      || (typeof endIndex === 'number' && Number.isInteger(endIndex) && endIndex === computedEnd);
    if (endMatches && sourceText.slice(position, computedEnd) === original) return position;
  } else if (typeof endIndex === 'number' && Number.isInteger(endIndex)) {
    const inferredPosition = endIndex - original.length;
    if (inferredPosition >= 0 && sourceText.slice(inferredPosition, endIndex) === original) return inferredPosition;
  }

  const occurrences = findOccurrences(sourceText, original);
  return occurrences.length === 1 ? occurrences[0] : undefined;
}

function countValues(values: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
}

function sameCounts(left: string[], right: string[]): boolean {
  const leftCounts = countValues(left);
  const rightCounts = countValues(right);
  return leftCounts.size === rightCounts.size
    && [...leftCounts].every(([value, count]) => rightCounts.get(value) === count);
}

function isSubsequence(source: string[], proposed: string[]): boolean {
  let sourceIndex = 0;
  for (const value of proposed) {
    while (sourceIndex < source.length && source[sourceIndex] !== value) sourceIndex += 1;
    if (sourceIndex === source.length) return false;
    sourceIndex += 1;
  }
  return true;
}

function getNumberValues(value: string): string[] {
  return value.match(/[0-9]+(?:[.,/-][0-9]+)*/g) ?? [];
}

function getIdentifierValues(value: string): string[] {
  const candidates = value.match(/[\p{L}\p{N}]+(?:[./_-][\p{L}\p{N}]+)*/gu) ?? [];
  return candidates.filter((candidate) => /\d/u.test(candidate)
    || (/[./_-]/u.test(candidate) && candidate.split(/[./_-]/u).some(isAllCapsToken)));
}

function isAllCapsToken(token: string): boolean {
  return token.length > 1
    && /\p{L}/u.test(token)
    && token === token.toLocaleUpperCase('vi')
    && token !== token.toLocaleLowerCase('vi');
}

function isTitleCaseToken(token: string): boolean {
  const [first, ...rest] = Array.from(token);
  return Boolean(first && rest.length > 0
    && first === first.toLocaleUpperCase('vi')
    && first !== first.toLocaleLowerCase('vi')
    && rest.join('') === rest.join('').toLocaleLowerCase('vi'));
}

function hasProtectedFacts(source: string, proposed: string): boolean {
  const sourceTokens = getTokens(source).map(({ value }) => value);
  const proposedTokens = getTokens(proposed).map(({ value }) => value);

  if (!sameCounts(getNumberValues(source), getNumberValues(proposed))) return true;
  if (!sameCounts(getIdentifierValues(source), getIdentifierValues(proposed))) return true;

  const sourceFacts = sourceTokens.filter((token) => FACT_WORDS.has(removeDiacritics(token)));
  const proposedFacts = proposedTokens.filter((token) => FACT_WORDS.has(removeDiacritics(token)));
  if (!sameCounts(sourceFacts.map(normalizeToken), proposedFacts.map(normalizeToken))) return true;

  const sourceAcronyms = sourceTokens.filter(isAllCapsToken);
  const proposedAcronyms = proposedTokens.filter(isAllCapsToken);
  if (!sameCounts(sourceAcronyms, proposedAcronyms)) return true;

  const sourceNames = sourceTokens.filter(isTitleCaseToken).map(normalizeToken);
  const proposedWords = countValues(proposedTokens.map(normalizeToken));
  if (sourceNames.some((name) => {
    const count = proposedWords.get(name) ?? 0;
    if (count === 0) return true;
    proposedWords.set(name, count - 1);
    return false;
  })) return true;

  const sourceWords = countValues(sourceTokens.map(normalizeToken));
  for (const name of proposedTokens.filter(isTitleCaseToken).map(normalizeToken)) {
    const count = sourceWords.get(name) ?? 0;
    if (count === 0) return true;
    sourceWords.set(name, count - 1);
  }

  return false;
}

function isSafeSuggestion(issue: ProofreadIssue): boolean {
  const sourceTokens = getTokens(issue.original).map(({ value }) => value);
  const proposedTokens = getTokens(issue.replacement).map(({ value }) => value);
  const sourceWords = sourceTokens.map(normalizeToken);
  const proposedWords = proposedTokens.map(normalizeToken);

  if (issue.category === 'spelling') {
    const sourceFolded = sourceTokens.map(removeDiacritics);
    const proposedFolded = proposedTokens.map(removeDiacritics);
    return sourceFolded.length === proposedFolded.length
      && sourceFolded.every((word, index) => word === proposedFolded[index])
      && !hasProtectedFacts(issue.original, issue.replacement);
  }

  if (issue.category === 'capitalization' || issue.category === 'punctuation') {
    return sourceWords.length === proposedWords.length
      && sourceWords.every((word, index) => word === proposedWords[index])
      && !hasProtectedFacts(issue.original, issue.replacement);
  }

  return isSubsequence(sourceWords, proposedWords)
    && !hasProtectedFacts(issue.original, issue.replacement);
}

function buildVerifiedRevision(sourceText: string, proposedText: string, issues: ProofreadIssue[]): string {
  const edits: Array<{ start: number; end: number; replacement: string }> = [];
  let canApply = true;

  for (const issue of issues) {
    const { position, endIndex } = issue;
    if (position === undefined || endIndex !== position + issue.original.length
      || sourceText.slice(position, endIndex) !== issue.original || !isSafeSuggestion(issue)) {
      canApply = false;
      continue;
    }
    edits.push({ start: position, end: endIndex, replacement: issue.replacement });
  }

  if (!canApply) return sourceText;

  edits.sort((left, right) => left.start - right.start);
  for (let index = 1; index < edits.length; index += 1) {
    if (edits[index].start < edits[index - 1].end) return sourceText;
  }

  let verifiedText = sourceText;
  for (const edit of [...edits].reverse()) {
    verifiedText = `${verifiedText.slice(0, edit.start)}${edit.replacement}${verifiedText.slice(edit.end)}`;
  }

  return verifiedText === proposedText ? verifiedText : sourceText;
}

/**
 * Safely extracts JSON from model text (supporting code blocks)
 */
export function extractJson(text: string): string {
  if (!text) return '{}';
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start < 0 || end < start) {
    return '{}';
  }
  return candidate.slice(start, end + 1);
}

/**
 * Parses raw JSON string into ProofreadIssue array
 */
export function parseProofreadJson(rawJson: string, sourceText?: string): ProofreadIssue[] {
  try {
    const jsonStr = extractJson(rawJson);
    const parsed: unknown = JSON.parse(jsonStr);
    if (!isRecord(parsed)) return [];
    const rawIssues = Array.isArray(parsed.issues) ? parsed.issues : [];
    const issues: ProofreadIssue[] = [];
    const seen = new Set<string>();

    for (const item of rawIssues) {
      if (!isRecord(item) || typeof item.original !== 'string') continue;
      const original = item.original;
      const rawReplacement = typeof item.replacement === 'string' ? item.replacement : undefined;
      const rawSuggestion = typeof item.suggestion === 'string' ? item.suggestion : undefined;
      if (rawReplacement?.trim() && rawSuggestion?.trim()
        && rawReplacement.normalize('NFC') !== rawSuggestion.normalize('NFC')) continue;
      const replacement = rawReplacement?.trim() ? rawReplacement : rawSuggestion;
      if (!original.trim() || !replacement?.trim()
        || original.normalize('NFC') === replacement.normalize('NFC')) continue;

      const rawCat = typeof item.category === 'string' ? item.category.toLowerCase() : '';
      if (!VALID_SET.has(rawCat)) continue;
      const category = rawCat as ProofreadCategory;
      const explanation = typeof item.explanation === 'string' ? item.explanation : '';
      const severity = item.severity === 'warning' || item.severity === 'suggestion'
        ? item.severity
        : 'error';
      const position = resolveSourcePosition(item, original, sourceText);
      if (sourceText !== undefined && position === undefined && findOccurrences(sourceText, original).length === 0) continue;
      const endIndex = position === undefined ? undefined : position + original.length;
      const issue: ProofreadIssue = {
        category,
        original,
        replacement,
        suggestion: replacement,
        explanation,
        severity,
        position,
        endIndex,
      };

      const key = [
        position === undefined ? 'unlocated' : `${position}:${endIndex}`,
        original.normalize('NFC'),
        replacement.normalize('NFC'),
      ].join('\u0000');
      if (seen.has(key)) continue;
      seen.add(key);
      issues.push(issue);
    }

    return issues;
  } catch {
    return [];
  }
}

/**
 * Builds proofreading prompt for LLM
 */
export function buildProofreadingPrompt(text: string, context?: string): string {
  return [
    'Bạn là bộ soát lỗi tiếng Việt chuyên nghiệp cho văn bản hành chính theo Nghị định 30/2020/NĐ-CP.',
    ADMINISTRATIVE_AI_RULES_STRING,
    'Hãy kiểm tra văn bản và phân loại lỗi vào đúng 5 nhóm sau:',
    '1. spelling: Lỗi chính tả, sai dấu thanh, nhầm lẫn l/n, s/x, tr/ch, d/gi...',
    '2. grammar: Lỗi ngữ pháp tiếng Việt, câu thiếu chủ ngữ/vị ngữ...',
    '3. capitalization: Lỗi viết hoa chức vụ, địa danh, tên cơ quan theo Phụ lục II NĐ 30/2020/NĐ-CP.',
    '4. punctuation: Lỗi dấu câu, dấu chấm, phẩy, chấm phẩy giữa các căn cứ...',
    '5. administrative_style: Lỗi văn phong không trang trọng (xưng "chúng tôi", từ ngữ văn nói, sáo rỗng...).',
    'Không tự đổi số liệu, mã định danh, tên riêng, ngày tháng, đơn vị đo hoặc dữ kiện thực tế. Nếu không chắc, giữ nguyên và chỉ để người dùng xem gợi ý. Mỗi position phải là offset 0-based chính xác trong văn bản nguồn, endIndex là vị trí kết thúc độc quyền và source.slice(position, endIndex) phải đúng bằng original.',
    'revisedText chỉ được chứa những thay đổi có trong issues; nếu có đề xuất mơ hồ hoặc không thể xác minh, giữ nguyên toàn bộ văn bản nguồn.',
    'YÊU CẦU ĐẶC BIỆT: Trả về DUY NHẤT một chuỗi JSON hợp lệ không có giải thích thêm, định dạng như sau:',
    '{"revisedText": "toàn bộ văn bản đã được sửa chuẩn xác", "issues": [{"category": "spelling", "original": "từ lỗi", "replacement": "từ đúng", "explanation": "lý do sửa"}]}',
    'Văn bản cần kiểm tra:',
    text.trim(),
    ...(context?.trim() ? ['Ngữ cảnh do người dùng chọn cho yêu cầu này:', context.trim()] : []),
  ].join('\n\n');
}

export function validateProofreadingRequest(req: Partial<ProofreadingRequest>): void {
  if (req.text && isInjectionAttempt(req.text)) {
    throw new Error('Văn bản chứa chỉ dẫn không hợp lệ hoặc cố gắng ghi đè hệ thống');
  }
  if (req.context && isInjectionAttempt(req.context)) {
    throw new Error('Ngữ cảnh chứa chỉ dẫn không hợp lệ hoặc cố gắng ghi đè hệ thống');
  }
}

/**
 * Runs 5-category administrative proofreading on given text
 */
export async function proofreadAdministrativeText(
  request: ProofreadingRequest,
  fetchImpl?: typeof fetch
): Promise<ProofreadingResult> {
  validateProofreadingRequest(request);

  const text = (request.text || '').trim();
  if (!text) {
    return { revisedText: '', issues: [] };
  }

  const config: AiClientConfig = request.config || {
    provider: 'mock',
    apiKey: 'mock',
  };

  if (isMockConfig(config)) {
    return handleMockProofreading(text);
  }

  const client = new DirectAiClient(config, fetchImpl);
  const prompt = buildProofreadingPrompt(text, request.context);

  const rawOutput = await client.generateText(prompt, {
    systemPrompt: 'Bạn là chuyên gia thẩm định và soát lỗi văn bản hành chính Việt Nam. Trả lời duy nhất JSON.',
  });

  let parsed: unknown;
  try {
    parsed = JSON.parse(extractJson(rawOutput));
  } catch {
    return {
      revisedText: text,
      issues: [],
      tokensUsed: Math.max(20, Math.round(text.length / 4)),
    };
  }

  const candidateText = isRecord(parsed) && typeof parsed.revisedText === 'string'
    ? parsed.revisedText
    : text;
  const issues = parseProofreadJson(rawOutput, text);
  return {
    revisedText: buildVerifiedRevision(text, candidateText, issues),
    issues,
    tokensUsed: Math.max(20, Math.round(text.length / 4)),
  };
}
