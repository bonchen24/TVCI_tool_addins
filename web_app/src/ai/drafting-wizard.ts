import type { JSONContent } from '@tiptap/core';
import type { AiClientConfig, AiProviderName, DraftingRequest } from './types';
import { getFormSchema } from '@/templates/form-schema';
import { requireVerifiedTemplate } from '@/templates/catalog';
import { renderTemplateToTiptapDoc } from '@/templates/engine';
import type { TemplateFormValues } from '@/templates/types';

export type AiDraftingStyle =
  | 'formal'
  | 'concise'
  | 'plain'
  | 'persuasive'
  | 'proofread_only'
  | 'custom';

export type RealAiProviderName = Exclude<AiProviderName, 'mock'>;

export interface AiDraftingStyleOption {
  id: AiDraftingStyle;
  label: string;
  description: string;
}

export interface AiModelOption {
  id: string;
  name: string;
  description: string;
  isRecommended?: boolean;
}

export const AI_PROVIDER_MODELS: Record<RealAiProviderName, AiModelOption[]> = {
  gemini: [
    {
      id: 'gemini-2.0-flash',
      name: 'Gemini 2.0 Flash',
      description: 'Nhanh, thông minh, tối ưu cho văn bản hành chính (Khuyên dùng)',
      isRecommended: true,
    },
    {
      id: 'gemini-1.5-flash',
      name: 'Gemini 1.5 Flash',
      description: 'Phản hồi nhanh, ổn định, tiết kiệm quota',
    },
    {
      id: 'gemini-1.5-pro',
      name: 'Gemini 1.5 Pro',
      description: 'Suy luận chuyên sâu cho tài liệu dài, phức tạp',
    },
    {
      id: 'gemini-2.5-flash',
      name: 'Gemini 2.5 Flash',
      description: 'Thế hệ thử nghiệm mới nhất',
    },
    {
      id: 'gemini-2.0-flash-lite',
      name: 'Gemini 2.0 Flash Lite',
      description: 'Siêu nhẹ, tốc độ phản hồi tức thì',
    },
  ],
  openai: [
    {
      id: 'gpt-4o-mini',
      name: 'GPT-4o Mini',
      description: 'Cân bằng tốc độ, chi phí & chất lượng chuẩn mực (Khuyên dùng)',
      isRecommended: true,
    },
    {
      id: 'gpt-4o',
      name: 'GPT-4o',
      description: 'Độ chính xác cao nhất, văn phong hành chính sắc sảo',
    },
    {
      id: 'o3-mini',
      name: 'o3-mini',
      description: 'Tư duy lập luận logic và đối chiếu quy phạm',
    },
    {
      id: 'gpt-4-turbo',
      name: 'GPT-4 Turbo',
      description: 'Mô hình lớn thế hệ trước',
    },
  ],
};

export function getDefaultModelForProvider(provider: RealAiProviderName): string {
  const list = AI_PROVIDER_MODELS[provider] || [];
  const rec = list.find((item) => item.isRecommended);
  return rec ? rec.id : (list[0]?.id || (provider === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o-mini'));
}

export const AI_DRAFTING_STYLES: AiDraftingStyleOption[] = [
  { id: 'formal', label: 'Hành chính trang trọng (mặc định)', description: 'Chuẩn mực, đúng thể thức công vụ nhà nước theo Nghị định 30' },
  { id: 'concise', label: 'Ngắn gọn, súc tích', description: 'Trực diện, cô đọng nội dung, không rườm rà hay lặp ý' },
  { id: 'plain', label: 'Rõ ràng, dễ hiểu', description: 'Dễ tiếp thu, câu từ tường minh, phù hợp với đối tác và khách hàng' },
  { id: 'persuasive', label: 'Chặt chẽ, thuyết phục', description: 'Lập luận sắc bén, logic pháp lý vững chắc và mạch lạc' },
  { id: 'proofread_only', label: 'Giữ nguyên văn phong, chỉ sửa lỗi', description: 'Giữ cấu trúc và từ ngữ ban đầu, chỉ sửa chính tả, ngữ pháp, dấu câu' },
  { id: 'custom', label: 'Phong cách tùy chỉnh', description: 'Áp dụng theo chỉ dẫn phong cách riêng do người dùng cung cấp' },
];

export interface BuildDraftingWizardRequestInput {
  templateId: string;
  sourceText: string;
  currentDraft: string;
  style: AiDraftingStyle;
  customStyle?: string;
  instruction: string;
  provider: RealAiProviderName;
  apiKey: string;
  model?: string;
  selectedText?: string;
  presetAction?: 'rewrite_all' | 'rewrite_selection' | 'shorten' | 'clarify';
  personalContext?: string;
}

const STYLE_INSTRUCTIONS: Record<AiDraftingStyle, string> = {
  formal: 'hành chính trang trọng, chuẩn mực và rõ ràng theo thể thức công vụ',
  concise: 'ngắn gọn, súc tích, trực diện và không lặp ý',
  plain: 'rõ ràng, dễ hiểu, tường minh và phù hợp với người nhận văn bản',
  persuasive: 'chặt chẽ, mạch lạc, lập luận thuyết phục và có tính logic cao',
  proofread_only: 'giữ nguyên tối đa văn phong ban đầu của người viết, chỉ soát và sửa lỗi chính tả, ngữ pháp, dấu câu và trật tự từ',
  custom: 'phong cách tùy chỉnh theo yêu cầu của người dùng',
};

const BODY_FIELD_BY_SCHEMA: Record<string, string> = {
  cong_van: 'NOI_DUNG',
  thong_bao: 'NOI_DUNG',
  quyet_dinh: 'QUYET_DINH_DIEU',
  to_trinh: 'NOI_DUNG_DE_XUAT',
  bao_cao: 'KET_QUA',
  ke_hoach: 'NOI_DUNG_KE_HOACH',
  bien_ban: 'DIEN_BIEN',
  hop_dong: 'DOI_TUONG_HOP_DONG',
  thu_moi: 'THOI_GIAN_DIA_DIEM',
  don_nghi_phep: 'LY_DO',
  chuong_trinh_cong_tac: 'NOI_DUNG',
  ban_cam_ket: 'NOI_DUNG',
  giay_gioi_thieu: 'TRICH_YEU',
};

export function getPrimaryBodyFieldId(schemaId: string): string {
  return BODY_FIELD_BY_SCHEMA[schemaId] || 'NOI_DUNG';
}

export function resolveCandidateFullText(
  currentBody: string,
  candidate: { text: string; mode: 'full' | 'selection' | 'proofread'; selectionRange?: { start: number; end: number }; originalSelection?: string }
): string {
  if (candidate.mode === 'selection' && candidate.selectionRange) {
    const { start, end } = candidate.selectionRange;
    if (
      start >= 0 &&
      end > start &&
      end <= currentBody.length &&
      (!candidate.originalSelection || currentBody.slice(start, end) === candidate.originalSelection)
    ) {
      return `${currentBody.slice(0, start)}${candidate.text}${currentBody.slice(end)}`;
    }
  }
  return candidate.text;
}

export function migrateWizardFieldsOnTemplateChange(
  prevFields: Record<string, string>,
  userTouchedFields: string[],
  nextTemplateId: string,
  sourceText: string
): { fields: Record<string, string>; userTouchedFields: string[] } {
  const nextTemplate = requireVerifiedTemplate(nextTemplateId);
  const nextSchema = getFormSchema(nextTemplate.schemaId);
  if (!nextSchema) {
    throw new Error(`Không tìm thấy biểu mẫu cho mẫu ${nextTemplate.name}.`);
  }

  const extracted = createInitialDraftFields(nextTemplateId, sourceText);
  const touchedSet = new Set(userTouchedFields);
  const nextFieldIds = new Set(nextSchema.fields.map((f) => f.id));
  const nextValues: Record<string, string> = { ...extracted };
  const survivingTouched: string[] = [];

  for (const field of nextSchema.fields) {
    // Never invent document number or issue date automatically
    const directPrev = prevFields[field.id];
    const aliasPrev = field.aliases?.map((a) => prevFields[a]).find((v) => typeof v === 'string' && v.trim() !== '');
    const candidatePrev = typeof directPrev === 'string' && directPrev.trim() !== '' ? directPrev : aliasPrev;

    const wasTouched = touchedSet.has(field.id) || (field.aliases?.some((a) => touchedSet.has(a)) ?? false);
    if (wasTouched && typeof candidatePrev === 'string') {
      nextValues[field.id] = candidatePrev;
      survivingTouched.push(field.id);
    } else if (typeof candidatePrev === 'string' && !nextValues[field.id]) {
      nextValues[field.id] = candidatePrev;
    }
  }

  for (const id of userTouchedFields) {
    if (nextFieldIds.has(id) && !survivingTouched.includes(id)) {
      survivingTouched.push(id);
    }
  }

  return { fields: nextValues, userTouchedFields: survivingTouched };
}

/**
 * Trích xuất người nhận từ dòng hoặc khối "Kính gửi:".
 * Hỗ trợ cả 2 dạng:
 * 1. Kính gửi: Đơn vị A (cùng dòng)
 * 2. Kính gửi:\n- Đơn vị A\n- Đơn vị B (khối nhiều dòng)
 * Đồng thời loại trừ các câu chào hỏi như "xin gửi lời chào", "kính gửi lời cảm ơn/lời chúc".
 */
export function extractExplicitRecipients(sourceText: string): string[] {
  const lines = sourceText.split(/\r?\n/u);
  const recipients: string[] = [];
  let inRecipientBlock = false;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();
    if (!line) {
      if (inRecipientBlock) {
        inRecipientBlock = false;
      }
      continue;
    }

    const headerMatch = line.match(/^Kính\s+gửi\s*:\s*(.*)$/iu);
    if (headerMatch) {
      const rest = headerMatch[1].trim();
      // Loại trừ các câu như "xin gửi lời chào", "kính gửi lời cảm ơn", "kính gửi lời chúc"
      if (/^(?:lời\s+(?:chào|chúc|cảm\s+ơn)|lời\s+tri\s+ân)/iu.test(rest)) {
        inRecipientBlock = false;
        continue;
      }

      if (rest) {
        const parts = rest
          .split(/[;\n]/u)
          .map((part) => part.replace(/^[-+*•·\s]+|[.\s]+$/gu, '').trim())
          .filter(Boolean);
        recipients.push(...parts);
        inRecipientBlock = false;
      } else {
        inRecipientBlock = true;
      }
      continue;
    }

    if (inRecipientBlock) {
      // Dừng lại nếu gặp tiêu đề khác
      if (/^(?:v\/v|về\s+việc|căn\s+cứ|số\s*:|ngày\s+\d)/iu.test(line)) {
        inRecipientBlock = false;
        continue;
      }

      // Loại bỏ nếu câu là một câu văn dài kết thúc bằng dấu chấm và bắt đầu bằng đại từ/động từ thông thường
      const cleaned = line.replace(/^[-+*•·\d.)\s]+|[.\s;]+$/gu, '').trim();
      if (/^(?:chúng\s+tôi|nhân\s+dịp|tiếp\s+nhận|thực\s+hiện|căn\s+cứ)/iu.test(cleaned)) {
        inRecipientBlock = false;
        continue;
      }

      if (cleaned) {
        recipients.push(cleaned);
      }
    }
  }

  return Array.from(new Set(recipients));
}

/** Trích xuất trích yếu nội dung từ dòng V/v: hoặc Về việc: nếu có */
export function extractExplicitSubject(sourceText: string): string {
  const match = sourceText.match(/^\s*(?:V\/v|Về\s+việc)\s*:\s*(.+?)\s*$/imu);
  return match?.[1]?.trim() ? match[1].trim() : '';
}

/** Khởi tạo các trường biểu mẫu với dữ kiện tối thiểu an toàn được trích xuất */
export function createInitialDraftFields(templateId: string, sourceText: string): Record<string, string> {
  const template = requireVerifiedTemplate(templateId);
  const schema = getFormSchema(template.schemaId);
  if (!schema) throw new Error(`Không tìm thấy biểu mẫu cho mẫu ${template.name}.`);

  const values = Object.fromEntries(schema.fields.map((field) => [field.id, ''])) as Record<string, string>;
  const recipientField = schema.fields.find((field) => field.id === 'KINH_GUI');
  const recipients = extractExplicitRecipients(sourceText);
  if (recipientField && recipients.length > 0) {
    values.KINH_GUI = recipients.join('\n');
  }

  const subjectField = schema.fields.find((field) => field.id === 'TRICH_YEU');
  const subject = extractExplicitSubject(sourceText);
  if (subjectField && subject) {
    values.TRICH_YEU = subject;
  }

  return values;
}

export function buildDraftingWizardRequest(input: BuildDraftingWizardRequestInput): DraftingRequest {
  const template = requireVerifiedTemplate(input.templateId);
  const instruction = input.instruction.trim();
  const styleInstruction = input.style === 'custom' && input.customStyle?.trim()
    ? `phong cách riêng: "${input.customStyle.trim()}"`
    : STYLE_INSTRUCTIONS[input.style];

  const userPromptLines = [
    `Soạn phần nội dung văn bản hành chính theo văn phong ${styleInstruction}.`,
    'YÊU CẦU BẢO TOÀN DỮ KIỆN TUYỆT ĐỐI:',
    '- Giữ nguyên đầy đủ và chính xác tất cả tên riêng, tên cơ quan/đơn vị, mã số model, thông số kỹ thuật, số liệu, số lượng thiết bị và ngày tháng có trong nguồn.',
    '- Không được sửa đổi hoặc rút gọn mã ký hiệu kỹ thuật/model (ví dụ giữ nguyên mã như EURO-415CBG, EURO- 498WPM).',
    '- Không được nhầm lẫn ngày tiếp nhận hồ sơ với ngày ban hành văn bản. Ngày nhận hồ sơ là dữ kiện diễn biến công việc, không phải ngày ký ban hành.',
    '- Không tự ý tạo căn cứ pháp lý, số văn bản, ngày ban hành hoặc dữ kiện chưa có trong nguồn; trường còn thiếu để người dùng hoàn thiện.',
    '- Không tự ý bổ sung kết luận làm thay đổi bản chất thông tin đã được cung cấp.',
    '- Chỉ lấy người nhận văn bản từ dòng hoặc khối "Kính gửi:". Không nhầm các câu chào hỏi như "xin gửi lời chào" với nơi nhận văn bản.',
    '- Không lặp lại phần quốc hiệu, tiêu ngữ, khối ký hoặc các thành phần đã có sẵn trong biểu mẫu chính thức.',
  ];

  if (input.selectedText?.trim()) {
    userPromptLines.push(
      `NGƯỜI DÙNG YÊU CẦU CHỈ VIẾT LẠI ĐOẠN ĐƯỢC CHỌN SAU ĐÂY:\n"${input.selectedText.trim()}"\nCHỈ TRẢ VỀ NGUYÊN ĐOẠN VĂN BẢN THAY THẾ CHO ĐOẠN ĐƯỢC CHỌN NÀY (không lặp lại các đoạn khác trong bản thảo, không thêm lời giải thích hay định dạng Markdown).`
    );
  } else if (input.presetAction === 'shorten') {
    userPromptLines.push(
      'Rút gọn bản nháp hiện tại cho súc tích, cô đọng hơn nhưng giữ nguyên 100% tên riêng, số liệu, mã model và ngày tháng.'
    );
  } else if (input.presetAction === 'clarify') {
    userPromptLines.push(
      'Diễn đạt lại bản nháp hiện tại rõ ràng, mạch lạc và dễ hiểu hơn, không thêm hoặc bớt dữ kiện thực tế.'
    );
  } else if (input.currentDraft.trim()) {
    userPromptLines.push(
      'Đề xuất một phiên bản chỉnh sửa từ bản nháp hiện tại đã được người dùng chỉnh sửa, giữ nguyên các dữ kiện đã có.'
    );
  } else {
    userPromptLines.push('Tạo bản nháp đầu tiên chỉ từ dữ kiện trong nguồn.');
  }

  if (instruction) {
    userPromptLines.push(`Yêu cầu chỉnh sửa của người dùng: ${instruction}`);
  }

  const context = [
    'NỘI DUNG NGUỒN DO NGƯỜI DÙNG CUNG CẤP (giữ nguyên toàn văn):',
    input.sourceText,
    input.currentDraft.trim()
      ? `BẢN NHÁP ĐANG ĐƯỢC NGƯỜI DÙNG RÀ SOÁT / CHỈNH SỬA:\n${input.currentDraft}`
      : '',
    input.personalContext?.trim() ? input.personalContext.trim() : '',
  ].filter(Boolean).join('\n\n');

  const config: AiClientConfig = {
    provider: input.provider,
    apiKey: input.apiKey.trim(),
    ...(input.model?.trim() ? { model: input.model.trim() } : {}),
  };

  return {
    docType: template.schemaId,
    section: 'noi_dung',
    userPrompt: userPromptLines.join('\n'),
    context,
    config,
  };
}

/** Render reviewed values and body using only the selected verified template. */
export function renderDraftingWizardTemplate(
  templateId: string,
  fields: TemplateFormValues,
  body: string
): JSONContent {
  const template = requireVerifiedTemplate(templateId);
  const values: TemplateFormValues = {
    ...fields,
    [BODY_FIELD_BY_SCHEMA[template.schemaId] || 'NOI_DUNG']: body,
  };
  return renderTemplateToTiptapDoc(template, values);
}
