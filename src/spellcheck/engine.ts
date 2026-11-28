import {
  buildAllowedTermSpans,
  getIgnoredTextSpans,
  isDistinctiveUppercase,
  isInsideIgnoredSpan,
  normalizeDictionaryTerm,
} from "./ignore-rules";
import { isTvciTerm } from "./tvci-dictionary";
import type { DictionaryProvider, SpellcheckIssue, SpellcheckRuleId } from "./types";

const WORD_PATTERN = /[\p{L}\p{M}]+(?:['’\-][\p{L}\p{M}]+)*/gu;
const CONTEXTUAL_PHRASE_RULES = new Map([
  ["sử lý", { correction: "xử lý", message: "Cụm từ này thường dùng “xử lý”." }],
  ["xát nhận", { correction: "xác nhận", message: "Cụm từ này thường dùng “xác nhận”." }],
  ["chẩn đoán", { correction: "chẩn đoán", message: "" }],
  ["chỉn chu", { correction: "chỉn chu", message: "" }],
  ["sát nhập", { correction: "sáp nhập", message: "Cụm từ này thường dùng “sáp nhập”." }],
  ["xuất xắc", { correction: "xuất sắc", message: "Cụm từ này thường dùng “xuất sắc”." }],
  ["giành giụm", { correction: "dành dụm", message: "Cụm từ này thường dùng “dành dụm”." }],
]);

function createIssue(
  category: SpellcheckIssue["category"],
  ruleId: SpellcheckRuleId,
  message: string,
  text: string,
  from: number,
  to: number,
  suggestions: string[] = [],
): SpellcheckIssue {
  return {
    id: `${category}:${ruleId}:${from}:${to}:${text}`,
    category,
    ruleId,
    message,
    text,
    from,
    to,
    suggestions,
  };
}

function addPresentationIssues(
  text: string,
  issues: SpellcheckIssue[],
  ignoredSpans: Array<{ from: number; to: number }>,
): void {
  const doubleSpaces = /[ \t]{2,}/gu;
  let match: RegExpExecArray | null;
  while ((match = doubleSpaces.exec(text)) !== null) {
    if (!isInsideIgnoredSpan(match.index, match.index + match[0].length, ignoredSpans)) {
      issues.push(createIssue("presentation", "double-space", "Thừa khoảng trắng liên tiếp.", match[0], match.index, match.index + match[0].length, [" "]));
    }
  }

  const spaceBeforePunctuation = /[ \t]+([,.;:!?])/gu;
  while ((match = spaceBeforePunctuation.exec(text)) !== null) {
    const from = match.index;
    const to = match.index + match[0].length;
    if (match[1] === "." && text.slice(to - 1, to + 2) === "...") {
      continue;
    }
    if (!isInsideIgnoredSpan(from, to, ignoredSpans)) {
      issues.push(createIssue("presentation", "space-before-punctuation", "Có khoảng trắng trước dấu câu.", match[0], from, to, [match[1]]));
    }
  }

  const missingSpace = /(?<=[\p{L}\p{N}])([,;:!?])([\p{L}][\p{M}]*)/gu;
  while ((match = missingSpace.exec(text)) !== null) {
    const from = match.index;
    const to = match.index + match[0].length;
    if (!isInsideIgnoredSpan(from, to, ignoredSpans)) {
      issues.push(createIssue("presentation", "missing-space-after-punctuation", "Thiếu khoảng trắng sau dấu câu.", match[0], from, to, [`${match[1]} ${match[2]}`]));
    }
  }

  const repeatedWord = /\b([\p{L}\p{M}]+)[ \t]+\1(?![\p{L}\p{M}])/giu;
  while ((match = repeatedWord.exec(text)) !== null) {
    const from = match.index;
    const to = match.index + match[0].length;
    if (!isInsideIgnoredSpan(from, to, ignoredSpans)) {
      issues.push(createIssue("presentation", "repeated-word", `Lặp từ “${match[1]}”.`, match[0], from, to, [match[1]]));
    }
  }

  const sentenceStart = /([.!?][ \t]+)(\p{Ll})/gu;
  while ((match = sentenceStart.exec(text)) !== null) {
    if (match[1].startsWith(".") && match.index >= 2 && text.slice(match.index - 2, match.index + 1) === "...") {
      continue;
    }
    const from = match.index + match[1].length;
    const to = from + match[2].length;
    if (!isInsideIgnoredSpan(from, to, ignoredSpans)) {
      issues.push(createIssue("presentation", "sentence-capitalization", "Chữ cái đầu câu nên viết hoa.", match[2], from, to, [match[2].toLocaleUpperCase("vi")]));
    }
  }
}

function matchCasing(source: string, correction: string): string {
  if (source === source.toLocaleUpperCase("vi")) return correction.toLocaleUpperCase("vi");
  const first = [...source][0] ?? "";
  if (first && first === first.toLocaleUpperCase("vi") && first !== first.toLocaleLowerCase("vi")) {
    const corrFirst = [...correction][0] ?? "";
    return corrFirst.toLocaleUpperCase("vi") + correction.slice(corrFirst.length);
  }
  return correction;
}

export function checkText(
  text: string,
  dictionary: DictionaryProvider,
  userWords: Iterable<string> = [],
  ignoredIssueIds: ReadonlySet<string> = new Set(),
): SpellcheckIssue[] {
  const issues: SpellcheckIssue[] = [];
  const ignoredSpans = [...getIgnoredTextSpans(text), ...buildAllowedTermSpans(text, userWords)];

  addPresentationIssues(text, issues, ignoredSpans);

  const tokens = [...text.matchAll(new RegExp(WORD_PATTERN.source, WORD_PATTERN.flags))];
  const contextualSpans: Array<{ from: number; to: number }> = [];

  for (let i = 0; i < tokens.length - 1; i++) {
    const first = tokens[i];
    const second = tokens[i + 1];
    const firstFrom = first.index ?? 0;
    const secondFrom = second.index ?? 0;
    const between = text.slice(firstFrom + first[0].length, secondFrom);
    if (!/^[ \t]+$/u.test(between)) continue;
    const phraseKey = `${normalizeDictionaryTerm(first[0])} ${normalizeDictionaryTerm(second[0])}`;
    const rule = CONTEXTUAL_PHRASE_RULES.get(phraseKey);
    if (!rule || !rule.message) continue;
    const to = secondFrom + second[0].length;
    if (isInsideIgnoredSpan(firstFrom, to, ignoredSpans)) continue;
    const slice = text.slice(firstFrom, to);
    const issue = createIssue(
      "spelling",
      "contextual-phrase",
      rule.message,
      slice,
      firstFrom,
      to,
      [matchCasing(slice, rule.correction)],
    );
    contextualSpans.push({ from: firstFrom, to });
    if (!ignoredIssueIds.has(issue.id)) issues.push(issue);
  }

  for (const match of tokens) {
    const token = match[0];
    const from = match.index ?? 0;
    const to = from + token.length;
    const normalized = normalizeDictionaryTerm(token);
    if (
      isInsideIgnoredSpan(from, to, ignoredSpans) ||
      isDistinctiveUppercase(token) ||
      isTvciTerm(token) ||
      contextualSpans.some((span) => from < span.to && to > span.from) ||
      dictionary.has(normalized)
    ) {
      continue;
    }
    const suggestions = [...new Set(dictionary.suggest(normalized).map((s) => s.normalize("NFC")))]
      .filter((s) => normalizeDictionaryTerm(s) !== normalized)
      .slice(0, 5);
    const issue = createIssue(
      "spelling",
      "unknown-syllable",
      `Nghi ngờ sai chính tả: “${token}”.`,
      token,
      from,
      to,
      suggestions,
    );
    if (!ignoredIssueIds.has(issue.id)) issues.push(issue);
  }

  return issues
    .filter((issue) => !ignoredIssueIds.has(issue.id))
    .sort((a, b) => a.from - b.from || a.to - b.to);
}

export function checkParagraphSnapshots(
  paragraphs: Array<{ index: number; targetId?: string; text: string }>,
  dictionary: DictionaryProvider,
  userWords: Iterable<string> = [],
  ignoredIssueIds: ReadonlySet<string> = new Set(),
): SpellcheckIssue[] {
  const allIssues: SpellcheckIssue[] = [];
  for (const p of paragraphs) {
    if (!p.text.trim()) continue;
    const found = checkText(p.text, dictionary, userWords, ignoredIssueIds);
    for (const issue of found) {
      allIssues.push({
        ...issue,
        id: `p${p.index}:${issue.id}`,
        paragraphIndex: p.index,
        targetId: p.targetId,
      });
    }
  }
  return allIssues;
}
