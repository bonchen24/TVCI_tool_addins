import { describe, it, expect } from 'vitest';
import {
  ADMINISTRATIVE_TEMPLATES,
  CATALOG,
  getTemplateById,
  getTemplatesByCategory,
  getTemplatesByOrganization,
  searchTemplates,
  normalizeVietnamese,
} from '@/templates/catalog';
import { getFormSchema } from '@/templates/form-schema';

describe('Unit: Template Catalog (22 templates)', () => {
  it('returns generated verified production templates for official use', () => {
    expect(searchTemplates('')).toHaveLength(20);
    expect(getTemplateById('tvci-cv')?.verification.status).toBe('verified');
    expect(getTemplateById('dang-sample')).toBeUndefined();
  });
  it('contains at least 22 template records in the catalog', () => {
    expect(ADMINISTRATIVE_TEMPLATES.length).toBeGreaterThanOrEqual(22);
    expect(CATALOG.length).toBeGreaterThanOrEqual(22);
  });

  it('covers all 4 core administrative organizations (TVCI, IEMM, TKV, DANG)', () => {
    const orgs = new Set(ADMINISTRATIVE_TEMPLATES.map((t) => t.organization));
    expect(orgs.has('TVCI')).toBe(true);
    expect(orgs.has('IEMM')).toBe(true);
    expect(orgs.has('TKV')).toBe(true);
    expect(orgs.has('DANG')).toBe(true);
  });

  it('covers all 5 primary administrative template categories', () => {
    const validCategories = [
      'cong_van',
      'quyet_dinh',
      'thong_bao',
      'to_trinh',
      'bieu_mau_noi_bo',
    ];
    for (const t of ADMINISTRATIVE_TEMPLATES) {
      expect(validCategories).toContain(t.category);
    }
  });

  it('ensures every template record has a valid .docx fileName', () => {
    for (const t of ADMINISTRATIVE_TEMPLATES) {
      expect(t.fileName).toBeDefined();
      expect(t.fileName.endsWith('.docx')).toBe(true);
    }
  });

  it('validates mandatory metadata fields for all catalog items', () => {
    for (const t of ADMINISTRATIVE_TEMPLATES) {
      expect(t.id).toBeTruthy();
      expect(t.name).toBeTruthy();
      expect(t.title).toBeTruthy();
      expect(t.organization).toBeTruthy();
      expect(t.category).toBeTruthy();
      expect(t.description).toBeTruthy();
      expect(t.schemaId).toBeTruthy();
      expect(t.defaultProfile).toBeTruthy();
      expect(t.headerSetup).toBeDefined();
      expect(t.headerSetup.mottoUpper).toBeDefined();
      expect(t.headerSetup.mottoLower).toBeDefined();
      expect(t.footerSetup).toBeDefined();
      expect(t.footerSetup.signerPosition).toBeDefined();
    }
  });

  it('exposes only neutral authoring placeholders for content, recipients, and signer fields', () => {
    for (const template of ADMINISTRATIVE_TEMPLATES) {
      expect(template.footerSetup.defaultRecipients).toEqual([
        '- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];',
        '- Lưu: [Đơn vị lưu trữ].',
      ]);
      expect(template.footerSetup.signerPosition).toBe('[Chức danh, chức vụ theo thẩm quyền ký]');
      expect(template.footerSetup.signerName).toBe('[Họ và tên người có thẩm quyền ký]');
      expect(template.initialBodyParagraphs).toEqual(['[Nhập nội dung văn bản]']);
    }
  });

  it('does not prefill issued document numbers in catalog headers', () => {
    for (const template of ADMINISTRATIVE_TEMPLATES) {
      expect(template.headerSetup.documentSymbolPrefix).not.toMatch(/Số:\s*\d/);
    }
  });

  it('maps the IEMM Kế hoạch catalog entry to the Kế hoạch form schema', () => {
    expect(getTemplateById('iemm-08')?.schemaId).toBe('ke_hoach');
  });

  it('resolves IEMM specialized form catalog IDs without generic schema fallbacks', () => {
    const mappings = [
      {
        templateId: 'iemm-09',
        schemaId: 'chuong_trinh_cong_tac',
        distinguishingFields: ['THOI_GIAN', 'DON_VI_CHU_TRI'],
      },
      {
        templateId: 'iemm-11',
        schemaId: 'giay_gioi_thieu',
        distinguishingFields: ['NGAY_KET_THUC'],
      },
      {
        templateId: 'iemm-13',
        schemaId: 'ban_cam_ket',
        distinguishingFields: ['HO_TEN_NGUOI_CAM_KET', 'HO_TEN_NGUOI_XAC_NHAN'],
      },
    ] as const;

    for (const { templateId, schemaId, distinguishingFields } of mappings) {
      const template = CATALOG.find((candidate) => candidate.id === templateId);
      expect(template?.id).toBe(templateId);
      expect(template?.schemaId).toBe(schemaId);
      expect(['bao_cao', 'cong_van']).not.toContain(template?.schemaId);

      const schema = getFormSchema(template?.schemaId ?? '');
      expect(schema?.id).toBe(schemaId);
      for (const fieldId of distinguishingFields) {
        expect(schema?.fields.some((field) => field.id === fieldId)).toBe(true);
      }
    }
  });

  it('returns only generated verified candidates by ID', () => {
    for (const template of ADMINISTRATIVE_TEMPLATES) {
      const actual = getTemplateById(template.id);
      if (template.verification.status === 'verified') {
        expect(actual).toBe(template);
      } else {
        expect(actual).toBeUndefined();
      }
    }
    expect(getTemplateById('non_existent_xyz')).toBeUndefined();
  });

  it('limits category and organization lookups to generated verified records', () => {
    const results = [
      ...getTemplatesByCategory('cong_van'),
      ...getTemplatesByCategory('quyet_dinh'),
      ...getTemplatesByCategory('all'),
      ...getTemplatesByOrganization('IEMM'),
      ...getTemplatesByOrganization('TVCI'),
      ...getTemplatesByOrganization('all'),
    ];
    expect(results.every((template) => template.verification.status === 'verified')).toBe(true);
    expect(getTemplatesByCategory('all')).toHaveLength(20);
    expect(getTemplatesByOrganization('all')).toHaveLength(20);
  });

  it('normalizes Vietnamese search text and never returns an unverified catalog record', () => {
    expect(normalizeVietnamese('Công văn')).toBe('cong van');
    expect(normalizeVietnamese('Quyết định')).toBe('quyet dinh');
    expect(normalizeVietnamese('ĐẢNG BỘ')).toBe('dang bo');
    expect(searchTemplates('cong van').some((template) => template.id === 'tvci-cv')).toBe(true);
    expect(searchTemplates('iemm-01').map((template) => template.id)).toContain('iemm-01');
    expect(searchTemplates('nghi phep', { organization: 'IEMM', category: 'bieu_mau_noi_bo' })
      .every((template) => template.verification.status === 'verified')).toBe(true);
  });
});
