import { describe, expect, it } from 'vitest';
import { buildBoundedPersonalAiContext } from '@/memory/context-builder';
import { createDefaultUserMemorySettings, type ResourceEntry } from '@/memory/types';

describe('opt-in bounded AI context integration', () => {
  const sampleKnowledge: ResourceEntry[] = [
    {
      fileId: 'k1',
      category: 'knowledge',
      title: 'Quy chuẩn đánh số công văn TVCI',
      content: 'Mọi công văn đi của TVCI dùng định dạng Số: .../TVCI-VP.',
      tags: ['công văn', 'tvci'],
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-10-02T00:00:00.000Z',
      schemaVersion: 1,
    },
    {
      fileId: 'k2',
      category: 'knowledge',
      title: 'Quy trình kiểm định tời trục hầm lò',
      content: 'Kiểm định định kỳ 12 tháng/lần theo QCVN 01:2011/BCT.',
      tags: ['kiểm định', 'tời trục'],
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-10-03T00:00:00.000Z',
      schemaVersion: 1,
    },
    {
      fileId: 'k3',
      category: 'knowledge',
      title: 'Hướng dẫn nghỉ phép nội bộ',
      content: 'Nộp đơn trước 03 ngày làm việc.',
      tags: ['nghỉ phép'],
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-10-04T00:00:00.000Z',
      schemaVersion: 1,
    },
    {
      fileId: 'k4',
      category: 'knowledge',
      title: 'Biểu mẫu thanh toán công tác phí',
      content: 'Kèm vé và hóa đơn VAT hợp lệ.',
      tags: ['công văn', 'tài chính'],
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-10-05T00:00:00.000Z',
      schemaVersion: 1,
    },
  ];

  it('returns undefined gracefully when no personal memory is enabled or available', () => {
    const settings = createDefaultUserMemorySettings();
    settings.preferences.useProfileInAi = false;
    settings.preferences.useKnowledgeInAi = false;

    const result = buildBoundedPersonalAiContext({
      settings,
      knowledgeItems: sampleKnowledge,
      selectedContextItems: [],
      promptOrSource: 'Soạn công văn kiểm định tời trục',
      docType: 'cong_van',
    });

    expect(result).toBeUndefined();
  });

  it('includes concise profile and at most 3 relevant knowledge items capped by budget without overriding rules', () => {
    const settings = createDefaultUserMemorySettings();
    settings.profile.fullName = 'Nguyễn Văn Hùng';
    settings.profile.jobTitle = 'Giám đốc';
    settings.profile.organization = 'TVCI';
    settings.writingStyle.presentationNotes = 'Trình bày mạch lạc';
    settings.preferences.useProfileInAi = true;
    settings.preferences.useKnowledgeInAi = true;

    const result = buildBoundedPersonalAiContext({
      settings,
      knowledgeItems: sampleKnowledge,
      selectedContextItems: [
        {
          fileId: 'ref-1',
          category: 'references',
          title: 'Biên bản hiện trường',
          content: 'Model EURO-415CBG đã tiếp nhận ngày 19/01/2021.',
          createdAt: '2026-10-01T00:00:00.000Z',
          updatedAt: '2026-10-01T00:00:00.000Z',
          schemaVersion: 1,
        },
      ],
      promptOrSource: 'Soạn công văn kiểm định tời trục TVCI',
      docType: 'cong_van',
    });

    expect(result).toBeDefined();
    expect(result).toContain('NGUYÊN TẮC NGỮ CẢNH BỔ TRỢ');
    expect(result).toContain('không ghi đè yêu cầu trực tiếp');
    expect(result).toContain('Nguyễn Văn Hùng');
    expect(result).toContain('Model EURO-415CBG');
    expect(result).toContain('Quy trình kiểm định tời trục');
    // At most 3 knowledge items included; irrelevant item is excluded when capped
    expect(result).not.toContain('Nộp đơn trước 03 ngày làm việc.');
  });
});
