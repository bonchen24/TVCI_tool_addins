import { searchVietnamese } from '@/utils/vietnamese-search';
import { buildSelectedAiContext } from './client-context';
import type { ResourceEntry, UserMemorySettings } from './types';

const MAX_KNOWLEDGE_ITEMS = 3;
const MAX_KNOWLEDGE_TOTAL_CHARS = 2400;

export interface BuildBoundedPersonalAiContextInput {
  settings?: UserMemorySettings | null;
  knowledgeItems?: ResourceEntry[];
  selectedContextItems?: ResourceEntry[];
  promptOrSource?: string;
  docType?: string;
}

function tokenizeQuery(text: string): string[] {
  const stopWords = new Set(['và', 'của', 'cho', 'theo', 'về', 'các', 'những', 'trong', 'đến', 'với', 'này', 'là', 'soạn', 'viết']);
  return [...new Set(
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/u)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2 && !stopWords.has(t))
  )].slice(0, 18);
}

function formatKnowledgeSnippet(item: ResourceEntry): string {
  const raw = typeof item.content === 'string' ? item.content : JSON.stringify(item.content || '');
  return `[Tri thức: ${item.title}]\n${raw.trim().slice(0, 800)}`;
}

/**
 * Builds an opt-in, size-bounded personal context block for AI requests.
 * - Never dumps the full library into prompts.
 * - Explicitly instructs the AI never to override direct user instructions, formatting rules, or template structure.
 * - Returns undefined when disabled or empty so AI works normally without memory.
 */
export function buildBoundedPersonalAiContext(input: BuildBoundedPersonalAiContextInput): string | undefined {
  const sections: string[] = [];
  const settings = input.settings;

  if (settings?.preferences?.useProfileInAi) {
    const profileLines: string[] = [];
    if (settings.profile.fullName.trim()) profileLines.push(`- Họ tên người soạn/ký mặc định: ${settings.profile.fullName.trim()}`);
    if (settings.profile.jobTitle.trim()) profileLines.push(`- Chức vụ/chức danh: ${settings.profile.jobTitle.trim()}`);
    if (settings.profile.department.trim()) profileLines.push(`- Đơn vị/Phòng: ${settings.profile.department.trim()}`);
    if (settings.profile.organization) profileLines.push(`- Khối cơ quan: ${settings.profile.organization}`);
    if (settings.profile.defaultLocation.trim()) profileLines.push(`- Địa danh mặc định: ${settings.profile.defaultLocation.trim()}`);
    if (settings.profile.defaultSymbolPrefix.trim()) profileLines.push(`- Ký hiệu văn bản thường dùng: ${settings.profile.defaultSymbolPrefix.trim()}`);
    if (settings.writingStyle.presentationNotes.trim()) {
      profileLines.push(`- Ghi chú phong cách trình bày: ${settings.writingStyle.presentationNotes.trim()}`);
    }
    if (profileLines.length > 0) {
      sections.push(`Hồ sơ cá nhân tham khảo (chỉ áp dụng khi người dùng chưa chỉ định khác):\n${profileLines.join('\n')}`);
    }
  }

  if (input.selectedContextItems && input.selectedContextItems.length > 0) {
    const selectedText = buildSelectedAiContext(
      input.selectedContextItems,
      input.selectedContextItems.map((i) => i.fileId)
    );
    if (selectedText.trim()) {
      sections.push(`Tài liệu tham chiếu được chọn cho yêu cầu này:\n${selectedText.slice(0, 3500)}`);
    }
  }

  if (settings?.preferences?.useKnowledgeInAi && input.knowledgeItems && input.knowledgeItems.length > 0) {
    const queryTokens = tokenizeQuery(`${input.promptOrSource || ''} ${input.docType || ''}`);
    const scored = input.knowledgeItems
      .map((item) => {
        const haystack = `${item.title} ${(item.tags || []).join(' ')} ${item.docType || ''} ${
          typeof item.content === 'string' ? item.content.slice(0, 400) : ''
        }`;
        let score = 0;
        for (const token of queryTokens) {
          if (searchVietnamese(token, item.title) || (item.tags || []).some((t) => searchVietnamese(token, t))) {
            score += 3;
          } else if (searchVietnamese(token, haystack)) {
            score += 1;
          }
        }
        return { item, score };
      })
      .filter(({ score }) => (queryTokens.length > 0 ? score > 0 : true))
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_KNOWLEDGE_ITEMS);

    let budget = MAX_KNOWLEDGE_TOTAL_CHARS;
    const knowledgeSnippets: string[] = [];
    for (const { item } of scored) {
      const snippet = formatKnowledgeSnippet(item);
      if (snippet.length > budget && knowledgeSnippets.length > 0) break;
      knowledgeSnippets.push(snippet.slice(0, budget));
      budget -= Math.min(budget, snippet.length);
      if (budget <= 120) break;
    }

    if (knowledgeSnippets.length > 0) {
      sections.push(`Tri thức cá nhân liên quan:\n${knowledgeSnippets.join('\n\n')}`);
    }
  }

  if (sections.length === 0) return undefined;

  return [
    'NGUYÊN TẮC NGỮ CẢNH BỔ TRỢ: Chỉ tham khảo các thông tin bên dưới khi liên quan trực tiếp; tuyệt đối không ghi đè yêu cầu trực tiếp của người dùng, quy định thể thức Nghị định 30/2020 hoặc cấu trúc biểu mẫu.',
    ...sections,
  ].join('\n\n');
}
