import { describe, expect, it } from 'vitest';
import {
  AI_PROVIDER_MODELS,
  buildDraftingWizardRequest,
  createInitialDraftFields,
  getDefaultModelForProvider,
  renderDraftingWizardTemplate,
} from './drafting-wizard';

const sourceText = [
  'Kính gửi: Công ty Điện lạnh A',
  'Kính gửi: Trung tâm Kiểm định B',
  'Ngày nhận hồ sơ: 19/01/2021',
  'Thiết bị EUROCOOL model EC-900 và EUROCOOL model EC-1200.',
  'Dự kiến trả kết quả ngày 27/02/2021.',
].join('\n');

function flattenText(value: unknown): string {
  if (!value || typeof value !== 'object') return '';
  const node = value as { text?: string; content?: unknown[] };
  return [node.text || '', ...(node.content || []).map(flattenText)].join('\n');
}

describe('AI drafting wizard template safety', () => {
  it('copies only explicit Kính gửi lines and leaves issue date and identifiers blank', () => {
    const fields = createInitialDraftFields('tvci-cv', sourceText);

    expect(fields.KINH_GUI).toBe('Công ty Điện lạnh A\nTrung tâm Kiểm định B');
    expect(fields.NGAY_BAN_HANH).toBe('');
    expect(fields.SO_KY_HIEU).toBe('');
    expect(fields.KINH_GUI).not.toContain('Trung tâm Kiểm định B\nNgày nhận hồ sơ');
  });

  it('keeps the pasted source verbatim in each AI request and does not default to mock mode', () => {
    const request = buildDraftingWizardRequest({
      templateId: 'tvci-cv',
      sourceText,
      currentDraft: '',
      style: 'concise',
      instruction: '',
      provider: 'openai',
      apiKey: 'user-key',
    });

    expect(request.context).toContain(sourceText);
    expect(request.userPrompt).toContain('ngắn gọn');
    expect(request.config).toEqual({ provider: 'openai', apiKey: 'user-key' });
  });

  it('renders the reviewed body and both recipients through the verified canonical template', () => {
    const fields = createInitialDraftFields('tvci-cv', sourceText);
    const document = renderDraftingWizardTemplate('tvci-cv', fields, sourceText);
    const text = flattenText(document);

    expect(text).toContain('Công ty Điện lạnh A');
    expect(text).toContain('Trung tâm Kiểm định B');
    expect(text).toContain('EUROCOOL model EC-900');
    expect(text).toContain('19/01/2021');
    expect(text).toContain('27/02/2021');
    expect(text).toContain('[Số, ký hiệu do Văn thư cấp]');
    expect(text).toContain('ngày ... tháng ... năm ...');
  });

  it('extracts multi-line bulleted Kính gửi recipients and ignores greetings in the IEMM sample', () => {
    const iemmSample = [
      'V/v: Thông báo thời gian thử nghiệm hiệu suất năng lượng',
      'Kính gửi:',
      '- Chi cục Hải quan CK cảng Hải Phòng khu vực I.',
      '- Công ty TNHH ĐT Xuất nhập khẩu Đại Dương.',
      '',
      'Ngày tiếp nhận hồ sơ: 19/01/2021.',
      'Lô hàng: 02 tủ kết đông lạnh liên hợp, nhãn hiệu EUROCOOL, model EURO-415CBG và EURO- 498WPM.',
      'Do ảnh hưởng dịch Covid-19, phòng thử nghiệm làm việc luân phiên nên dự kiến trả kết quả ngày 27/02/2021.',
      'Kính gửi: lời chào trân trọng.',
    ].join('\n');

    const fields = createInitialDraftFields('iemm-03', iemmSample);

    expect(fields.KINH_GUI).toBe(
      'Chi cục Hải quan CK cảng Hải Phòng khu vực I\nCông ty TNHH ĐT Xuất nhập khẩu Đại Dương'
    );
    expect(fields.TRICH_YEU).toBe('Thông báo thời gian thử nghiệm hiệu suất năng lượng');
    expect(fields.NGAY_BAN_HANH).toBe('');
    expect(fields.SO_KY_HIEU).toBe('');

    const doc = renderDraftingWizardTemplate('iemm-03', fields, iemmSample);
    const text = flattenText(doc);
    expect(text).toContain('EURO-415CBG');
    expect(text).toContain('EURO- 498WPM');
    expect(text).toContain('19/01/2021');
    expect(text).toContain('27/02/2021');
  });

  it('supports custom styles and selected-text refinement instructions', () => {
    const request = buildDraftingWizardRequest({
      templateId: 'iemm-03',
      sourceText,
      currentDraft: 'Đoạn 1.\nĐoạn 2 cần rút gọn.',
      style: 'custom',
      customStyle: 'Lịch sự nhưng khẩn trương',
      instruction: 'Giữ nguyên model',
      provider: 'gemini',
      apiKey: 'real-key',
      selectedText: 'Đoạn 2 cần rút gọn.',
    });

    expect(request.userPrompt).toContain('Lịch sự nhưng khẩn trương');
    expect(request.userPrompt).toContain('Đoạn 2 cần rút gọn.');
    expect(request.context).toContain('Đoạn 1.\nĐoạn 2 cần rút gọn.');
    expect(request.config).toEqual({ provider: 'gemini', apiKey: 'real-key' });
  });

  it('configures and defaults AI models appropriately for each provider', () => {
    expect(getDefaultModelForProvider('gemini')).toBe('gemini-2.0-flash');
    expect(getDefaultModelForProvider('openai')).toBe('gpt-4o-mini');
    expect(AI_PROVIDER_MODELS.gemini.some((m) => m.isRecommended)).toBe(true);
    expect(AI_PROVIDER_MODELS.openai.some((m) => m.isRecommended)).toBe(true);

    const reqWithModel = buildDraftingWizardRequest({
      templateId: 'tvci-cv',
      sourceText,
      currentDraft: '',
      style: 'formal',
      instruction: '',
      provider: 'gemini',
      apiKey: 'test-key',
      model: 'gemini-1.5-pro',
    });
    expect(reqWithModel.config).toEqual({
      provider: 'gemini',
      apiKey: 'test-key',
      model: 'gemini-1.5-pro',
    });
  });
});
