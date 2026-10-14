import type { JSONContent } from '@tiptap/core';
import {
  ADMIN_EDITOR_CELL_HORIZONTAL_PADDING_PT,
  calculateAdminRuleWidthPt,
} from '@/formatting/admin-rules';

export const defaultDocumentState: JSONContent = {
  type: 'doc',
  content: [
    {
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
              content: [
                {
                  type: 'paragraph',
                  attrs: {
                    textAlign: 'center',
                    fontFamily: 'Times New Roman',
                    fontSize: 12,
                    lineSpacing: 1.15,
                    spaceBefore: 0,
                    spaceAfter: 0,
                    firstLineIndentMm: 0,
                  },
                  content: [
                    {
                      type: 'text',
                      text: 'TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM',
                    },
                  ],
                },
                {
                  type: 'paragraph',
                  attrs: {
                    textAlign: 'center',
                    fontFamily: 'Times New Roman',
                    fontSize: 12,
                    lineSpacing: 1.15,
                    spaceBefore: 2,
                    spaceAfter: 0,
                    firstLineIndentMm: 0,
                  },
                  content: [
                    {
                      type: 'text',
                      marks: [{ type: 'bold' }],
                      text: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
                    },
                  ],
                },
                {
                  type: 'adminRule',
                  attrs: {
                    kind: 'AGENCY',
                    widthPt: calculateAdminRuleWidthPt(
                      'AGENCY',
                      'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
                      {
                        fontSizePt: 12,
                        maxWidthPt: 187.5 - ADMIN_EDITOR_CELL_HORIZONTAL_PADDING_PT,
                        bold: true,
                      },
                    ),
                  },
                },
                {
                  type: 'paragraph',
                  attrs: {
                    textAlign: 'center',
                    fontFamily: 'Times New Roman',
                    fontSize: 13,
                    lineSpacing: 1.2,
                    spaceBefore: 4,
                    spaceAfter: 0,
                    firstLineIndentMm: 0,
                  },
                  content: [
                    {
                      type: 'text',
                      text: "Số: [Số, ký hiệu do Văn thư cấp]",
                    },
                  ],
                },
                {
                  type: 'paragraph',
                  attrs: {
                    textAlign: 'center',
                    fontFamily: 'Times New Roman',
                    fontSize: 12,
                    lineSpacing: 1.2,
                    spaceBefore: 2,
                    spaceAfter: 0,
                    firstLineIndentMm: 0,
                  },
                  content: [
                    {
                      type: 'text',
                      marks: [{ type: 'italic' }],
                      text: "V/v [Nhập trích yếu nội dung công văn]",
                    },
                  ],
                },
              ],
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
              content: [
                {
                  type: 'paragraph',
                  attrs: {
                    textAlign: 'center',
                    fontFamily: 'Times New Roman',
                    fontSize: 12,
                    lineSpacing: 1.15,
                    spaceBefore: 0,
                    spaceAfter: 0,
                    firstLineIndentMm: 0,
                  },
                  content: [
                    {
                      type: 'text',
                      marks: [{ type: 'bold' }],
                      text: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
                    },
                  ],
                },
                {
                  type: 'paragraph',
                  attrs: {
                    textAlign: 'center',
                    fontFamily: 'Times New Roman',
                    fontSize: 13,
                    lineSpacing: 1.15,
                    spaceBefore: 2,
                    spaceAfter: 0,
                    firstLineIndentMm: 0,
                  },
                  content: [
                    {
                      type: 'text',
                      marks: [{ type: 'bold' }],
                      text: 'Độc lập - Tự do - Hạnh phúc',
                    },
                  ],
                },
                {
                  type: 'adminRule',
                  attrs: {
                    kind: 'MOTTO',
                    widthPt: calculateAdminRuleWidthPt(
                      'MOTTO',
                      'Độc lập - Tự do - Hạnh phúc',
                      {
                        fontSizePt: 13,
                        maxWidthPt: 280.5 - ADMIN_EDITOR_CELL_HORIZONTAL_PADDING_PT,
                        bold: true,
                      },
                    ),
                  },
                },
                {
                  type: 'paragraph',
                  attrs: {
                    textAlign: 'center',
                    fontFamily: 'Times New Roman',
                    fontSize: 13,
                    lineSpacing: 1.2,
                    spaceBefore: 4,
                    spaceAfter: 0,
                    firstLineIndentMm: 0,
                  },
                  content: [
                    {
                      type: 'text',
                      marks: [{ type: 'italic' }],
                      text: "[Địa danh], ngày ... tháng ... năm ...",
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      type: 'paragraph',
      attrs: {
        textAlign: 'left',
        fontFamily: 'Times New Roman',
        fontSize: 13,
        lineSpacing: 1.3,
        spaceBefore: 14,
        spaceAfter: 6,
        firstLineIndentMm: 0,
      },
      content: [
        {
          type: 'text',
          marks: [{ type: 'bold' }],
          text: 'Kính gửi: ',
        },
        {
          type: 'text',
          text: "[Cơ quan, tổ chức hoặc cá nhân nhận văn bản]",
        },
      ],
    },
    {
      type: 'paragraph',
      attrs: {
        textAlign: 'justify',
        fontFamily: 'Times New Roman',
        fontSize: 13,
        lineSpacing: 1.2,
        spaceBefore: 2,
        spaceAfter: 2,
        firstLineIndentMm: 12.7,
      },
      content: [
        {
          type: 'text',
          marks: [{ type: 'italic' }],
          text: "[Căn cứ pháp lý liên quan nếu có; kiểm tra trước khi ban hành]",
        },
      ],
    },
    {
      type: 'paragraph',
      attrs: {
        textAlign: 'justify',
        fontFamily: 'Times New Roman',
        fontSize: 13,
        lineSpacing: 1.2,
        spaceBefore: 2,
        spaceAfter: 2,
        firstLineIndentMm: 12.7,
      },
      content: [
        {
          type: 'text',
          marks: [{ type: 'italic' }],
          text: "[Nội dung công văn]",
        },
      ],
    },
    {
      type: 'paragraph',
      attrs: {
        textAlign: 'justify',
        fontFamily: 'Times New Roman',
        fontSize: 13,
        lineSpacing: 1.2,
        spaceBefore: 2,
        spaceAfter: 2,
        firstLineIndentMm: 12.7,
      },
      content: [
        {
          type: 'text',
          text: "[Nội dung công văn tiếp theo nếu có]",
        },
      ],
    },
    {
      type: 'paragraph',
      attrs: {
        textAlign: 'justify',
        fontFamily: 'Times New Roman',
        fontSize: 13,
        lineSpacing: 1.2,
        spaceBefore: 2,
        spaceAfter: 6,
        firstLineIndentMm: 12.7,
      },
      content: [
        {
          type: 'text',
          text: "[Yêu cầu/đề nghị nếu có]",
        },
      ],
    },
    {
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
              content: [
                {
                  type: 'paragraph',
                  attrs: {
                    textAlign: 'left',
                    fontFamily: 'Times New Roman',
                    fontSize: 12,
                    lineSpacing: 1.15,
                    spaceBefore: 0,
                    spaceAfter: 2,
                    firstLineIndentMm: 0,
                  },
                  content: [
                    {
                      type: 'text',
                      marks: [{ type: 'bold' }, { type: 'italic' }],
                      text: 'Nơi nhận:',
                    },
                  ],
                },
                {
                  type: 'paragraph',
                  attrs: {
                    textAlign: 'left',
                    fontFamily: 'Times New Roman',
                    fontSize: 11,
                    lineSpacing: 1.15,
                    spaceBefore: 1,
                    spaceAfter: 1,
                    firstLineIndentMm: 0,
                  },
                  content: [
                    {
                      type: 'text',
                      text: "- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];",
                    },
                  ],
                },
                {
                  type: 'paragraph',
                  attrs: {
                    textAlign: 'left',
                    fontFamily: 'Times New Roman',
                    fontSize: 11,
                    lineSpacing: 1.15,
                    spaceBefore: 1,
                    spaceAfter: 1,
                    firstLineIndentMm: 0,
                  },
                  content: [
                    {
                      type: 'text',
                      text: "- [Nơi nhận khác nếu có];",
                    },
                  ],
                },
                {
                  type: 'paragraph',
                  attrs: {
                    textAlign: 'left',
                    fontFamily: 'Times New Roman',
                    fontSize: 11,
                    lineSpacing: 1.15,
                    spaceBefore: 1,
                    spaceAfter: 1,
                    firstLineIndentMm: 0,
                  },
                  content: [
                    {
                      type: 'text',
                      text: "- [Đơn vị phối hợp nếu có];",
                    },
                  ],
                },
                {
                  type: 'paragraph',
                  attrs: {
                    textAlign: 'left',
                    fontFamily: 'Times New Roman',
                    fontSize: 11,
                    lineSpacing: 1.15,
                    spaceBefore: 1,
                    spaceAfter: 1,
                    firstLineIndentMm: 0,
                  },
                  content: [
                    {
                      type: 'text',
                      text: "- Lưu: [Đơn vị lưu trữ].",
                    },
                  ],
                },
              ],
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
              content: [
                {
                  type: 'paragraph',
                  attrs: {
                    textAlign: 'center',
                    fontFamily: 'Times New Roman',
                    fontSize: 13,
                    lineSpacing: 1.15,
                    spaceBefore: 0,
                    spaceAfter: 0,
                    firstLineIndentMm: 0,
                  },
                  content: [
                    {
                      type: 'text',
                      marks: [{ type: 'bold' }],
                      text: "[Quyền hạn ký nếu có căn cứ]",
                    },
                  ],
                },
                {
                  type: 'paragraph',
                  attrs: {
                    textAlign: 'center',
                    fontFamily: 'Times New Roman',
                    fontSize: 13,
                    lineSpacing: 1.15,
                    spaceBefore: 2,
                    spaceAfter: 0,
                    firstLineIndentMm: 0,
                  },
                  content: [
                    {
                      type: 'text',
                      marks: [{ type: 'bold' }],
                      text: "[Chức vụ người ký]",
                    },
                  ],
                },
                {
                  type: 'paragraph',
                  attrs: {
                    textAlign: 'center',
                    fontFamily: 'Times New Roman',
                    fontSize: 13,
                    lineSpacing: 1.0,
                    spaceBefore: 0,
                    spaceAfter: 0,
                    firstLineIndentMm: 0,
                  },
                  content: [
                    {
                      type: 'text',
                      marks: [{ type: 'italic' }],
                      text: "[Ký, ghi rõ họ tên]",
                    },
                  ],
                },
                {
                  type: 'paragraph',
                  attrs: {
                    textAlign: 'center',
                    fontFamily: 'Times New Roman',
                    fontSize: 13,
                    lineSpacing: 1.15,
                    spaceBefore: 0,
                    spaceAfter: 0,
                    firstLineIndentMm: 0,
                  },
                  content: [
                    {
                      type: 'text',
                      marks: [{ type: 'bold' }],
                      text: "[Họ và tên người có thẩm quyền ký]",
                    },
                  ],
                }
              ],
            },
          ],
        },
      ],
    },
  ],
};
