import { describe, it, expect, vi } from 'vitest';
import {
  renderTemplateToTiptapDoc,
  renderTemplateToEditor,
  fillTemplateFieldsInDoc,
  applyTemplateFieldsToEditor,
  replacePlaceholdersInText,
  sanitizeMultilineInput,
} from '@/templates/engine';
import { ADMINISTRATIVE_TEMPLATES } from '@/templates';
import type { JSONContent } from '@tiptap/core';

function collectText(node: JSONContent): string {
  if (node.type === 'text') return node.text || '';
  return (node.content || []).map(collectText).join(' ').replace(/\s+/g, ' ').trim();
}

function collectParagraphText(node: JSONContent): string[] {
  if (node.type === 'paragraph') return [collectText(node)];
  return (node.content || []).flatMap(collectParagraphText);
}

describe('Unit: 2-Tier Template Engine', () => {
  describe('Tier 1: Full Document AST Generation', () => {
    it('renders the generated verified TVCI Công văn', () => {
      expect(renderTemplateToTiptapDoc('tvci-cv', { SO_KY_HIEU: '102/TVCI-VP' }).type).toBe('doc');
    });

    it('renders the generated verified TKV Quyết định', () => {
      expect(renderTemplateToTiptapDoc('tkv-qd', { SO_KY_HIEU: '99/QĐ-TKV' }).type).toBe('doc');
    });

    it('renders canonical locality and NGAY_THANG values into the administrative header', () => {
      const template = ADMINISTRATIVE_TEMPLATES.find(
        (item) => item.schemaId === 'chuong_trinh_cong_tac',
      )!;
      const doc = renderTemplateToTiptapDoc(template, {
        DIA_DANH: 'Đà Nẵng',
        NGAY_THANG: '2026-10-15',
      });

      expect(collectText(doc)).toContain('Đà Nẵng, ngày 15 tháng 10 năm 2026');
    });

    it('applies generated verified templates through the editor alias', () => {
      expect(renderTemplateToEditor('tvci-cv', { SO_KY_HIEU: '55/TVCI' }).type).toBe('doc');
    });

    it('generates separate absolute widths for agency, motto, and subject rules', () => {
      const doc = renderTemplateToTiptapDoc('tkv-qd', { TRICH_YEU: 'V/v kiểm tra công tác chuyên môn' });
      const rules: JSONContent[] = [];
      const visit = (node: JSONContent) => {
        if (node.type === 'adminRule') rules.push(node);
        for (const child of node.content || []) visit(child);
      };
      visit(doc);

      expect(rules.map((rule) => rule.attrs?.kind)).toEqual(['AGENCY', 'MOTTO', 'ABSTRACT']);
      expect(rules.every((rule) => Number.isFinite(rule.attrs?.widthPt))).toBe(true);
      expect(rules[0].attrs?.widthPt).toBeLessThan(rules[1].attrs?.widthPt);
      expect(rules[2].attrs?.widthPt).toBeLessThan(rules[1].attrs?.widthPt);
      expect(rules.some((rule) => 'widthPercent' in (rule.attrs || {}))).toBe(false);
    });

    it('renders Công văn trích yếu under the number without a CÔNG VĂN title', () => {
      const doc = renderTemplateToTiptapDoc('tvci-cv', {
        SO_KY_HIEU: '07/TVCI-VP',
        TRICH_YEU: 'kiểm định thiết bị',
        NGAY_BAN_HANH: '2026-10-14',
        place: 'Hà Nội',
        KINH_GUI: 'Các đơn vị liên quan',
        NOI_DUNG: 'Nội dung công văn do người dùng cung cấp.',
      });
      const leftHeaderCell = doc.content![0].content![0].content![0];
      const leftHeaderParagraphs = collectParagraphText(leftHeaderCell);
      const output = collectText(doc);

      expect(leftHeaderParagraphs).toContain('Số: 07/TVCI-VP');
      expect(leftHeaderParagraphs).toContain('V/v kiểm định thiết bị');
      expect(leftHeaderParagraphs.indexOf('V/v kiểm định thiết bị'))
        .toBe(leftHeaderParagraphs.indexOf('Số: 07/TVCI-VP') + 1);
      expect(output).not.toMatch(/\bCÔNG VĂN\b/);
      expect(output).toContain('Kính gửi: Các đơn vị liên quan');
    });

    it('renders a Quyết định title and supplied trích yếu without adding Kính gửi', () => {
      const doc = renderTemplateToTiptapDoc('tkv-qd', {
        TRICH_YEU: 'Về việc phê duyệt phương án',
        KINH_GUI: 'Ban Lãnh đạo Tập đoàn',
        CAN_CU: ['Căn cứ văn bản đã được đơn vị xác minh;'],
        QUYET_DINH_DIEU: ['Điều 1. Nội dung do người dùng cung cấp.'],
      });
      const output = collectText(doc);

      expect(output).toContain('QUYẾT ĐỊNH');
      expect(output).toContain('Về việc phê duyệt phương án');
      expect(output).not.toContain('Kính gửi:');
      expect(output).not.toContain('Căn cứ Điều lệ tổ chức và hoạt động');
    });

    it('renders a Thông báo abstract without Công văn V/v or Kính gửi conventions', () => {
      const doc = renderTemplateToTiptapDoc('tvci-tb', {
        TRICH_YEU: 'Lịch bảo trì hệ thống',
        DOI_TUONG_NHAN: 'Toàn thể cán bộ',
        KINH_GUI: 'Toàn thể cán bộ',
        NOI_DUNG: 'Thông tin bảo trì do người dùng nhập.',
      });
      const output = collectText(doc);

      expect(output).toContain('THÔNG BÁO');
      expect(output).toContain('Lịch bảo trì hệ thống');
      expect(output).not.toContain('V/v Lịch bảo trì hệ thống');
      expect(output).not.toContain('Kính gửi:');
      expect(output).toContain('Thông tin bảo trì do người dùng nhập.');
    });

    it('uses Báo cáo-specific fields and optional addressee without sample report claims', () => {
      const doc = renderTemplateToTiptapDoc('iemm-07', {
        TRICH_YEU: 'Kết quả thực hiện tháng 10',
        KINH_GUI: 'Ban Giám đốc Viện',
        KET_QUA: 'Kết quả đã được người lập báo cáo xác nhận.',
        KIEN_NGHI: 'Kiến nghị do người lập báo cáo cung cấp.',
      });
      const output = collectText(doc);

      expect(output).toContain('BÁO CÁO');
      expect(output).toContain('Kết quả thực hiện tháng 10');
      expect(output).toContain('Kính gửi: Ban Giám đốc Viện');
      expect(output).toContain('Kết quả đã được người lập báo cáo xác nhận.');
      expect(output).toContain('Kiến nghị do người lập báo cáo cung cấp.');
      expect(output).not.toContain('52 lượt hệ thống tời trục');
    });

    it('renders Kế hoạch form sections instead of unrelated catalog prose', () => {
      const doc = renderTemplateToTiptapDoc('iemm-08', {
        TRICH_YEU: 'Kế hoạch triển khai',
        MUC_DICH_YEU_CAU: 'Mục tiêu do người dùng xác định.',
        NOI_DUNG_KE_HOACH: 'Các nhiệm vụ do người dùng xác định.',
        TIEN_DO: 'Tiến độ do người dùng xác định.',
        TO_CHUC_THUC_HIEN: 'Phân công do người dùng xác định.',
      });
      const output = collectText(doc);

      expect(output).toContain('KẾ HOẠCH');
      expect(output).toContain('Kế hoạch triển khai');
      expect(output).toContain('Mục tiêu do người dùng xác định.');
      expect(output).toContain('Các nhiệm vụ do người dùng xác định.');
      expect(output).toContain('Tiến độ do người dùng xác định.');
      expect(output).toContain('Phân công do người dùng xác định.');
      expect(output).not.toContain('100% các thiết bị');
      expect(output).not.toContain('Kính gửi:');
    });

    it('keeps missing issue metadata and signer identity as visible placeholders', () => {
      const doc = renderTemplateToTiptapDoc('tvci-cv');
      const output = collectText(doc);
      const paragraphTexts = collectParagraphText(doc);

      expect(output).toContain('[Số, ký hiệu do Văn thư cấp]');
      expect(output).toContain('[Địa danh], ngày');
      expect(output).toContain('[Họ và tên người có thẩm quyền ký]');
      expect(output).not.toContain('102/TVCI-VP');
      expect(output).not.toContain('Phạm Hồng Thái');
      expect(paragraphTexts.every((text) => text.trim().length > 0)).toBe(true);
    });

    it('throws error when template ID is not found in system', () => {
      expect(() => renderTemplateToTiptapDoc('unknown_xyz')).toThrow(
        'Mẫu biểu không tồn tại trong hệ thống: unknown_xyz'
      );
    });
  });

  describe('Tier 2: In-Place Dynamic Field Fill & Node Walk', () => {
    it('updates header document number and date without altering custom body text', () => {
      // Build a base doc with user custom content
      const baseDoc: JSONContent = {
        type: 'doc',
        content: [
          {
            type: 'table',
            attrs: { tableType: 'admin-header' },
            content: [
              {
                type: 'tableRow',
                content: [
                  {
                    type: 'tableCell',
                    attrs: { cellType: 'header-left' },
                    content: [
                      {
                        type: 'paragraph',
                        content: [{ type: 'text', text: 'Số: 10/OLD-NUM' }],
                      },
                    ],
                  },
                  {
                    type: 'tableCell',
                    attrs: { cellType: 'header-right' },
                    content: [
                      {
                        type: 'paragraph',
                        content: [{ type: 'text', text: 'Hà Nội, ngày 01 tháng 01 năm 2026' }],
                      },
                    ],
                  },
                ],
              },
            ],
          },
          {
            type: 'paragraph',
            attrs: { textAlign: 'justify' },
            content: [{ type: 'text', text: 'Nội dung quan trọng do người dùng tự tay soạn thảo.' }],
          },
          {
            type: 'table',
            attrs: { tableType: 'admin-footer' },
            content: [
              {
                type: 'tableRow',
                content: [
                  {
                    type: 'tableCell',
                    attrs: { cellType: 'footer-recipients' },
                    content: [{ type: 'paragraph', content: [{ type: 'text', text: '- Như trên;' }] }],
                  },
                  {
                    type: 'tableCell',
                    attrs: { cellType: 'footer-signer' },
                    content: [
                      { type: 'paragraph', content: [{ type: 'text', text: 'PHÓ GIÁM ĐỐC' }] },
                      { type: 'paragraph', content: [{ type: 'text', text: ' ' }] },
                      { type: 'paragraph', content: [{ type: 'text', text: 'Trần Văn C' }] },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      };

      const newValues = {
        SO_KY_HIEU: '999/NEW-NUM',
        NGAY_BAN_HANH: '2026-09-29',
        signerRole: 'GIÁM ĐỐC TRUNG TÂM',
        NGUOI_KY: 'Lê Văn Mới',
      };

      const { doc: updatedDoc, report } = fillTemplateFieldsInDoc(baseDoc, newValues);

      // Verify header updated
      const updatedLeftCell = updatedDoc.content![0].content![0].content![0];
      expect(JSON.stringify(updatedLeftCell)).toContain('999/NEW-NUM');
      expect(JSON.stringify(updatedLeftCell)).not.toContain('10/OLD-NUM');

      // Verify date updated
      const updatedRightCell = updatedDoc.content![0].content![0].content![1];
      expect(JSON.stringify(updatedRightCell)).toContain('ngày 29 tháng 9 năm 2026');

      // Verify user's custom body paragraph PRESERVED intact
      const bodyPara = updatedDoc.content![1];
      expect(bodyPara.content![0].text).toBe('Nội dung quan trọng do người dùng tự tay soạn thảo.');

      // Verify signer updated
      const signerCell = updatedDoc.content![2].content![0].content![1];
      expect(JSON.stringify(signerCell)).toContain('GIÁM ĐỐC TRUNG TÂM');
      expect(JSON.stringify(signerCell)).toContain('Lê Văn Mới');

      expect(report.updatedFields).toContain('SO_KY_HIEU');
      expect(report.updatedFields).toContain('NGAY_BAN_HANH');
    });

    it('updates TRICH_YEU independently in header-left when SO_KY_HIEU is omitted', () => {
      const baseDoc: JSONContent = {
        type: 'doc',
        content: [
          {
            type: 'table',
            attrs: { tableType: 'admin-header' },
            content: [
              {
                type: 'tableRow',
                content: [
                  {
                    type: 'tableCell',
                    attrs: { cellType: 'header-left' },
                    content: [
                      {
                        type: 'paragraph',
                        content: [{ type: 'text', text: 'Số: 10/OLD-NUM' }],
                      },
                      {
                        type: 'paragraph',
                        content: [{ type: 'text', text: 'V/v nội dung cũ' }],
                      },
                    ],
                  },
                  {
                    type: 'tableCell',
                    attrs: { cellType: 'header-right' },
                    content: [
                      {
                        type: 'paragraph',
                        content: [{ type: 'text', text: 'Hà Nội, ngày 01 tháng 01 năm 2026' }],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      };

      const { doc: updatedDoc, report } = fillTemplateFieldsInDoc(baseDoc, {
        TRICH_YEU: 'thử nghiệm an toàn thiết bị mỏ mới',
      });

      const leftCell = updatedDoc.content![0].content![0].content![0];
      // Doc number should remain unchanged
      expect(JSON.stringify(leftCell)).toContain('10/OLD-NUM');
      // Subject should be updated with V/v prefix and italic mark
      expect(JSON.stringify(leftCell)).toContain('V/v thử nghiệm an toàn thiết bị mỏ mới');
      expect(report.updatedFields).toContain('TRICH_YEU');
      expect(report.updatedFields).not.toContain('SO_KY_HIEU');
    });

    it('replaces regex fallback placeholders ({{TAG}} and [TAG]) inside text nodes', () => {
      const docWithPlaceholders: JSONContent = {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Kính gửi: {{KINH_GUI}}, theo công văn số [SO_KY_HIEU] về việc [TRICH_YEU].',
              },
            ],
          },
        ],
      };

      const { doc: updatedDoc, report } = fillTemplateFieldsInDoc(docWithPlaceholders, {
        KINH_GUI: 'Ban Lãnh đạo Tập đoàn',
        SO_KY_HIEU: '102/TVCI',
        TRICH_YEU: 'kiểm định tời trục',
      });

      const textNode = updatedDoc.content![0].content![0];
      expect(textNode.text).toBe(
        'Kính gửi: Ban Lãnh đạo Tập đoàn, theo công văn số 102/TVCI về việc kiểm định tời trục.'
      );
      expect(report.replacedPlaceholders).toBe(1);
    });

    it('retains unfilled placeholders gracefully and records them in report', () => {
      const docWithLeftovers: JSONContent = {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Văn bản số {{SO_KY_HIEU}}, chú thích: {{GHI_CHU_CHUA_CO}}.',
              },
            ],
          },
        ],
      };

      const { doc: updatedDoc, report } = fillTemplateFieldsInDoc(docWithLeftovers, {
        SO_KY_HIEU: '50/TVCI',
      });

      expect(updatedDoc.content![0].content![0].text).toBe(
        'Văn bản số 50/TVCI, chú thích: {{GHI_CHU_CHUA_CO}}.'
      );
      expect(report.unfilledPlaceholders).toContain('{{GHI_CHU_CHUA_CO}}');
    });

    it('applyTemplateFieldsToEditor dispatches content update on editor instance', () => {
      const setContentMock = vi.fn();
      const mockEditor = {
        getJSON: () => ({
          type: 'doc',
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: 'Số: [SO_KY_HIEU]' }],
            },
          ],
        }),
        commands: {
          setContent: setContentMock,
        },
      };

      const report = applyTemplateFieldsToEditor(mockEditor, { SO_KY_HIEU: '77/TVCI' });
      expect(setContentMock).toHaveBeenCalledTimes(1);
      expect(setContentMock.mock.calls[0][1]).toEqual({ emitUpdate: false });
      expect(report.replacedPlaceholders).toBe(1);
    });
  });

  describe('Helper Utilities', () => {
    it('replacePlaceholdersInText handles both {{TAG}} and [TAG]', () => {
      const text = 'Số: {{SO_KY_HIEU}} - Ký: [NGUOI_KY]';
      const res = replacePlaceholdersInText(text, {
        SO_KY_HIEU: '123/TVCI',
        NGUOI_KY: 'Nguyễn Văn An',
      });
      expect(res).toBe('Số: 123/TVCI - Ký: Nguyễn Văn An');
    });

    it('sanitizeMultilineInput splits, trims, and filters empty lines', () => {
      const raw = 'Dòng 1\r\n\r\nDòng 2\n  \nDòng 3  ';
      const lines = sanitizeMultilineInput(raw);
      expect(lines).toEqual(['Dòng 1', 'Dòng 2', 'Dòng 3']);

      expect(sanitizeMultilineInput(null)).toEqual([]);
      expect(sanitizeMultilineInput(['  A  ', '', ' B '])).toEqual(['A', 'B']);
    });
  });
});
