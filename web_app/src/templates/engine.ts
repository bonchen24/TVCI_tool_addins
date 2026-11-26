/**
 * TVCI Administrative Template Engine
 * 2-tier injection:
 *   Tier 1: Full Document Tiptap AST Generation (Header 40-60, Body, Footer 50-50)
 *   Tier 2: In-place Dynamic Field Injection & Regex Fallback Replacement
 * Conforms to Nghị định 30/2020/NĐ-CP & Enterprise Profiles (TVCI, IEMM, TKV, DANG).
 */

import type { JSONContent } from '@tiptap/core';
import type {
  AdministrativeTemplate,
  DynamicFillReport,
  TemplateFormValue,
  TemplateFormValues,
} from './types';
import { requireVerifiedTemplate } from './catalog';
import { formatAdministrativeDate, cleanDocumentNumber } from './form-validation';
import {
  ADMIN_EDITOR_CELL_HORIZONTAL_PADDING_PT,
  calculateAdminRuleWidthPt,
  DEFAULT_ADMIN_DOCUMENT_WIDTH_PT,
} from '@/formatting/admin-rules';

function textValue(value: TemplateFormValue): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function firstTextValue(values: TemplateFormValues, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = textValue(values[key]);
    if (value) return value;
  }
  return undefined;
}

type TemplateEditor = {
  getJSON(): unknown;
  commands?: { setContent(content: JSONContent, options?: { emitUpdate?: boolean }): unknown };
};

function isJsonContent(value: unknown): value is JSONContent {
  return typeof value === 'object' && value !== null && 'type' in value && typeof value.type === 'string';
}

/**
 * Splits multi-line textarea input or string array into clean non-empty paragraph strings.
 */
export function sanitizeMultilineInput(input: string | string[] | undefined | null): string[] {
  if (!input) return [];
  if (Array.isArray(input)) {
    return input.map((s) => String(s).trim()).filter((s) => s.length > 0);
  }
  return String(input)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/**
 * Replaces both {{TAG}} and [TAG] placeholders with corresponding values.
 * Gracefully retains any unfilled placeholders without throwing or wiping them.
 */
export function replacePlaceholdersInText(text: string, values: TemplateFormValues): string {
  if (!text) return '';
  let result = text;

  for (const [key, val] of Object.entries(values)) {
    if (val === undefined || val === null) continue;
    const strVal = Array.isArray(val) ? val.join('\n') : String(val);
    const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Replace {{KEY}}
    result = result.replace(new RegExp(`\\{\\{${escapedKey}\\}\\}`, 'g'), strVal);

    // Replace {KEY}
    result = result.replace(new RegExp(`\\{${escapedKey}\\}`, 'g'), strVal);

    // Replace [KEY]
    result = result.replace(new RegExp(`\\[${escapedKey}\\]`, 'g'), strVal);
  }

  return result;
}

// ----------------------------------------------------------------------------
// Helper Builders for Tiptap Administrative AST Nodes
// ----------------------------------------------------------------------------

function makeParagraph(
  text: string,
  attrs: {
    textAlign?: 'left' | 'center' | 'right' | 'justify';
    fontSize?: number;
    bold?: boolean;
    italic?: boolean;
    lineSpacing?: number;
    firstLineIndentMm?: number;
    spaceBefore?: number;
    spaceAfter?: number;
  } = {}
): JSONContent {
  const contentNode: JSONContent = { type: 'text', text };

  if (attrs.bold || attrs.italic) {
    contentNode.marks = [];
    if (attrs.bold) contentNode.marks.push({ type: 'bold' });
    if (attrs.italic) contentNode.marks.push({ type: 'italic' });
  }

  return {
    type: 'paragraph',
    attrs: {
      textAlign: attrs.textAlign || 'left',
      fontFamily: 'Times New Roman',
      fontSize: attrs.fontSize || 13,
      lineSpacing: attrs.lineSpacing || 1.2,
      spaceBefore: attrs.spaceBefore ?? 0,
      spaceAfter: attrs.spaceAfter ?? 0,
      firstLineIndentMm: attrs.firstLineIndentMm ?? 0,
    },
    content: text.length > 0 ? [contentNode] : [],
  };
}

function makeAdminRule(
  kind: 'AGENCY' | 'MOTTO' | 'ABSTRACT',
  referenceText: string,
  fontSizePt: number,
  maxWidthPt: number,
  bold = false
): JSONContent {
  return {
    type: 'adminRule',
    attrs: {
      kind,
      widthPt: calculateAdminRuleWidthPt(kind, referenceText, { fontSizePt, maxWidthPt, bold }),
    },
  };
}

function getAddresseeLabel(schemaId: string): string | undefined {
  switch (schemaId) {
    case 'cong_van':
    case 'to_trinh':
    case 'bao_cao':
      return 'Kính gửi';
    case 'thu_moi':
      return 'Kính mời';
    default:
      return undefined;
  }
}

function appendLabeledSection(
  target: JSONContent[],
  label: string,
  value: TemplateFormValue,
  placeholder: string
): void {
  const lines = sanitizeMultilineInput(value as string | string[] | undefined);
  if (lines.length === 0) lines.push(`[${placeholder}]`);

  target.push(
    makeParagraph(`${label}:`, {
      textAlign: 'left',
      fontSize: 13,
      bold: true,
      spaceBefore: 4,
      spaceAfter: 2,
    })
  );

  for (const line of lines) {
    target.push(
      makeParagraph(line, {
        textAlign: 'justify',
        fontSize: 13,
        lineSpacing: 1.2,
        firstLineIndentMm: 12.7,
        spaceBefore: 0,
        spaceAfter: 2,
      })
    );
  }
}

function appendBodyContent(
  target: JSONContent[],
  schemaId: string,
  values: TemplateFormValues
): void {
  if (schemaId === 'quyet_dinh') {
    const legalBases = sanitizeMultilineInput(values.CAN_CU || values.legalBases);
    const displayedBases = legalBases.length > 0 ? legalBases : ['[Căn cứ pháp lý liên quan nếu có]'];
    for (const base of displayedBases) {
      target.push(
        makeParagraph(replacePlaceholdersInText(base, values), {
          textAlign: 'justify',
          fontSize: 13,
          italic: true,
          lineSpacing: 1.2,
          firstLineIndentMm: 12.7,
          spaceBefore: 2,
          spaceAfter: 2,
        })
      );
    }

    target.push(
      makeParagraph('QUYẾT ĐỊNH:', {
        textAlign: 'center',
        fontSize: 13,
        bold: true,
        lineSpacing: 1.2,
        spaceBefore: 6,
        spaceAfter: 6,
      })
    );

    const clauses = sanitizeMultilineInput(values.QUYET_DINH_DIEU || values.decisionClauses);
    const displayedClauses = clauses.length > 0 ? clauses : ['[Điều 1. Nhập nội dung quyết định]'];
    for (const clause of displayedClauses) {
      target.push(
        makeParagraph(replacePlaceholdersInText(clause, values), {
          textAlign: 'justify',
          fontSize: 13,
          lineSpacing: 1.2,
          firstLineIndentMm: 12.7,
          spaceBefore: 2,
          spaceAfter: 4,
        })
      );
    }
    return;
  }

  if (schemaId === 'to_trinh') {
    const legalBases = sanitizeMultilineInput(values.CAN_CU || values.legalBases);
    for (const base of legalBases) {
      target.push(makeParagraph(replacePlaceholdersInText(base, values), { italic: true, textAlign: 'justify' }));
    }
    appendLabeledSection(target, 'Sự cần thiết', values.SU_CAN_THIET, 'Nhập sự cần thiết hoặc lý do trình');
    appendLabeledSection(target, 'Nội dung đề xuất', values.NOI_DUNG_DE_XUAT, 'Nhập nội dung đề xuất');
    return;
  }

  if (schemaId === 'bao_cao') {
    appendLabeledSection(target, 'Kết quả đạt được', values.KET_QUA || values.reportResults, 'Nhập kết quả báo cáo');
    appendLabeledSection(target, 'Kiến nghị, đề xuất', values.KIEN_NGHI, 'Nhập kiến nghị nếu có');
    return;
  }

  if (schemaId === 'ke_hoach') {
    appendLabeledSection(target, 'Mục đích, yêu cầu', values.MUC_DICH_YEU_CAU, 'Nhập mục đích, yêu cầu');
    appendLabeledSection(target, 'Nội dung kế hoạch', values.NOI_DUNG_KE_HOACH, 'Nhập nội dung kế hoạch');
    appendLabeledSection(target, 'Tiến độ thực hiện', values.TIEN_DO, 'Nhập tiến độ thực hiện');
    appendLabeledSection(target, 'Tổ chức thực hiện', values.TO_CHUC_THUC_HIEN, 'Nhập cách thức tổ chức thực hiện');
    return;
  }

  if (schemaId === 'bien_ban') {
    for (const [label, key, placeholder] of [
      ['Thời gian', 'THOI_GIAN', 'Thời gian lập biên bản'],
      ['Địa điểm', 'DIA_DIEM', 'Địa điểm lập biên bản'],
      ['Chủ trì', 'CHU_TRI', 'Người chủ trì'],
      ['Thư ký', 'THU_KY', 'Người ghi biên bản'],
    ] as const) {
      const value = firstTextValue(values, key);
      target.push(makeParagraph(`${label}: ${value || `[${placeholder}]`}`, { spaceBefore: 2, spaceAfter: 2 }));
    }
    appendLabeledSection(target, 'Thành phần tham dự', values.THANH_PHAN, 'Nhập thành phần tham dự');
    appendLabeledSection(target, 'Diễn biến', values.DIEN_BIEN, 'Nhập diễn biến cuộc họp/sự việc');
    appendLabeledSection(target, 'Kết luận', values.KET_LUAN, 'Nhập kết luận biên bản');
    return;
  }

  if (schemaId === 'thu_moi') {
    appendLabeledSection(target, 'Thời gian, địa điểm', values.THOI_GIAN_DIA_DIEM, 'Nhập thời gian và địa điểm');
    return;
  }

  const body = firstTextValue(values, 'NOI_DUNG', 'body', 'content');
  const paragraphs = sanitizeMultilineInput(body);
  const displayedParagraphs = paragraphs.length > 0 ? paragraphs : ['[Nhập nội dung văn bản]'];
  for (const paragraph of displayedParagraphs) {
    target.push(
      makeParagraph(replacePlaceholdersInText(paragraph, values), {
        textAlign: 'justify',
        fontSize: 13,
        lineSpacing: 1.2,
        firstLineIndentMm: 12.7,
        spaceBefore: 2,
        spaceAfter: 2,
      })
    );
  }
}

function buildHeaderTable(
  template: AdministrativeTemplate,
  values: TemplateFormValues,
  dateStr: string,
  docNumber: string
): JSONContent {
  const agencyUpper =
    firstTextValue(values, 'parentAgencyName', 'CO_QUAN_CHU_QUAN') ||
    template.headerSetup.agencyUpper;

  const agencyLower =
    firstTextValue(values, 'agencyName', 'CO_QUAN_BAN_HANH') ||
    template.headerSetup.agencyLower;

  const agencyDept =
    firstTextValue(values, 'agencyDepartment') ||
    template.headerSetup.agencyDepartment;

  const leftCellContent: JSONContent[] = [];

  if (agencyUpper) {
    leftCellContent.push(
      makeParagraph(agencyUpper, {
        textAlign: 'center',
        fontSize: 12,
        lineSpacing: 1.15,
        spaceBefore: 0,
        spaceAfter: 0,
      })
    );
  }

  leftCellContent.push(
    makeParagraph(agencyLower, {
      textAlign: 'center',
      fontSize: 12,
      bold: true,
      lineSpacing: 1.15,
      spaceBefore: 2,
      spaceAfter: 0,
    })
  );

  if (agencyDept) {
    leftCellContent.push(
      makeParagraph(agencyDept, {
        textAlign: 'center',
        fontSize: 11,
        bold: true,
        lineSpacing: 1.15,
        spaceBefore: 2,
        spaceAfter: 0,
      })
    );
  }

  leftCellContent.push(makeAdminRule(
    'AGENCY', agencyLower, 12, 250 * 0.75 - ADMIN_EDITOR_CELL_HORIZONTAL_PADDING_PT, true,
  ));

  // Document Number
  const cleanDocNum = cleanDocumentNumber(docNumber);
  leftCellContent.push(
    makeParagraph(`Số: ${cleanDocNum}`, {
      textAlign: 'center',
      fontSize: 13,
      lineSpacing: 1.2,
      spaceBefore: 4,
      spaceAfter: 0,
    })
  );

  // If this is a Công văn, trích yếu is placed right below the document number in the left header cell
  if (template.category === 'cong_van' || template.schemaId === 'cong_van') {
    const subject = firstTextValue(values, 'TRICH_YEU', 'subject') || '[Trích yếu nội dung công văn]';
    const displaySubject = /^V\/v\b/i.test(subject.trim()) ? subject.trim() : `V/v ${subject.trim()}`;
    leftCellContent.push(
      makeParagraph(displaySubject, {
        textAlign: 'center',
        fontSize: 12,
        italic: true,
        lineSpacing: 1.2,
        spaceBefore: 2,
        spaceAfter: 0,
      })
    );
  }

  // Right Header Cell: Motto & Date
  const mottoLower = template.headerSetup.mottoLower || 'Độc lập - Tự do - Hạnh phúc';
  const rightCellContent: JSONContent[] = [
    makeParagraph(template.headerSetup.mottoUpper || 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', {
      textAlign: 'center',
      fontSize: 12,
      bold: true,
      lineSpacing: 1.15,
      spaceBefore: 0,
      spaceAfter: 0,
    }),
    makeParagraph(mottoLower, {
      textAlign: 'center',
      fontSize: 13,
      bold: true,
      lineSpacing: 1.15,
      spaceBefore: 2,
      spaceAfter: 0,
    }),
    makeAdminRule(
      'MOTTO', mottoLower, 13, 374 * 0.75 - ADMIN_EDITOR_CELL_HORIZONTAL_PADDING_PT, true,
    ),
    makeParagraph(dateStr, {
      textAlign: 'center',
      fontSize: 13,
      italic: true,
      lineSpacing: 1.2,
      spaceBefore: 4,
      spaceAfter: 0,
    }),
  ];

  return {
    type: 'table',
    attrs: {
      tableType: 'admin-header',
      isBorderless: true,
      columnRatio: '40-60',
    },
    content: [
      {
        type: 'tableRow',
        content: [
          {
            type: 'tableCell',
            attrs: {
              colspan: 1,
              rowspan: 1,
              colwidth: [250],
              cellType: 'header-left',
              verticalAlign: 'top',
            },
            content: leftCellContent,
          },
          {
            type: 'tableCell',
            attrs: {
              colspan: 1,
              rowspan: 1,
              colwidth: [374],
              cellType: 'header-right',
              verticalAlign: 'top',
            },
            content: rightCellContent,
          },
        ],
      },
    ],
  };
}

function buildFooterTable(
  template: AdministrativeTemplate,
  values: TemplateFormValues
): JSONContent {
  const suppliedRecipients = sanitizeMultilineInput(values.NOI_NHAN || values.recipients);
  const recipientsList = suppliedRecipients.length > 0
    ? suppliedRecipients
    : sanitizeMultilineInput(template.footerSetup.defaultRecipients);

  const leftCellContent: JSONContent[] = [
    makeParagraph(template.footerSetup.recipientsTitle || 'Nơi nhận:', {
      textAlign: 'left',
      fontSize: 12,
      bold: true,
      italic: true,
      lineSpacing: 1.15,
      spaceBefore: 0,
      spaceAfter: 2,
    }),
  ];

  for (const item of recipientsList) {
    const cleanItem = item.trim().replace(/^[-•]\s*/, '').replace(/[;,.]+$/, '').trim();
    const formattedItem = /^Lưu\s*:/i.test(cleanItem)
      ? `- ${cleanItem}.`
      : `- ${cleanItem};`;
    leftCellContent.push(
      makeParagraph(formattedItem, {
        textAlign: 'left',
        fontSize: 11,
        lineSpacing: 1.15,
        spaceBefore: 1,
        spaceAfter: 1,
      })
    );
  }

  const signerRole =
    firstTextValue(values, 'signerRole', 'CHUC_VU') ||
    template.footerSetup.signerPosition ||
    '[Chức danh, chức vụ theo thẩm quyền ký]';

  const signerName =
    firstTextValue(values, 'NGUOI_KY', 'signerName') ||
    template.footerSetup.signerName ||
    '[Họ và tên người có thẩm quyền ký]';

  const rightCellContent: JSONContent[] = [];

  const roleLines = signerRole.split(/\r?\n/).map((l: string) => l.trim()).filter(Boolean);
  for (let i = 0; i < roleLines.length; i++) {
    rightCellContent.push(
      makeParagraph(roleLines[i], {
        textAlign: 'center',
        fontSize: 13,
        bold: true,
        lineSpacing: 1.15,
        spaceBefore: i === 0 ? 0 : 2,
        spaceAfter: 0,
      })
    );
  }

  rightCellContent.push(
    makeParagraph('[Ký, ghi rõ họ tên]', {
      textAlign: 'center',
      fontSize: 12,
      italic: true,
      lineSpacing: 1.0,
      spaceBefore: 36,
      spaceAfter: 0,
    })
  );

  // Signer Name
  rightCellContent.push(
    makeParagraph(signerName, {
      textAlign: 'center',
      fontSize: 13,
      bold: true,
      lineSpacing: 1.15,
      spaceBefore: 0,
      spaceAfter: 0,
    })
  );

  return {
    type: 'table',
    attrs: {
      tableType: 'admin-footer',
      isBorderless: true,
      columnRatio: '50-50',
    },
    content: [
      {
        type: 'tableRow',
        content: [
          {
            type: 'tableCell',
            attrs: {
              colspan: 1,
              rowspan: 1,
              colwidth: [312],
              cellType: 'footer-recipients',
              verticalAlign: 'top',
            },
            content: leftCellContent,
          },
          {
            type: 'tableCell',
            attrs: {
              colspan: 1,
              rowspan: 1,
              colwidth: [312],
              cellType: 'footer-signer',
              verticalAlign: 'top',
            },
            content: rightCellContent,
          },
        ],
      },
    ],
  };
}

// ----------------------------------------------------------------------------
// Tier 1: Render Template to Tiptap AST Document
// ----------------------------------------------------------------------------

export function renderTemplateToTiptapDoc(
  templateOrId: AdministrativeTemplate | string,
  values: TemplateFormValues = {}
): JSONContent {
  const template = requireVerifiedTemplate(templateOrId);

  const place = firstTextValue(values, 'place', 'diaDanh', 'DIA_DANH', 'location') || '[Địa danh]';
  const rawDate = firstTextValue(values, 'NGAY_BAN_HANH', 'NGAY_THANG', 'issueDate', 'date');
  const suppliedDateStr = firstTextValue(values, 'dateStr');
  const dateStr = suppliedDateStr || (rawDate
    ? formatAdministrativeDate(place, rawDate)
    : `${place}, ngày ... tháng ... năm ...`);

  const docNumber =
    firstTextValue(values, 'SO_KY_HIEU', 'documentNumber', 'contractNumber') ||
    '[Số, ký hiệu do Văn thư cấp]';
  const isCongVan = template.category === 'cong_van' || template.schemaId === 'cong_van';

  const docContent: JSONContent[] = [];

  // 1. Administrative 2-Column Header Table
  docContent.push(buildHeaderTable(template, values, dateStr, docNumber));

  // 2. Document Title & Abstract Block (for types other than Công văn)
  if (!isCongVan) {
    let titleName = template.vietnameseCategory.toUpperCase();
    if (template.schemaId === 'quyet_dinh') titleName = 'QUYẾT ĐỊNH';
    else if (template.schemaId === 'thong_bao') titleName = 'THÔNG BÁO';
    else if (template.schemaId === 'to_trinh') titleName = 'TỜ TRÌNH';
    else if (template.schemaId === 'bao_cao') titleName = 'BÁO CÁO';
    else if (template.schemaId === 'bien_ban') titleName = 'BIÊN BẢN';
    else if (template.schemaId === 'ke_hoach') titleName = 'KẾ HOẠCH';
    else if (template.schemaId === 'hop_dong') titleName = 'HỢP ĐỒNG KINH TẾ';
    else if (template.schemaId === 'thu_moi') titleName = 'GIẤY MỜI';
    else if (template.schemaId === 'don_nghi_phep') titleName = 'ĐƠN XIN NGHỈ PHÉP';

    docContent.push(
      makeParagraph(titleName, {
        textAlign: 'center',
        fontSize: 14,
        bold: true,
        lineSpacing: 1.2,
        spaceBefore: 12,
        spaceAfter: 2,
      })
    );

    const subject = template.schemaId === 'bien_ban'
      ? firstTextValue(values, 'TEN_BIEN_BAN', 'TRICH_YEU', 'subject', 'meetingTitle')
      : template.schemaId === 'thu_moi'
        ? firstTextValue(values, 'LY_DO', 'TRICH_YEU', 'subject', 'meetingTitle')
        : firstTextValue(values, 'TRICH_YEU', 'subject', 'meetingTitle');
    const subjectText = subject || (template.schemaId === 'bien_ban'
      ? '[Tên/nội dung biên bản]'
      : '[Trích yếu nội dung]');

    docContent.push(
      makeParagraph(subjectText, {
        textAlign: 'center',
        fontSize: 13,
        bold: true,
        lineSpacing: 1.2,
        spaceBefore: 2,
        spaceAfter: 4,
      })
    );
    docContent.push(
      makeAdminRule('ABSTRACT', subjectText, 13, DEFAULT_ADMIN_DOCUMENT_WIDTH_PT, true)
    );
  }

  // 3. Body Sections
  const addresseeLabel = getAddresseeLabel(template.schemaId);
  if (addresseeLabel) {
    const suppliedAddressee = firstTextValue(values, 'KINH_GUI', 'directRecipients');
    const isRequiredAddressee = ['cong_van', 'to_trinh', 'thu_moi'].includes(template.schemaId);
    const addresseeText = suppliedAddressee || (isRequiredAddressee
      ? (addresseeLabel === 'Kính mời'
        ? '[Cơ quan, tổ chức hoặc cá nhân được mời]'
        : '[Cơ quan, tổ chức hoặc cá nhân nhận văn bản]')
      : undefined);
    if (addresseeText) {
    docContent.push({
      type: 'paragraph',
      attrs: {
        textAlign: 'left',
        fontFamily: 'Times New Roman',
        fontSize: 13,
        lineSpacing: 1.3,
        spaceBefore: 12,
        spaceAfter: 4,
        firstLineIndentMm: 0,
      },
      content: [
        { type: 'text', marks: [{ type: 'bold' }], text: `${addresseeLabel}: ` },
        { type: 'text', text: addresseeText },
      ],
    });
    }
  }

  appendBodyContent(docContent, template.schemaId, values);

  // 4. Administrative 2-Column Footer Table
  docContent.push(buildFooterTable(template, values));

  return {
    type: 'doc',
    content: docContent,
  };
}

/** Compatibility alias for PROJECT.md interface contract */
export const renderTemplateToEditor = renderTemplateToTiptapDoc;

// ----------------------------------------------------------------------------
// Tier 2: Dynamic Field Injection & Node Walk
// ----------------------------------------------------------------------------

/**
 * Deep clones and walks Tiptap document AST to inject updated field values
 * without modifying or overwriting custom body paragraphs written by the user.
 */
export function fillTemplateFieldsInDoc(
  doc: JSONContent,
  values: TemplateFormValues
): { doc: JSONContent; report: DynamicFillReport } {
  const clonedDoc: JSONContent = JSON.parse(JSON.stringify(doc));
  const updatedFields: string[] = [];
  let replacedPlaceholders = 0;
  const unfilledPlaceholders: string[] = [];

  const place = firstTextValue(values, 'place', 'diaDanh', 'DIA_DANH', 'location') || '[Địa danh]';
  const rawDate = firstTextValue(values, 'NGAY_BAN_HANH', 'NGAY_THANG', 'issueDate', 'date');
  const suppliedDateStr = firstTextValue(values, 'dateStr');
  const newDateStr = suppliedDateStr || (rawDate ? formatAdministrativeDate(place, rawDate) : null);
  const newDocNumber = firstTextValue(values, 'SO_KY_HIEU', 'documentNumber', 'contractNumber') || null;
  const newSubject = firstTextValue(values, 'TRICH_YEU', 'subject', 'TEN_BIEN_BAN', 'LY_DO') || null;
  const newAddressee = firstTextValue(values, 'KINH_GUI', 'directRecipients', 'NOI_NHAN_TRUC_TIEP') || null;
  const newAgencyName = firstTextValue(values, 'agencyName', 'CO_QUAN_BAN_HANH') || null;
  const newParentAgencyName = firstTextValue(values, 'parentAgencyName', 'CO_QUAN_CHU_QUAN') || null;
  const newSigner = firstTextValue(values, 'NGUOI_KY', 'signerName', 'HO_TEN_NGUOI_KY') || null;
  const newRole = firstTextValue(values, 'signerRole', 'CHUC_VU', 'CHUC_VU_NGUOI_KY') || null;
  const newRecipients = values.NOI_NHAN || values.recipients || null;

  // Update root-level non-Cong-Van abstract & addressee paragraphs if present
  if (Array.isArray(clonedDoc.content)) {
    for (let i = 0; i < clonedDoc.content.length; i++) {
      const node = clonedDoc.content[i];
      const nextNode = clonedDoc.content[i + 1];

      if (
        newSubject &&
        node.type === 'paragraph' &&
        nextNode?.type === 'adminRule' &&
        nextNode.attrs?.kind === 'ABSTRACT'
      ) {
        node.content = [{ type: 'text', marks: [{ type: 'bold' }], text: newSubject }];
        updatedFields.push('TRICH_YEU');
      }

      if (newAddressee && node.type === 'paragraph' && Array.isArray(node.content)) {
        const fullParagraph = node.content.map((c) => c.text || '').join('');
        const hasTemplateTags = /\{\{[A-Z0-9_]+\}\}|\[[A-Z0-9_]+\]/.test(fullParagraph);
        const addresseeMatch = !hasTemplateTags ? /^(Kính\s+(?:gửi|mời)\s*:\s*)/iu.exec(fullParagraph) : null;
        if (addresseeMatch) {
          node.content = [
            { type: 'text', marks: [{ type: 'bold' }], text: addresseeMatch[1] },
            { type: 'text', text: newAddressee },
          ];
          updatedFields.push('KINH_GUI');
        }
      }
    }
  }

  function walk(node: JSONContent) {
    if (!node) return;

    // Check table cells by type
    if (node.type === 'tableCell' && node.attrs?.cellType) {
      const cellType = node.attrs.cellType;

      if (cellType === 'header-left' && node.content) {
        const ruleIndex = node.content.findIndex((child) => child.type === 'adminRule' && child.attrs?.kind === 'AGENCY');
        if (ruleIndex >= 1 && newAgencyName) {
          const agencyPara = node.content[ruleIndex - 1];
          if (agencyPara?.type === 'paragraph') {
            agencyPara.content = [{ type: 'text', marks: [{ type: 'bold' }], text: newAgencyName }];
            updatedFields.push('agencyName');
          }
          if (ruleIndex >= 2 && newParentAgencyName) {
            const parentPara = node.content[0];
            if (parentPara?.type === 'paragraph' && ruleIndex - 1 > 0) {
              parentPara.content = [{ type: 'text', text: newParentAgencyName }];
              updatedFields.push('parentAgencyName');
            }
          }
        }

        if (newDocNumber || newSubject) {
          for (const p of node.content) {
            if (newDocNumber && p.content && p.content.some((t) => t.text?.includes('Số:'))) {
              const cleanDocNum = cleanDocumentNumber(newDocNumber);
              p.content = [{ type: 'text', text: `Số: ${cleanDocNum}` }];
              updatedFields.push('SO_KY_HIEU');
            } else if (newSubject && p.content && p.content.some((t) => t.text?.startsWith('V/v'))) {
              const displaySubject = /^V\/v\b/i.test(newSubject.trim()) ? newSubject.trim() : `V/v ${newSubject.trim()}`;
              p.content = [{ type: 'text', marks: [{ type: 'italic' }], text: displaySubject }];
              updatedFields.push('TRICH_YEU');
            }
          }
        }
      } else if (cellType === 'header-right') {
        if (newDateStr && node.content) {
          for (const p of node.content) {
            if (p.content && p.content.some((t) => t.text && /ngày\s+(?:\d+|\.{2,}|…)\s+tháng/iu.test(t.text))) {
              p.content = [{ type: 'text', marks: [{ type: 'italic' }], text: newDateStr }];
              updatedFields.push('NGAY_BAN_HANH');
            }
          }
        }
      } else if (cellType === 'footer-signer') {
        if (node.content && node.content.length > 0) {
          if (newRole) {
            node.content[0] = makeParagraph(newRole, {
              textAlign: 'center',
              fontSize: 13,
              bold: true,
              lineSpacing: 1.15,
            });
            updatedFields.push('signerRole');
          }
          if (newSigner) {
            const lastIdx = node.content.length - 1;
            node.content[lastIdx] = makeParagraph(newSigner, {
              textAlign: 'center',
              fontSize: 13,
              bold: true,
              lineSpacing: 1.15,
            });
            updatedFields.push('NGUOI_KY');
          }
        }
      } else if (cellType === 'footer-recipients') {
        if (newRecipients && node.content) {
          const lines = sanitizeMultilineInput(newRecipients);
          if (lines.length > 0) {
            const newContent: JSONContent[] = [
              makeParagraph('Nơi nhận:', {
                textAlign: 'left',
                fontSize: 12,
                bold: true,
                italic: true,
                lineSpacing: 1.15,
              }),
            ];
            for (const line of lines) {
              const item = line.startsWith('-') ? line : `- ${line};`;
              newContent.push(
                makeParagraph(item, {
                  textAlign: 'left',
                  fontSize: 11,
                  lineSpacing: 1.15,
                })
              );
            }
            node.content = newContent;
            updatedFields.push('NOI_NHAN');
          }
        }
      }
    }

    // Replace text node placeholders (Tier 2 regex fallback)
    if (node.type === 'text' && node.text) {
      const originalText = node.text;
      const replacedText = replacePlaceholdersInText(originalText, values);

      if (replacedText !== originalText) {
        node.text = replacedText;
        replacedPlaceholders++;
      }

      // Check for any remaining unfilled placeholders
      const leftoverTags = node.text.match(/\{\{([A-Z0-9_]+)\}\}|\[([A-Z0-9_]+)\]|\{([A-Z0-9_]+)\}/g);
      if (leftoverTags) {
        for (const t of leftoverTags) {
          if (!unfilledPlaceholders.includes(t)) {
            unfilledPlaceholders.push(t);
          }
        }
      }
    }

    if (node.content && Array.isArray(node.content)) {
      for (const child of node.content) {
        walk(child);
      }
    }
  }

  walk(clonedDoc);

  return {
    doc: clonedDoc,
    report: {
      updatedFields: Array.from(new Set(updatedFields)),
      replacedPlaceholders,
      unfilledPlaceholders,
    },
  };
}

/**
 * Apply template fields to active editor instance without losing existing body edits.
 */
export function applyTemplateFieldsToEditor(
  editor: TemplateEditor | null | undefined,
  values: TemplateFormValues
): DynamicFillReport {
  if (!editor) {
    return { updatedFields: [], replacedPlaceholders: 0, unfilledPlaceholders: [] };
  }

  const currentDoc = editor.getJSON();
  if (!isJsonContent(currentDoc)) {
    return { updatedFields: [], replacedPlaceholders: 0, unfilledPlaceholders: [] };
  }
  const { doc: updatedDoc, report } = fillTemplateFieldsInDoc(currentDoc, values);

  if (typeof editor.commands?.setContent === 'function') {
    editor.commands.setContent(updatedDoc, { emitUpdate: false });
  }

  return report;
}

function getPlainParagraphText(node: JSONContent | undefined): string {
  if (!node?.content) return '';
  return node.content.map((child) => child.text || '').join('').trim();
}

/**
 * Extracts editable template field values back from a Tiptap A4 document AST
 * for two-way synchronization between direct canvas edits and Sidebar form fields.
 */
export function extractTemplateValuesFromDoc(
  doc: JSONContent,
  template: AdministrativeTemplate,
  prevValues: TemplateFormValues = {}
): TemplateFormValues {
  const nextValues: TemplateFormValues = { ...prevValues };
  const rootNodes = Array.isArray(doc.content) ? doc.content : [];

  let headerTable: JSONContent | undefined;
  let footerTable: JSONContent | undefined;
  const bodyLines: string[] = [];

  for (let i = 0; i < rootNodes.length; i++) {
    const node = rootNodes[i];
    if (node.type === 'table') {
      const tableType = node.attrs?.tableType;
      if (tableType === 'admin-header') {
        headerTable = node;
        continue;
      }
      if (tableType === 'admin-footer') {
        footerTable = node;
        continue;
      }
    }

    if (node.type === 'paragraph') {
      const text = getPlainParagraphText(node);
      if (!text) continue;

      const nextNode = rootNodes[i + 1];
      if (nextNode?.type === 'adminRule' && nextNode.attrs?.kind === 'ABSTRACT') {
        if (!/^\[.*\]$/.test(text)) {
          nextValues.TRICH_YEU = text;
        }
        continue;
      }

      const prevNode = rootNodes[i - 1];
      if (prevNode?.type === 'table' && prevNode.attrs?.tableType === 'admin-header' && text === text.toUpperCase() && text.length < 48) {
        continue;
      }

      const addresseeMatch = /^Kính\s+(?:gửi|mời)\s*:\s*(.+)$/iu.exec(text);
      if (addresseeMatch) {
        const val = addresseeMatch[1].trim();
        if (!/^\[.*\]$/.test(val)) {
          nextValues.KINH_GUI = val;
        }
        continue;
      }

      if (!/^\[Nhập nội dung/.test(text)) {
        bodyLines.push(text);
      }
    }
  }

  // Extract from Header table
  const headerRow = headerTable?.content?.[0];
  const headerCells = Array.isArray(headerRow?.content) ? headerRow.content : [];
  for (const cell of headerCells) {
    const cellType = cell.attrs?.cellType;
    const cellNodes = Array.isArray(cell.content) ? cell.content : [];

    if (cellType === 'header-left') {
      const ruleIdx = cellNodes.findIndex((n) => n.type === 'adminRule');
      if (ruleIdx >= 1) {
        const agencyText = getPlainParagraphText(cellNodes[ruleIdx - 1]);
        if (agencyText) nextValues.agencyName = agencyText;
        if (ruleIdx >= 2) {
          const parentText = getPlainParagraphText(cellNodes[0]);
          if (parentText) nextValues.parentAgencyName = parentText;
        }
      }
      for (const p of cellNodes) {
        if (p.type !== 'paragraph') continue;
        const text = getPlainParagraphText(p);
        if (text.startsWith('Số:')) {
          const rawNum = text.replace(/^Số:\s*/iu, '').trim();
          nextValues.SO_KY_HIEU = /^\[.*\]$/.test(rawNum) ? '' : rawNum;
        } else if (/^V\/v\b/i.test(text)) {
          const rawSub = text.replace(/^V\/v\s*:?\s*/iu, '').trim();
          if (!/^\[.*\]$/.test(rawSub)) {
            nextValues.TRICH_YEU = rawSub;
          }
        }
      }
    } else if (cellType === 'header-right') {
      for (const p of cellNodes) {
        if (p.type !== 'paragraph') continue;
        const text = getPlainParagraphText(p);
        const dateMatch = /^([^,]+),\s*ngày\s+(\d{1,2}|\.{2,}|…)\s+tháng\s+(\d{1,2}|\.{2,}|…)\s+năm\s+(\d{4}|\.{2,}|…)$/iu.exec(text);
        if (dateMatch) {
          const extractedPlace = dateMatch[1].trim();
          if (extractedPlace && extractedPlace !== '[Địa danh]') {
            nextValues.place = extractedPlace;
          }
          const d = Number(dateMatch[2]);
          const m = Number(dateMatch[3]);
          const y = Number(dateMatch[4]);
          if (Number.isInteger(d) && Number.isInteger(m) && Number.isInteger(y)) {
            nextValues.NGAY_BAN_HANH = `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
          }
        }
      }
    }
  }

  // Extract from Footer table
  const footerRow = footerTable?.content?.[0];
  const footerCells = Array.isArray(footerRow?.content) ? footerRow.content : [];
  for (const cell of footerCells) {
    const cellType = cell.attrs?.cellType;
    const cellNodes = Array.isArray(cell.content) ? cell.content : [];
    if (cellType === 'footer-recipients') {
      const recLines = cellNodes
        .filter((n) => n.type === 'paragraph')
        .map(getPlainParagraphText)
        .filter((t) => t && !/^Nơi nhận:/i.test(t));
      if (recLines.length > 0) {
        nextValues.NOI_NHAN = recLines.join('\n');
      }
    } else if (cellType === 'footer-signer') {
      const sigParas = cellNodes.filter((n) => n.type === 'paragraph').map(getPlainParagraphText);
      const roleText = sigParas[0];
      const signerText = sigParas[sigParas.length - 1];
      if (roleText && !/^\[.*\]$/.test(roleText)) {
        nextValues.signerRole = roleText;
      }
      if (signerText && !/^\[.*\]$/.test(signerText) && signerText !== roleText) {
        nextValues.NGUOI_KY = signerText;
      }
    }
  }

  if (bodyLines.length > 0) {
    const bodyFieldKey = template.schemaId === 'quyet_dinh'
      ? 'QUYET_DINH_DIEU'
      : template.schemaId === 'to_trinh'
        ? 'NOI_DUNG_DE_XUAT'
        : template.schemaId === 'bao_cao'
          ? 'KET_QUA'
          : template.schemaId === 'ke_hoach'
            ? 'NOI_DUNG_KE_HOACH'
            : template.schemaId === 'bien_ban'
              ? 'DIEN_BIEN'
              : 'NOI_DUNG';
    nextValues[bodyFieldKey] = bodyLines.join('\n');
  }

  return nextValues;
}
