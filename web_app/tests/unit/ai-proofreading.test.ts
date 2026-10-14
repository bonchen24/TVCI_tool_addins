import { describe, it, expect, vi } from 'vitest';
import {
  VALID_PROOFREAD_CATEGORIES,
  parseProofreadJson,
  extractJson,
  buildProofreadingPrompt,
  proofreadAdministrativeText,
} from '@/ai/proofreading';

function createAiFetch(responseText: string): typeof fetch {
  return vi.fn(async () => new Response(JSON.stringify({
    choices: [{ message: { content: responseText } }],
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })) as unknown as typeof fetch;
}

function proofreadWithAi(text: string, response: unknown) {
  return proofreadAdministrativeText({
    text,
    config: { provider: 'openai', apiKey: 'test-key', maxRetries: 0 },
  }, createAiFetch(typeof response === 'string' ? response : JSON.stringify(response)));
}

describe('AI 5-Category Proofreading Subsystem (F20)', () => {
  it('should categorize suggestions into exactly 5 defined categories', () => {
    expect(VALID_PROOFREAD_CATEGORIES.length).toBe(5);
    expect(VALID_PROOFREAD_CATEGORIES).toContain('spelling');
    expect(VALID_PROOFREAD_CATEGORIES).toContain('grammar');
    expect(VALID_PROOFREAD_CATEGORIES).toContain('capitalization');
    expect(VALID_PROOFREAD_CATEGORIES).toContain('punctuation');
    expect(VALID_PROOFREAD_CATEGORIES).toContain('administrative_style');
  });

  it('should detect spelling mistakes with Vietnamese diacritic errors', async () => {
    const text = 'Đề nghị các phòng ban nghiên cứu kiễm tra hồ sơ kỹ lưỡng.';
    const result = await proofreadAdministrativeText({
      text,
      config: { provider: 'mock', apiKey: 'mock' },
    });

    const spellingIssue = result.issues.find((i) => i.category === 'spelling');
    expect(spellingIssue).toBeDefined();
    expect(spellingIssue?.original).toBe('nghiên cứu kiễm tra');
    expect(spellingIssue?.replacement).toBe('nghiên cứu kiểm tra');
    expect(result.revisedText).toContain('kiểm tra');
  });

  it('should detect inappropriate administrative style phrasing', async () => {
    const text = 'Trong quý vừa qua, chúng tôi đã hoàn thành các nhiệm vụ được giao.';
    const result = await proofreadAdministrativeText({
      text,
      config: { provider: 'mock', apiKey: 'mock' },
    });

    const styleIssue = result.issues.find((i) => i.category === 'administrative_style');
    expect(styleIssue).toBeDefined();
    expect(styleIssue?.original).toContain('chúng tôi');
    expect(styleIssue?.explanation).toContain('Văn phong hành chính');
  });

  it('should calculate replacement range indices within source text', async () => {
    const sourceText = 'Đề nghị các phòng ban nghiên cứu kiễm tra hồ sơ kỹ lưỡng.';
    const result = await proofreadAdministrativeText({
      text: sourceText,
      config: { provider: 'mock', apiKey: 'mock' },
    });

    const issue = result.issues[0];
    expect(issue.position).toBeDefined();
    expect(issue.endIndex).toBeDefined();
    expect(issue.position).toBeGreaterThanOrEqual(0);
    expect(sourceText.substring(issue.position!, issue.endIndex!)).toBe(issue.original);
  });

  it('should extract JSON correctly across markdown code fences', () => {
    const fencedJson = '```json\n{"revisedText": "Đoạn văn đúng", "issues": []}\n```';
    const extracted = extractJson(fencedJson);
    const parsed = JSON.parse(extracted);

    expect(parsed.revisedText).toBe('Đoạn văn đúng');
    expect(parsed.issues).toEqual([]);
  });

  it('should handle clean text without issues returning empty issue list', async () => {
    const cleanText =
      'Tổng công ty Công nghiệp mỏ Việt Bắc TKV-CTCP trân trọng báo cáo tình hình triển khai công tác.';
    const result = await proofreadAdministrativeText({
      text: cleanText,
      config: { provider: 'mock', apiKey: 'mock' },
    });

    expect(result.issues.length).toBe(0);
    expect(result.revisedText).toBe(cleanText);
  });

  it('should construct proofreading prompt with all 5 category explanations', () => {
    const prompt = buildProofreadingPrompt('Đoạn văn mẫu');
    expect(prompt).toContain('spelling');
    expect(prompt).toContain('grammar');
    expect(prompt).toContain('capitalization');
    expect(prompt).toContain('punctuation');
    expect(prompt).toContain('administrative_style');
  });

  it('should not apply an unanchored suggestion to the first of repeated words', async () => {
    const sourceText = 'kiem, kiem.';
    const result = await proofreadWithAi(sourceText, {
      revisedText: 'kiểm, kiem.',
      issues: [{
        category: 'spelling',
        original: 'kiem',
        replacement: 'kiểm',
        explanation: 'Bổ sung dấu tiếng Việt.',
      }],
    });

    expect(result.revisedText).toBe(sourceText);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].replacement).toBe('kiểm');
    expect(result.issues[0].position).toBeUndefined();
    expect(result.issues[0].endIndex).toBeUndefined();
  });

  it('should apply a repeated-word correction only at its verified source offset', async () => {
    const sourceText = 'kiem, kiem.';
    const position = sourceText.lastIndexOf('kiem');
    const result = await proofreadWithAi(sourceText, {
      revisedText: 'kiem, kiểm.',
      issues: [{
        category: 'spelling',
        original: 'kiem',
        replacement: 'kiểm',
        explanation: 'Bổ sung dấu tiếng Việt.',
        position,
        endIndex: position + 'kiem'.length,
      }],
    });

    expect(result.revisedText).toBe('kiem, kiểm.');
    expect(result.issues[0].position).toBe(position);
    expect(result.issues[0].endIndex).toBe(position + 'kiem'.length);
    expect(sourceText.slice(result.issues[0].position, result.issues[0].endIndex)).toBe('kiem');
  });

  it('should still apply a verified capitalization-only correction', async () => {
    const sourceText = 'tôi đã nhận văn bản.';
    const result = await proofreadWithAi(sourceText, {
      revisedText: 'Tôi đã nhận văn bản.',
      issues: [{
        category: 'capitalization',
        original: 'tôi',
        replacement: 'Tôi',
        explanation: 'Viết hoa đầu câu.',
        position: 0,
        endIndex: 'tôi'.length,
      }],
    });

    expect(result.revisedText).toBe('Tôi đã nhận văn bản.');
  });

  it('should reject a supplied offset or endIndex that does not identify the quoted source text', async () => {
    const sourceText = 'kiem, kiem.';
    const wrongPosition = sourceText.indexOf('kiem') + 1;
    const result = await proofreadWithAi(sourceText, {
      revisedText: 'kiem, kiểm.',
      issues: [{
        category: 'spelling',
        original: 'kiem',
        replacement: 'kiểm',
        explanation: 'Bổ sung dấu tiếng Việt.',
        position: wrongPosition,
        endIndex: wrongPosition + 'kiem'.length + 1,
      }],
    });

    expect(result.revisedText).toBe(sourceText);
    expect(result.issues[0].position).toBeUndefined();
    expect(result.issues[0].endIndex).toBeUndefined();
  });

  it('should keep the source and surface suggestions that alter codes, numbers, or factual meaning', async () => {
    const sourceText = 'TVCI phát hành hồ sơ 12/2024/QĐ-TVCI; đơn vị không thực hiện.';
    const codeStart = sourceText.indexOf('12/2024/QĐ-TVCI');
    const factStart = sourceText.indexOf('không thực hiện');
    const result = await proofreadWithAi(sourceText, {
      revisedText: 'TVCI phát hành hồ sơ 12/2025/QĐ-TVCI; đơn vị thực hiện.',
      issues: [
        {
          category: 'spelling',
          original: '12/2024/QĐ-TVCI',
          replacement: '12/2025/QĐ-TVCI',
          explanation: 'Đề xuất thay mã hồ sơ.',
          position: codeStart,
          endIndex: codeStart + '12/2024/QĐ-TVCI'.length,
        },
        {
          category: 'grammar',
          original: 'không thực hiện',
          replacement: 'thực hiện',
          explanation: 'Đề xuất bỏ từ phủ định.',
          position: factStart,
          endIndex: factStart + 'không thực hiện'.length,
        },
      ],
    });

    expect(result.revisedText).toBe(sourceText);
    expect(result.issues.map((issue) => issue.replacement)).toEqual([
      '12/2025/QĐ-TVCI',
      'thực hiện',
    ]);
  });

  it('should keep a proper name unchanged when the model proposes a different spelling', async () => {
    const sourceText = 'Văn bản do Nguyễn An ký.';
    const position = sourceText.indexOf('Nguyễn An');
    const result = await proofreadWithAi(sourceText, {
      revisedText: 'Văn bản do Nguyên An ký.',
      issues: [{
        category: 'spelling',
        original: 'Nguyễn An',
        replacement: 'Nguyên An',
        explanation: 'Gợi ý sửa tên người.',
        position,
        endIndex: position + 'Nguyễn An'.length,
      }],
    });

    expect(result.revisedText).toBe(sourceText);
    expect(result.issues[0].replacement).toBe('Nguyên An');
  });

  it('should preserve punctuation inside an identifier even when its words match', async () => {
    const sourceText = 'Mã QĐ-TVCI đã ban hành.';
    const position = sourceText.indexOf('QĐ-TVCI');
    const result = await proofreadWithAi(sourceText, {
      revisedText: 'Mã QĐ/TVCI đã ban hành.',
      issues: [{
        category: 'punctuation',
        original: 'QĐ-TVCI',
        replacement: 'QĐ/TVCI',
        explanation: 'Gợi ý đổi dấu trong mã.',
        position,
        endIndex: position + 'QĐ-TVCI'.length,
      }],
    });

    expect(result.revisedText).toBe(sourceText);
    expect(result.issues[0].replacement).toBe('QĐ/TVCI');
  });

  it('should reject an arbitrary revisedText and keep malformed AI output unchanged', async () => {
    const sourceText = 'Báo cáo kiem năm 2024.';
    const position = sourceText.indexOf('kiem');
    const arbitraryRevision = await proofreadWithAi(sourceText, {
      revisedText: 'Báo cáo kiểm năm 2024. Đã được phê duyệt.',
      issues: [{
        category: 'spelling',
        original: 'kiem',
        replacement: 'kiểm',
        explanation: 'Bổ sung dấu tiếng Việt.',
        position,
        endIndex: position + 'kiem'.length,
      }],
    });
    const malformedResponse = await proofreadWithAi(sourceText, 'not valid JSON');

    expect(arbitraryRevision.revisedText).toBe(sourceText);
    expect(arbitraryRevision.issues[0].replacement).toBe('kiểm');
    expect(malformedResponse.revisedText).toBe(sourceText);
    expect(malformedResponse.issues).toEqual([]);
  });

  it('should discard empty and no-op items and deduplicate identical suggestions', () => {
    const sourceText = 'kiem.';
    const items = [
      { category: 'spelling', original: 'kiem', replacement: 'kiểm', explanation: 'Lỗi chính tả.' },
      { category: 'spelling', original: 'kiem', replacement: 'kiểm', explanation: 'Lỗi chính tả.' },
      { category: 'spelling', original: 'kiem', replacement: 'kiem', explanation: 'Không có thay đổi.' },
      { category: 'spelling', original: '  ', replacement: 'x', explanation: 'Đoạn gốc rỗng.' },
      { category: 'spelling', original: 'kiem', replacement: '', explanation: 'Thay thế rỗng.' },
      { category: 'spelling', original: 'kiem', replacement: 'kiểm', suggestion: 'sửa khác', explanation: 'Hai trường sửa mâu thuẫn.' },
      { category: 'unknown', original: 'kiem', replacement: 'kiểm', explanation: 'Nhóm không hợp lệ.' },
    ];

    const issues = parseProofreadJson(JSON.stringify({ issues: items }), sourceText);

    expect(issues).toHaveLength(1);
    expect(issues[0].position).toBe(sourceText.indexOf('kiem'));
    expect(issues[0].endIndex).toBe(sourceText.indexOf('kiem') + 'kiem'.length);
  });
});
