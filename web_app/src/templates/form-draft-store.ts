/**
 * TVCI Template Form Draft & Cross-Template State Synchronization Store
 * Preserves user-entered form data across sidebar unmounts, template switches, and browser reloads.
 */

import type { AdministrativeTemplate, TemplateFormValue, TemplateFormValues } from './types';
import { getDefaultValuesForSchema, getFormSchema } from './form-schema';

const STORAGE_KEY = 'tvci_template_form_draft_v1';

export const SEMANTIC_FIELD_SYNONYMS: Record<string, string[]> = {
  place: [
    'place',
    'diaDanh',
    'DIA_DANH',
    'location',
    'DIA_DIEM',
    'diaDiem',
    'meetingLocation',
  ],
  NGAY_BAN_HANH: [
    'NGAY_BAN_HANH',
    'date',
    'ngayBanHanh',
    'NGAY_THANG',
    'issueDate',
    'dateStr',
    'THOI_GIAN',
    'thoiGian',
    'meetingTime',
  ],
  SO_KY_HIEU: ['SO_KY_HIEU', 'SO_VAN_BAN', 'documentNumber', 'soKyHieu', 'kyHieu', 'subSymbol', 'soVanBan'],
  TRICH_YEU: ['TRICH_YEU', 'subject', 'trichYeu', 'abstract', 'meetingTitle', 'TEN_BIEN_BAN', 'LY_DO'],
  agencyName: ['agencyName', 'CO_QUAN_BAN_HANH', 'issuingAgency', 'donViBanHanh'],
  parentAgencyName: ['parentAgencyName', 'CO_QUAN_CHU_QUAN', 'parentAgency'],
  NGUOI_KY: ['NGUOI_KY', 'signerName', 'nguoiKy', 'HO_TEN_NGUOI_KY'],
  signerRole: ['signerRole', 'CHUC_VU', 'chucVuNguoiKy', 'CHUC_VU_NGUOI_KY', 'signerPosition'],
  NOI_NHAN: ['NOI_NHAN', 'recipients', 'noiNhan', 'defaultRecipients'],
  KINH_GUI: ['KINH_GUI', 'directRecipients', 'kinhGui', 'NOI_NHAN_TRUC_TIEP'],
};

export interface TemplateDraftState {
  activeTemplateId: string | null;
  activeFormValues: TemplateFormValues;
  draftsByTemplate: Record<string, TemplateFormValues>;
  updatedAt: number;
}

function resolveStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    // Fall back to memory
  }
  return null;
}

let memoryDraftState: TemplateDraftState = {
  activeTemplateId: null,
  activeFormValues: {},
  draftsByTemplate: {},
  updatedAt: 0,
};

export function loadTemplateDraftState(): TemplateDraftState {
  const storage = resolveStorage();
  if (!storage) return memoryDraftState;

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return memoryDraftState;
    const parsed = JSON.parse(raw) as TemplateDraftState;
    if (parsed && typeof parsed === 'object') {
      memoryDraftState = parsed;
      return parsed;
    }
  } catch {
    // Ignore malformed storage
  }
  return memoryDraftState;
}

export function saveTemplateDraftState(
  stateOrId: Partial<TemplateDraftState> | string | null,
  activeFormValues?: TemplateFormValues,
  draftsByTemplate?: Record<string, TemplateFormValues>
): void {
  const current = loadTemplateDraftState();
  let patch: Partial<TemplateDraftState>;

  if (typeof stateOrId === 'string' || stateOrId === null) {
    patch = {
      activeTemplateId: stateOrId,
      ...(activeFormValues !== undefined ? { activeFormValues } : {}),
      ...(draftsByTemplate !== undefined ? { draftsByTemplate } : {}),
    };
  } else {
    patch = stateOrId;
  }

  const next: TemplateDraftState = {
    ...current,
    ...patch,
    updatedAt: Date.now(),
  };
  memoryDraftState = next;

  const storage = resolveStorage();
  if (storage) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Quota exceeded or private browsing
    }
  }
}

export function clearTemplateDraftState(): void {
  memoryDraftState = {
    activeTemplateId: null,
    activeFormValues: {},
    draftsByTemplate: {},
    updatedAt: Date.now(),
  };
  const storage = resolveStorage();
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {}
  }
}

export const KNOWN_SYSTEM_PLACEHOLDERS = new Set<string>([
  '[địa danh]',
  '[ký hiệu]',
  '[số, ký hiệu do văn thư cấp]',
  '[chức danh, chức vụ theo thẩm quyền ký]',
  '[họ và tên người có thẩm quyền ký]',
  '[nhập nội dung văn bản]',
  '[v/v nội dung công văn]',
  '[trích yếu nội dung công văn]',
  '[trích yếu nội dung]',
  '[tên/nội dung biên bản]',
  '[cơ quan, tổ chức hoặc cá nhân nhận văn bản]',
  '[cơ quan, tổ chức hoặc cá nhân được mời]',
  '[đơn vị lưu trữ]',
  '[căn cứ pháp lý liên quan nếu có]',
  '[điều 1. nhập nội dung quyết định]',
  '[ký, ghi rõ họ tên]',
  '[thời gian lập biên bản]',
  '[địa điểm lập biên bản]',
  '[người chủ trì]',
  '[người ghi biên bản]',
  '[cần bổ sung]',
  '[cần bổ sung...]',
  '[chưa có]',
  '[chưa xác định]',
]);

const SYSTEM_PLACEHOLDER_PATTERN =
  /^\[\s*(?:nhập\b|nội dung\b|địa danh\b|ký hiệu\b|v\/v\s+nội dung|trích yếu\b|căn cứ\b|điều\s+\d+|thời gian\b|địa điểm\b|chức danh\b|họ và tên\b|cơ quan\b|đơn vị lưu trữ\b|ký,\s*ghi rõ|số,\s*ký hiệu|tên\/nội dung|người\s+chủ trì\b|người\s+ghi\b|cần bổ sung\b|chưa có\b|chưa xác định\b|mở đầu\b).+\]$/i;

function cleanBulletPlaceholder(text: string): string {
  return text.trim().replace(/^[-•*]\s*/, '').replace(/[;,.]+$/, '').trim();
}

export function isSystemPlaceholderString(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed === '') return true;

  const normalized = trimmed.toLowerCase();
  if (KNOWN_SYSTEM_PLACEHOLDERS.has(normalized)) return true;

  const stripped = cleanBulletPlaceholder(trimmed).toLowerCase();
  if (KNOWN_SYSTEM_PLACEHOLDERS.has(stripped)) return true;
  if (stripped.includes('[cơ quan, tổ chức hoặc cá nhân nhận văn bản]') || stripped.includes('[đơn vị lưu trữ]')) {
    return true;
  }

  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    if (SYSTEM_PLACEHOLDER_PATTERN.test(trimmed)) return true;
    if (/^\[.*(?:\.{3}|…)\s*\]$/.test(trimmed) && /nhập|bổ sung|nội dung|hướng dẫn/i.test(trimmed)) {
      return true;
    }
  }

  return false;
}

export function isPlaceholderOrEmpty(value: TemplateFormValue): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') {
    return isSystemPlaceholderString(value);
  }
  if (Array.isArray(value)) {
    return value.length === 0 || value.every((item) => isPlaceholderOrEmpty(item));
  }
  return false;
}

/**
 * Finds user-entered value across aliases and semantic synonym keys
 */
export function findUserEnteredValue(
  fieldId: string,
  aliases: string[] | undefined,
  values: TemplateFormValues
): TemplateFormValue | undefined {
  const candidateKeys = new Set<string>([fieldId, ...(aliases || [])]);

  // Expand with semantic synonyms
  for (const [canonical, synonyms] of Object.entries(SEMANTIC_FIELD_SYNONYMS)) {
    if (candidateKeys.has(canonical) || synonyms.some((s) => candidateKeys.has(s))) {
      synonyms.forEach((s) => candidateKeys.add(s));
      candidateKeys.add(canonical);
    }
  }

  for (const key of candidateKeys) {
    const val = values[key];
    if (val !== undefined && !isPlaceholderOrEmpty(val)) {
      return val;
    }
  }
  return undefined;
}

/**
 * Migrates form values from previous template to next template.
 * Preserves all user-entered values across template switches even through
 * specialized forms that do not declare those fields.
 */
export function migrateFormValuesAcrossTemplates(
  prevValues: TemplateFormValues,
  nextTemplate: AdministrativeTemplate,
  cachedDraftForNext?: TemplateFormValues
): TemplateFormValues {
  const nextSchema = getFormSchema(nextTemplate.schemaId);
  const nextDefaults = getDefaultValuesForSchema(nextTemplate.schemaId);

  // 1. Start with schema defaults
  const result: TemplateFormValues = { ...nextDefaults };

  // 2. Apply template header/footer setups as defaults
  if (nextTemplate.headerSetup.defaultLocation) {
    result.place = nextTemplate.headerSetup.defaultLocation;
  }
  if (nextTemplate.headerSetup.agencyLower) {
    result.agencyName = nextTemplate.headerSetup.agencyLower;
  }
  if (nextTemplate.headerSetup.agencyUpper) {
    result.parentAgencyName = nextTemplate.headerSetup.agencyUpper;
  }
  if (nextTemplate.headerSetup.documentSymbolPrefix) {
    result.SO_KY_HIEU = nextDefaults.SO_KY_HIEU || nextTemplate.headerSetup.documentSymbolPrefix.replace('Số: ', '');
  }
  if (nextTemplate.footerSetup?.signerPosition) {
    result.signerRole = nextTemplate.footerSetup.signerPosition;
  }
  if (nextTemplate.footerSetup?.signerName) {
    result.NGUOI_KY = nextTemplate.footerSetup.signerName;
  }
  if (nextTemplate.footerSetup?.defaultRecipients) {
    result.NOI_NHAN = nextTemplate.footerSetup.defaultRecipients;
  }

  // 3. If there is a cached draft for next template, apply it
  if (cachedDraftForNext) {
    Object.assign(result, cachedDraftForNext);
  }

  // 4. Carry forward ALL user-entered values from previous template
  // This ensures metadata (place, date, agency, signer, symbol, etc.)
  // survive transitions through templates that lack those fields (e.g. bien_ban, don_nghi_phep).
  for (const [key, val] of Object.entries(prevValues)) {
    if (!isPlaceholderOrEmpty(val)) {
      if (!cachedDraftForNext || cachedDraftForNext[key] === undefined || isPlaceholderOrEmpty(cachedDraftForNext[key])) {
        result[key] = val;
      }
    }
  }

  // 5. Migrate non-empty user-entered values into schema-declared fields using semantic synonyms
  for (const field of nextSchema?.fields || []) {
    const userVal = findUserEnteredValue(field.id, field.aliases, prevValues);
    if (userVal !== undefined) {
      result[field.id] = userVal;
      if (field.tag) result[field.tag] = userVal;
      if (field.id === 'place' || field.id === 'diaDanh' || field.id === 'DIA_DANH' || field.id === 'DIA_DIEM') {
        result.place = userVal;
        result.diaDanh = userVal;
        result.DIA_DANH = userVal;
        result.DIA_DIEM = userVal;
      }
      if (field.id === 'NGAY_BAN_HANH' || field.id === 'NGAY_THANG' || field.id === 'date' || field.id === 'THOI_GIAN') {
        result.NGAY_BAN_HANH = userVal;
        result.NGAY_THANG = userVal;
        result.date = userVal;
        result.THOI_GIAN = userVal;
      }
      if (field.id === 'agencyName' || field.id === 'CO_QUAN_BAN_HANH') {
        result.agencyName = userVal;
        result.CO_QUAN_BAN_HANH = userVal;
      }
      if (field.id === 'NGUOI_KY' || field.id === 'HO_TEN_NGUOI_KY') {
        result.NGUOI_KY = userVal;
        result.HO_TEN_NGUOI_KY = userVal;
      }
      if (field.id === 'signerRole' || field.id === 'CHUC_VU' || field.id === 'CHUC_VU_NGUOI_KY') {
        result.signerRole = userVal;
        result.CHUC_VU = userVal;
        result.CHUC_VU_NGUOI_KY = userVal;
      }
    }
  }

  // 6. Ensure canonical cross-pollination across core administrative metadata
  const canonicalPlace = findUserEnteredValue('place', ['place', 'diaDanh', 'DIA_DANH', 'DIA_DIEM'], result);
  if (canonicalPlace !== undefined) {
    result.place = canonicalPlace;
    result.diaDanh = canonicalPlace;
    result.DIA_DANH = canonicalPlace;
    result.DIA_DIEM = canonicalPlace;
  }

  const canonicalDate = findUserEnteredValue('NGAY_BAN_HANH', ['NGAY_BAN_HANH', 'NGAY_THANG', 'date', 'THOI_GIAN'], result);
  if (canonicalDate !== undefined) {
    result.NGAY_BAN_HANH = canonicalDate;
    result.NGAY_THANG = canonicalDate;
    result.date = canonicalDate;
    result.THOI_GIAN = canonicalDate;
  }

  const canonicalAgency = findUserEnteredValue('agencyName', ['agencyName', 'CO_QUAN_BAN_HANH'], result);
  if (canonicalAgency !== undefined) {
    result.agencyName = canonicalAgency;
    result.CO_QUAN_BAN_HANH = canonicalAgency;
  }

  const canonicalSigner = findUserEnteredValue('NGUOI_KY', ['NGUOI_KY', 'HO_TEN_NGUOI_KY'], result);
  if (canonicalSigner !== undefined) {
    result.NGUOI_KY = canonicalSigner;
    result.HO_TEN_NGUOI_KY = canonicalSigner;
  }

  return result;
}
