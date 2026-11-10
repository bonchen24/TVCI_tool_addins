import type { TemplateFormValue, TemplateFormValues } from './types';

/** Stable business meanings shared by template-specific field IDs. */
export const SEMANTIC_FIELD_SYNONYMS: Record<string, string[]> = {
  place: ['place', 'diaDanh', 'DIA_DANH', 'location'],
  NGAY_BAN_HANH: ['NGAY_BAN_HANH', 'date', 'ngayBanHanh', 'NGAY_THANG', 'issueDate', 'dateStr'],
  SO_KY_HIEU: ['SO_KY_HIEU', 'SO_VAN_BAN', 'documentNumber', 'soKyHieu', 'kyHieu', 'subSymbol', 'soVanBan'],
  TRICH_YEU: ['TRICH_YEU', 'subject', 'trichYeu', 'abstract', 'meetingTitle', 'TEN_BIEN_BAN', 'LY_DO'],
  agencyName: ['agencyName', 'CO_QUAN_BAN_HANH', 'issuingAgency', 'donViBanHanh'],
  parentAgencyName: ['parentAgencyName', 'CO_QUAN_CHU_QUAN', 'parentAgency'],
  NGUOI_KY: ['NGUOI_KY', 'signerName', 'nguoiKy', 'HO_TEN_NGUOI_KY'],
  signerRole: ['signerRole', 'CHUC_VU', 'chucVuNguoiKy', 'CHUC_VU_NGUOI_KY', 'signerPosition'],
  NOI_NHAN: ['NOI_NHAN', 'recipients', 'noiNhan', 'defaultRecipients'],
  KINH_GUI: ['KINH_GUI', 'directRecipients', 'kinhGui', 'NOI_NHAN_TRUC_TIEP'],
};

export const CANONICAL_FORM_VALUE_KEYS = ['place', 'NGAY_BAN_HANH'] as const;

function hasMeaningfulValue(value: TemplateFormValue | undefined): boolean {
  return value !== undefined && value !== null && (typeof value !== 'string' || value.trim() !== '');
}

export function getSemanticFieldKey(fieldId: string, aliases: string[] = []): string | undefined {
  const fieldKeys = new Set([fieldId, ...aliases]);
  return Object.entries(SEMANTIC_FIELD_SYNONYMS).find(([canonical, synonyms]) =>
    fieldKeys.has(canonical) || synonyms.some((synonym) => fieldKeys.has(synonym)),
  )?.[0];
}

export function getSemanticFieldValue(
  canonicalKey: string,
  values: TemplateFormValues,
): TemplateFormValue | undefined {
  const keys = SEMANTIC_FIELD_SYNONYMS[canonicalKey] ?? [canonicalKey];
  const meaningfulKey = keys.find((key) => hasMeaningfulValue(values[key]));
  if (meaningfulKey) return values[meaningfulKey];

  const presentKey = keys.find((key) => values[key] !== undefined);
  return presentKey ? values[presentKey] : undefined;
}

/** Store locality and administrative issue date once, while accepting legacy draft aliases. */
export function canonicalizeSharedFormValues(values: TemplateFormValues): TemplateFormValues {
  const canonical = { ...values };

  for (const key of CANONICAL_FORM_VALUE_KEYS) {
    const value = getSemanticFieldValue(key, values);
    const aliases = SEMANTIC_FIELD_SYNONYMS[key] ?? [key];
    for (const alias of aliases) delete canonical[alias];
    if (value !== undefined) canonical[key] = value;
  }

  return canonical;
}

/** Read a schema field from canonical draft state or a legacy/template-specific alias. */
export function getTemplateFormFieldValue(
  fieldId: string,
  values: TemplateFormValues,
  aliases: string[] = [],
): TemplateFormValue | undefined {
  const semanticKey = getSemanticFieldKey(fieldId, aliases);
  if (semanticKey) {
    const semanticValue = getSemanticFieldValue(semanticKey, values);
    if (semanticValue !== undefined) return semanticValue;
  }

  for (const key of [fieldId, ...aliases]) {
    if (values[key] !== undefined) return values[key];
  }
  return undefined;
}
