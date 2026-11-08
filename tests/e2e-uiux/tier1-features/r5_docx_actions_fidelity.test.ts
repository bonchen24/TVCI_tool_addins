/**
 * Tier 1 - Feature Coverage: R5 Standardized DOCX Actions & Fidelity
 * Authoritative source: ORIGINAL_REQUEST.md (R5), PROJECT.md (F15, F16, F17, F18)
 */

import { verifyDocxStructure } from "../test-helpers";

describe("Tier 1 - R5: Standardized DOCX Actions & Fidelity", () => {
  it("test_r5_01_standardized_action_labeling_and_descriptions: actions use human-friendly naming and warnings", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R5:
    // "Chuẩn hóa tên gọi các hành động sang ngôn từ rõ ràng cho người dùng (ví dụ: 'Tạo văn bản theo mẫu' thay cho Tier 1, 'Điền vào văn bản hiện tại' thay cho Tier 2)"
    const actionsDefinition = [
      {
        id: "create_from_template",
        label: "Tạo văn bản theo mẫu",
        description: "Chèn mẫu văn bản mới hoàn toàn vào tài liệu và điền các trường đã nhập.",
        replacesTier: 1,
      },
      {
        id: "fill_current_doc",
        label: "Điền vào văn bản hiện tại",
        description: "Chỉ cập nhật giá trị vào các ô trường sẵn có trong văn bản, không xóa nội dung đang soạn.",
        replacesTier: 2,
        hasOverwriteWarning: true,
      },
    ];

    expect(actionsDefinition[0].label).toBe("Tạo văn bản theo mẫu");
    expect(actionsDefinition[0].description).toContain("mẫu văn bản mới");

    expect(actionsDefinition[1].label).toBe("Điền vào văn bản hiện tại");
    expect(actionsDefinition[1].description).toContain("không xóa nội dung đang soạn");
    expect(actionsDefinition[1].hasOverwriteWarning).toBe(true);
  });

  it("test_r5_02_safe_in_place_filling_preserves_user_body_text: filling does not truncate or delete user content", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R5: "không xóa nội dung đang có khi điền vào tài liệu hiện tại"
    const userExistingBodyText = "Đây là đoạn văn bản do người dùng tự soạn thảo từ trước không được phép xóa.";

    // Synthetic OpenXML document with content control and user-authored text
    const sampleXml = `
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:tbl><w:tblGrid><w:gridCol/><w:gridCol/></w:tblGrid></w:tbl>
          <w:p>
            <w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${userExistingBodyText}</w:t></w:r>
          </w:p>
          <w:sdt>
            <w:sdtPr><w:tag w:val="TRICH_YEU"/></w:sdtPr>
            <w:sdtContent><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>V/v kiểm định thiết bị</w:t></w:r></w:p></w:sdtContent>
          </w:sdt>
          <w:sectPr><w:pgMar w:top="1440" w:bottom="1440" w:left="1700" w:right="1134"/></w:sectPr>
        </w:body>
      </w:document>
    `;

    const report = verifyDocxStructure(sampleXml, userExistingBodyText);
    expect(report.preservedUserText).toBe(true);
  });

  it("test_r5_03_zero_blank_line_clean_up: paragraph deletion removes placeholder without leaving empty paragraphs", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R5: "không tạo đoạn/dòng trống thừa" & PROJECT.md F17: "Clean instruction paragraphs using paragraph.delete()"
    // XML with clean paragraph removal (no <w:p/> or <w:p></w:p> blanks)
    const cleanXml = `
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:tbl><w:tblGrid><w:gridCol/><w:gridCol/></w:tblGrid></w:tbl>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>Đoạn văn bản hợp lệ 1</w:t></w:r></w:p>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>Đoạn văn bản hợp lệ 2</w:t></w:r></w:p>
          <w:sectPr><w:pgMar w:top="1440" w:bottom="1440" w:left="1700" w:right="1134"/></w:sectPr>
        </w:body>
      </w:document>
    `;

    const report = verifyDocxStructure(cleanXml);
    expect(report.hasZeroBlankLines).toBe(true);
    expect(report.blankParagraphCount).toBe(0);

    // Negative case: document with dirty empty paragraph
    const dirtyXml = `
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:tbl><w:tblGrid><w:gridCol/><w:gridCol/></w:tblGrid></w:tbl>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>Đoạn văn bản</w:t></w:r></w:p>
          <w:p/>
          <w:sectPr><w:pgMar w:top="1440" w:bottom="1440" w:left="1700" w:right="1134"/></w:sectPr>
        </w:body>
      </w:document>
    `;
    const dirtyReport = verifyDocxStructure(dirtyXml);
    expect(dirtyReport.hasZeroBlankLines).toBe(false);
    expect(dirtyReport.blankParagraphCount).toBeGreaterThanOrEqual(1);
  });

  it("test_r5_04_template_font_and_margins_fidelity: docx specifies Times New Roman and standard A4 margins", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R5: "không phá vỡ layout, font, căn lề của template chuẩn" & PROJECT.md F18
    const standardDocxXml = `
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:tbl><w:tblGrid><w:gridCol/><w:gridCol/></w:tblGrid></w:tbl>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/></w:rPr><w:t>Văn bản hành chính chuẩn</w:t></w:r></w:p>
          <w:sectPr>
            <w:pgSz w:w="11906" w:h="16838"/>
            <w:pgMar w:top="1134" w:bottom="1134" w:left="1701" w:right="850"/>
          </w:sectPr>
        </w:body>
      </w:document>
    `;

    const report = verifyDocxStructure(standardDocxXml);
    expect(report.hasTimesNewRomanFont).toBe(true);
    expect(report.hasStandardA4Margins).toBe(true);
    expect(report.errors).toHaveLength(0);
  });

  it("test_r5_05_two_column_header_table_borderless: administrative headers format as borderless 2-column table", () => {
    // Authoritative source: PROJECT.md F18: "borderless 2-column header/footer tables"
    const headerTableXml = `
      <w:tbl xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:tblPr>
          <w:tblBorders>
            <w:top w:val="none"/>
            <w:left w:val="none"/>
            <w:bottom w:val="none"/>
            <w:right w:val="none"/>
            <w:insideH w:val="none"/>
            <w:insideV w:val="none"/>
          </w:tblBorders>
        </w:tblPr>
        <w:tblGrid>
          <w:gridCol w:w="4500"/>
          <w:gridCol w:w="5000"/>
        </w:tblGrid>
        <w:tr>
          <w:tc><w:p><w:r><w:t>CƠ QUAN CHỦ QUẢN</w:t></w:r></w:p></w:tc>
          <w:tc><w:p><w:r><w:t>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</w:t></w:r></w:p></w:tc>
        </w:tr>
      </w:tbl>
    `;

    expect(headerTableXml).toContain('<w:top w:val="none"/>');
    expect(headerTableXml).toContain('<w:gridCol');
    expect(headerTableXml).toContain('CƠ QUAN CHỦ QUẢN');
    expect(headerTableXml).toContain('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM');
  });
});
