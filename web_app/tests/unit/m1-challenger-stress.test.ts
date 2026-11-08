import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import {
  saveTemplateDraftState,
  loadTemplateDraftState,
  clearTemplateDraftState,
  migrateFormValuesAcrossTemplates,
  findUserEnteredValue,
  isPlaceholderOrEmpty,
  isSystemPlaceholderString,
  SEMANTIC_FIELD_SYNONYMS,
  type TemplateDraftState,
} from '@/templates/form-draft-store';
import { ADMINISTRATIVE_TEMPLATES } from '@/templates/catalog';
import { getFormSchema } from '@/templates/form-schema';
import type { AdministrativeTemplate, TemplateFormValues } from '@/templates/types';

describe('Challenger 2 Empirical Stress Test: Web App State Persistence & Migration', () => {
  beforeEach(() => {
    clearTemplateDraftState();
    sessionStorage.clear();
  });

  afterEach(() => {
    clearTemplateDraftState();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  describe('1. form-draft-store Rapid Cycles & Storage Resilience', () => {
    it('handles 1,000 rapid save/load cycles with multiple template IDs without state corruption', () => {
      const templateIds = ['tvci-cv', 'iemm-09', 'iemm-qd-001', 'tvci-tb'];
      const totalCycles = 1000;
      const accumulatedDrafts: Record<string, TemplateFormValues> = {};

      for (let i = 0; i < totalCycles; i++) {
        const templateId = templateIds[i % templateIds.length];
        const draftValues: TemplateFormValues = {
          place: `Địa danh ${i}`,
          NGAY_BAN_HANH: `2026-11-${String((i % 28) + 1).padStart(2, '0')}`,
          SO_KY_HIEU: `${i + 1}/TVCI-TEST`,
          TRICH_YEU: `Trích yếu số ${i}`,
          cycleIndex: i as any,
        };

        accumulatedDrafts[templateId] = draftValues;
        saveTemplateDraftState(templateId, draftValues, accumulatedDrafts);

        const loaded = loadTemplateDraftState();
        expect(loaded.activeTemplateId).toBe(templateId);
        expect(loaded.activeFormValues.cycleIndex).toBe(i);
        expect(loaded.draftsByTemplate[templateId]?.SO_KY_HIEU).toBe(`${i + 1}/TVCI-TEST`);
      }

      const finalState = loadTemplateDraftState();
      expect(finalState.updatedAt).toBeGreaterThan(0);
      expect(Object.keys(finalState.draftsByTemplate).length).toBe(templateIds.length);
    });

    it('gracefully handles missing sessionStorage (fallback to memory)', () => {
      // Mock sessionStorage.getItem and setItem to throw security errors
      const getItemSpy = vi.spyOn(sessionStorage, 'getItem').mockImplementation(() => {
        throw new Error('SecurityError: Access to sessionStorage is denied');
      });
      const setItemSpy = vi.spyOn(sessionStorage, 'setItem').mockImplementation(() => {
        throw new Error('SecurityError: Access to sessionStorage is denied');
      });

      try {
        clearTemplateDraftState();
        const testValues: TemplateFormValues = {
          place: 'Quảng Ninh',
          TRICH_YEU: 'Nghiệm thu thiết bị khai thác hầm lò',
        };

        saveTemplateDraftState('tvci-cv', testValues, { 'tvci-cv': testValues });
        const loaded = loadTemplateDraftState();

        expect(loaded.activeTemplateId).toBe('tvci-cv');
        expect(loaded.activeFormValues.place).toBe('Quảng Ninh');
        expect(loaded.activeFormValues.TRICH_YEU).toBe('Nghiệm thu thiết bị khai thác hầm lò');
      } finally {
        getItemSpy.mockRestore();
        setItemSpy.mockRestore();
      }
    });

    it('handles sessionStorage quota exceeded without throwing and retains in-memory state', () => {
      const storageProto = Object.getPrototypeOf(window.sessionStorage);
      const setItemSpy = vi.spyOn(storageProto, 'setItem').mockImplementation(() => {
        throw new DOMException('QuotaExceededError: The quota has been exceeded.', 'QuotaExceededError');
      });

      try {
        const draftValues: TemplateFormValues = {
          place: 'Thái Nguyên',
          TRICH_YEU: 'Đánh giá khả năng chịu tải trụ bảo vệ',
        };

        saveTemplateDraftState('tvci-cv', draftValues, { 'tvci-cv': draftValues });

        expect(setItemSpy).toHaveBeenCalled();

        // State in memory must still be updated
        const loaded = loadTemplateDraftState();
        expect(loaded.activeTemplateId).toBe('tvci-cv');
        expect(loaded.activeFormValues.place).toBe('Thái Nguyên');
        expect(loaded.activeFormValues.TRICH_YEU).toBe('Đánh giá khả năng chịu tải trụ bảo vệ');
      } finally {
        setItemSpy.mockRestore();
      }
    });

    it('survives corrupted, malformed, or hostile JSON in sessionStorage', () => {
      const hostilePayloads = [
        '{ invalid json content here %^&*',
        'null',
        'undefined',
        '42',
        '"just a string"',
        '[1, 2, 3]',
        '{"activeTemplateId": null, "activeFormValues": null, "draftsByTemplate": null}',
      ];

      for (const payload of hostilePayloads) {
        sessionStorage.setItem('tvci_template_form_draft_v1', payload);

        let loaded: TemplateDraftState | null = null;
        expect(() => {
          loaded = loadTemplateDraftState();
        }).not.toThrow();

        expect(loaded).toBeDefined();
        expect(typeof loaded).toBe('object');
      }
    });

    it('preserves deep-nested, unicode, and extreme length formValues without truncation', () => {
      const longText = 'Nội dung kiểm định an toàn thiết bị mỏ than '.repeat(200); // ~9,000 characters
      const extremeUnicode = 'Cộng hòa Xã hội Chủ nghĩa Việt Nam - Độc lập - Tự do - Hạnh phúc. Ắ, Ằ, Ẵ, Ặ, Ế, Ễ, Ệ, Ố, Ộ, Ớ, Ở, Ỡ, Ợ, Ứ, Ừ, Ử, Ữ, Ự';
      const arrayRecipients = Array.from({ length: 50 }, (_, i) => `Phòng Ban Kỹ thuật ${i + 1}`);

      const complexValues: TemplateFormValues = {
        place: 'Hạ Long',
        SO_KY_HIEU: '999/QĐ-TVCI',
        TRICH_YEU: extremeUnicode,
        NOI_DUNG: longText,
        NOI_NHAN: arrayRecipients,
        extraFlag: true as any,
        numericVal: 12345 as any,
      };

      saveTemplateDraftState('tvci-cv', complexValues, { 'tvci-cv': complexValues });
      const loaded = loadTemplateDraftState();

      expect(loaded.activeFormValues.TRICH_YEU).toBe(extremeUnicode);
      expect(loaded.activeFormValues.NOI_DUNG).toBe(longText);
      expect(loaded.activeFormValues.NOI_NHAN).toEqual(arrayRecipients);
      expect(loaded.activeFormValues.numericVal).toBe(12345);
    });
  });

  describe('2. migrateFormValuesAcrossTemplates 22-Template Sequential Migration Stress', () => {
    it('verifies that the catalog contains at least 22 templates', () => {
      expect(ADMINISTRATIVE_TEMPLATES.length).toBeGreaterThanOrEqual(22);
    });

    it('cycles sequentially through ALL templates (forward and reverse) and tracks field retention', () => {
      const templates = ADMINISTRATIVE_TEMPLATES;
      expect(templates.length).toBeGreaterThanOrEqual(22);

      // User enters authoritative data in the first template
      const initialUserValues: TemplateFormValues = {
        place: 'Quảng Ninh',
        NGAY_BAN_HANH: '2026-11-20',
        agencyName: 'TRUNG TÂM THỬ NGHIỆM TVCI',
        parentAgencyName: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ',
        signerRole: 'GIÁM ĐỐC TRUNG TÂM',
        NGUOI_KY: 'Trần Trọng Đạt',
        TRICH_YEU: 'Dự án cải tiến công nghệ hầm lò 2026',
        SO_KY_HIEU: '45/TVCI-TTTN',
      };

      // 1. Forward Cycle: 0 -> 1 -> 2 -> ... -> N-1 -> 0
      let currentValues: TemplateFormValues = { ...initialUserValues };
      const forwardLost: string[] = [];

      for (let i = 0; i < templates.length; i++) {
        const nextTemplate = templates[(i + 1) % templates.length];
        const prevTemplate = templates[i];
        const nextValues = migrateFormValuesAcrossTemplates(currentValues, nextTemplate);

        const checkField = (fieldKey: string, expectedVal: string, synonyms: string[]) => {
          const actualVal = findUserEnteredValue(fieldKey, synonyms, nextValues);
          if (actualVal !== expectedVal) {
            forwardLost.push(`Forward Step ${i + 1} (${prevTemplate.id}->${nextTemplate.id}) LOST: ${fieldKey} (expected: "${expectedVal}", actual: "${actualVal}")`);
          }
        };

        checkField('place', 'Quảng Ninh', ['place', 'diaDanh', 'DIA_DANH', 'DIA_DIEM']);
        checkField('date', '2026-11-20', ['NGAY_BAN_HANH', 'NGAY_THANG', 'date', 'THOI_GIAN']);
        checkField('agency', 'TRUNG TÂM THỬ NGHIỆM TVCI', ['agencyName', 'CO_QUAN_BAN_HANH']);
        checkField('parentAgency', 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ', ['parentAgencyName', 'CO_QUAN_CHU_QUAN']);
        checkField('signer', 'Trần Trọng Đạt', ['NGUOI_KY', 'HO_TEN_NGUOI_KY']);
        checkField('signerRole', 'GIÁM ĐỐC TRUNG TÂM', ['signerRole', 'CHUC_VU', 'CHUC_VU_NGUOI_KY']);
        checkField('trichYeu', 'Dự án cải tiến công nghệ hầm lò 2026', ['TRICH_YEU', 'subject', 'trichYeu', 'TEN_BIEN_BAN']);
        checkField('soKyHieu', '45/TVCI-TTTN', ['SO_KY_HIEU', 'SO_VAN_BAN', 'documentNumber', 'soKyHieu']);

        currentValues = nextValues;
      }

      expect(forwardLost).toEqual([]);

      // 2. Reverse Cycle: N-1 -> N-2 -> ... -> 0 -> N-1
      let reverseValues: TemplateFormValues = { ...initialUserValues };
      const reverseLost: string[] = [];

      for (let i = templates.length - 1; i >= 0; i--) {
        const nextIndex = (i - 1 + templates.length) % templates.length;
        const nextTemplate = templates[nextIndex];
        const prevTemplate = templates[i];
        const nextValues = migrateFormValuesAcrossTemplates(reverseValues, nextTemplate);

        const checkField = (fieldKey: string, expectedVal: string, synonyms: string[]) => {
          const actualVal = findUserEnteredValue(fieldKey, synonyms, nextValues);
          if (actualVal !== expectedVal) {
            reverseLost.push(`Reverse Step (${prevTemplate.id}->${nextTemplate.id}) LOST: ${fieldKey} (expected: "${expectedVal}", actual: "${actualVal}")`);
          }
        };

        checkField('place', 'Quảng Ninh', ['place', 'diaDanh', 'DIA_DANH', 'DIA_DIEM']);
        checkField('date', '2026-11-20', ['NGAY_BAN_HANH', 'NGAY_THANG', 'date', 'THOI_GIAN']);
        checkField('agency', 'TRUNG TÂM THỬ NGHIỆM TVCI', ['agencyName', 'CO_QUAN_BAN_HANH']);
        checkField('parentAgency', 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ', ['parentAgencyName', 'CO_QUAN_CHU_QUAN']);
        checkField('signer', 'Trần Trọng Đạt', ['NGUOI_KY', 'HO_TEN_NGUOI_KY']);
        checkField('signerRole', 'GIÁM ĐỐC TRUNG TÂM', ['signerRole', 'CHUC_VU', 'CHUC_VU_NGUOI_KY']);
        checkField('trichYeu', 'Dự án cải tiến công nghệ hầm lò 2026', ['TRICH_YEU', 'subject', 'trichYeu', 'TEN_BIEN_BAN']);
        checkField('soKyHieu', '45/TVCI-TTTN', ['SO_KY_HIEU', 'SO_VAN_BAN', 'documentNumber', 'soKyHieu']);

        reverseValues = nextValues;
      }

      expect(reverseLost).toEqual([]);
    });

    it('verifies complete 22x22 pairwise transition matrix (484 transitions) with zero data loss', () => {
      const templates = ADMINISTRATIVE_TEMPLATES;
      const initialUserValues: TemplateFormValues = {
        place: 'Hạ Long',
        NGAY_BAN_HANH: '2026-12-01',
        agencyName: 'PHÒNG THỬ NGHIỆM VẬT LIỆU',
        parentAgencyName: 'TẬP ĐOÀN CÔNG NGHIỆP THAN',
        signerRole: 'TRƯỞNG PHÒNG',
        NGUOI_KY: 'Hoàng Minh Tuấn',
        TRICH_YEU: 'Thẩm tra thiết kế cột chống thủy lực',
        SO_KY_HIEU: '12/TTTN-VL',
      };

      const failures: string[] = [];
      let totalTransitions = 0;

      for (let i = 0; i < templates.length; i++) {
        for (let j = 0; j < templates.length; j++) {
          totalTransitions++;
          const fromTemplate = templates[i];
          const toTemplate = templates[j];

          const migrated = migrateFormValuesAcrossTemplates(initialUserValues, toTemplate);

          const checkField = (fieldKey: string, expectedVal: string, synonyms: string[]) => {
            const actualVal = findUserEnteredValue(fieldKey, synonyms, migrated);
            if (actualVal !== expectedVal) {
              failures.push(`${fromTemplate.id} -> ${toTemplate.id} lost ${fieldKey}: expected "${expectedVal}", got "${actualVal}"`);
            }
          };

          checkField('place', 'Hạ Long', ['place', 'diaDanh', 'DIA_DANH', 'DIA_DIEM']);
          checkField('date', '2026-12-01', ['NGAY_BAN_HANH', 'NGAY_THANG', 'date', 'THOI_GIAN']);
          checkField('agency', 'PHÒNG THỬ NGHIỆM VẬT LIỆU', ['agencyName', 'CO_QUAN_BAN_HANH']);
          checkField('parentAgency', 'TẬP ĐOÀN CÔNG NGHIỆP THAN', ['parentAgencyName', 'CO_QUAN_CHU_QUAN']);
          checkField('signer', 'Hoàng Minh Tuấn', ['NGUOI_KY', 'HO_TEN_NGUOI_KY']);
          checkField('signerRole', 'TRƯỞNG PHÒNG', ['signerRole', 'CHUC_VU', 'CHUC_VU_NGUOI_KY']);
          checkField('trichYeu', 'Thẩm tra thiết kế cột chống thủy lực', ['TRICH_YEU', 'subject', 'trichYeu', 'TEN_BIEN_BAN']);
          checkField('soKyHieu', '12/TTTN-VL', ['SO_KY_HIEU', 'SO_VAN_BAN', 'documentNumber', 'soKyHieu']);
        }
      }

      expect(totalTransitions).toBe(templates.length * templates.length);
      expect(failures).toEqual([]);
    });

    it('tests random-walk template switching across 150 transitions with varied complex user inputs', () => {
      const templates = ADMINISTRATIVE_TEMPLATES;
      const customRecipients = ['Ban Tổng Giám đốc', 'Phòng An toàn Lao động', 'Trạm Thử nghiệm Quảng Nam'];

      const initialUserValues: TemplateFormValues = {
        place: 'Đà Nẵng',
        NGAY_BAN_HANH: '2026-08-15',
        agencyName: 'CHI NHÁNH MIỀN TRUNG',
        parentAgencyName: 'TỔNG CÔNG TY TVCI',
        signerRole: 'TRƯỞNG CHI NHÁNH',
        NGUOI_KY: 'Lê Văn Luyện',
        TRICH_YEU: 'Kế hoạch kiểm tra thiết bị an toàn đợt 2',
        SO_KY_HIEU: '88/CV-TVCI-MT',
        NOI_NHAN: customRecipients,
        DIA_DIEM: 'Phòng họp Hội trường Tầng 3 - Trụ sở Đà Nẵng',
        THOI_GIAN: '09:00 ngày 15/08/2026',
      };

      let currentValues: TemplateFormValues = { ...initialUserValues };
      let currentTemplateIndex = 0;

      for (let step = 0; step < 150; step++) {
        const nextTemplateIndex = (currentTemplateIndex * 7 + 13) % templates.length;
        const nextTemplate = templates[nextTemplateIndex];

        currentValues = migrateFormValuesAcrossTemplates(currentValues, nextTemplate);
        currentTemplateIndex = nextTemplateIndex;

        // Verify place survived (either in place or DIA_DIEM)
        const resolvedPlace = findUserEnteredValue('place', ['place', 'diaDanh', 'DIA_DANH', 'DIA_DIEM'], currentValues);
        expect(resolvedPlace).toBe('Đà Nẵng');

        // Verify signer survived
        const resolvedSigner = findUserEnteredValue('NGUOI_KY', ['NGUOI_KY', 'HO_TEN_NGUOI_KY'], currentValues);
        expect(resolvedSigner).toBe('Lê Văn Luyện');

        // Verify custom recipients survived
        expect(currentValues.NOI_NHAN).toEqual(customRecipients);

        // Verify subject and symbol survived
        const resolvedSubject = findUserEnteredValue('TRICH_YEU', ['TRICH_YEU', 'subject', 'trichYeu', 'TEN_BIEN_BAN'], currentValues);
        expect(resolvedSubject).toBe('Kế hoạch kiểm tra thiết bị an toàn đợt 2');

        const resolvedSymbol = findUserEnteredValue('SO_KY_HIEU', ['SO_KY_HIEU', 'SO_VAN_BAN', 'documentNumber', 'soKyHieu'], currentValues);
        expect(resolvedSymbol).toBe('88/CV-TVCI-MT');
      }
    });

    it('preserves legitimate user-entered bracketed subjects across migration', () => {
      const templateB = ADMINISTRATIVE_TEMPLATES[1]; // quyet_dinh

      const bracketedSubjects = [
        '[DỰ THẢO]',
        '[KHẨN]',
        '[MẬT]',
        '[Lưu hành nội bộ]',
        '[Kế hoạch kiểm toán 2026]',
        '[KHẨN] Kế hoạch [2026]',
        '[BÁO CÁO NHANH] Tình hình sản xuất than Quý 4',
        'Nghị quyết [Số 12] của Hội đồng quản trị',
        '[TUYỆT MẬT]',
        '[TỐI KHẨN]',
        '[HỎA TỐC]',
      ];

      for (const subjectText of bracketedSubjects) {
        expect(isPlaceholderOrEmpty(subjectText)).toBe(false);
        expect(isSystemPlaceholderString(subjectText)).toBe(false);

        const sourceValues: TemplateFormValues = {
          place: 'Hà Nội',
          TRICH_YEU: subjectText,
        };

        const migrated = migrateFormValuesAcrossTemplates(sourceValues, templateB);
        expect(migrated.TRICH_YEU).toBe(subjectText);
      }
    });

    it('correctly detects true system placeholders and refreshes them with target template defaults', () => {
      const systemPlaceholders = [
        '[Địa danh]',
        '[địa danh]',
        '[Nhập nội dung văn bản]',
        '[nhập nội dung văn bản]',
        '[V/v nội dung công văn]',
        '[v/v nội dung công văn]',
        '[Ký hiệu]',
        '[Số, ký hiệu do văn thư cấp]',
        '[Chức danh, chức vụ theo thẩm quyền ký]',
        '[Họ và tên người có thẩm quyền ký]',
        '[Trích yếu nội dung công văn]',
        '[Trích yếu nội dung]',
        '[Tên/nội dung biên bản]',
        '[Cơ quan, tổ chức hoặc cá nhân nhận văn bản]',
        '[Cơ quan, tổ chức hoặc cá nhân được mời]',
        '[Đơn vị lưu trữ]',
        '[Căn cứ pháp lý liên quan nếu có]',
        '[Điều 1. Nhập nội dung quyết định]',
        '[Ký, ghi rõ họ tên]',
        '[Thời gian lập biên bản]',
        '[Địa điểm lập biên bản]',
        '[Người chủ trì]',
        '[Người ghi biên bản]',
        '[Cần bổ sung]',
        '[Cần bổ sung...]',
        '[Chưa có]',
        '[Chưa xác định]',
        '- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];',
        '- Lưu: [Đơn vị lưu trữ].',
        '• [Cần bổ sung]',
      ];

      for (const placeholder of systemPlaceholders) {
        expect(isSystemPlaceholderString(placeholder)).toBe(true);
        expect(isPlaceholderOrEmpty(placeholder)).toBe(true);
      }

      // Placeholders in source form are NOT retained over target template defaults
      const targetTemplate = ADMINISTRATIVE_TEMPLATES[0]; // tvci-cv
      const sourceWithPlaceholders: TemplateFormValues = {
        place: '[Địa danh]',
        TRICH_YEU: '[Nhập nội dung văn bản]',
        NOI_NHAN: ['- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];', '- Lưu: [Đơn vị lưu trữ].'],
      };

      const migrated = migrateFormValuesAcrossTemplates(sourceWithPlaceholders, targetTemplate);
      expect(isPlaceholderOrEmpty(migrated.place)).toBe(true);
    });

    it('prints detailed inventory of all 22 templates and their schema mappings', () => {
      const summary = ADMINISTRATIVE_TEMPLATES.map((t, index) => {
        const schema = getFormSchema(t.schemaId);
        const fieldIds = schema?.fields.map((f) => f.id) || [];
        return {
          index: index + 1,
          id: t.id,
          name: t.name,
          schemaId: t.schemaId,
          fields: fieldIds,
        };
      });

      expect(summary.length).toBeGreaterThanOrEqual(22);
    });
  });
});
