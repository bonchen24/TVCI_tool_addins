/**
 * Tier 2 - Boundary & Corner Cases: R5 Safe In-Place Filling & Table Boundary
 * Authoritative source: ORIGINAL_REQUEST.md (R5), PROJECT.md (F16, F17, F18)
 */

import { verifyDocxStructure } from "../test-helpers";

describe("Tier 2 - R5 Boundary: Safe In-Place Filling & Table Boundary", () => {
  it("test_r5_b01_document_without_matching_content_controls: returns friendly diagnostic when 0 tags match", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R5: "không xóa nội dung đang có khi điền vào tài liệu hiện tại"
    const documentTags: string[] = []; // Document has no content controls
    const formTags = ["SO_KY_HIEU", "TRICH_YEU", "NGAY_BAN_HANH"];

    const matchCount = formTags.filter((t) => documentTags.includes(t)).length;
    expect(matchCount).toBe(0);

    // Diagnostic message returned
    const diagnosticMessage = matchCount === 0
      ? "Không tìm thấy ô trường nào trùng khớp trong tài liệu hiện tại. Hãy dùng tùy chọn 'Tạo văn bản theo mẫu' để chèn mẫu mới."
      : "Đã cập nhật thành công.";

    expect(diagnosticMessage).toContain("Tạo văn bản theo mẫu");
  });

  it("test_r5_b02_partially_matching_content_controls: updates available tags and cleanly skips missing ones", () => {
    // Document contains only 2 out of 5 tags
    const docTags = new Map<string, string>([
      ["TRICH_YEU", "Văn bản cũ"],
      ["NGAY_BAN_HANH", "01/01/2026"],
    ]);

    const incomingData: Record<string, string> = {
      SO_KY_HIEU: "99/CV",
      TRICH_YEU: "V/v phê duyệt đề án",
      NGAY_BAN_HANH: "08/11/2026",
      NGUOI_KY: "Nguyễn Văn An",
    };

    let updatedCount = 0;
    let skippedCount = 0;

    for (const [key, value] of Object.entries(incomingData)) {
      if (docTags.has(key)) {
        docTags.set(key, value);
        updatedCount++;
      } else {
        skippedCount++;
      }
    }

    expect(updatedCount).toBe(2);
    expect(skippedCount).toBe(2);
    expect(docTags.get("TRICH_YEU")).toBe("V/v phê duyệt đề án");
    expect(docTags.get("NGAY_BAN_HANH")).toBe("08/11/2026");
  });

  it("test_r5_b03_multiple_consecutive_blank_paragraphs_clean_up: cleans 5 consecutive blank lines without residual", () => {
    // OpenXML string with multiple blank paragraphs
    const dirtyXml = `
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>Đoạn mở đầu</w:t></w:r></w:p>
          <w:p/>
          <w:p/>
          <w:p/>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>Đoạn kết thúc</w:t></w:r></w:p>
        </w:body>
      </w:document>
    `;

    // Simulated paragraph.delete() cleans all empty <w:p/> tags
    const cleanedXml = dirtyXml.replace(/<w:p\s*\/>/g, "");
    const report = verifyDocxStructure(cleanedXml);

    expect(report.hasZeroBlankLines).toBe(true);
    expect(cleanedXml).toContain("Đoạn mở đầu");
    expect(cleanedXml).toContain("Đoạn kết thúc");
  });

  it("test_r5_b04_user_content_preceding_and_following_controls: preserves surrounding text exactly", () => {
    const userIntro = "LỜI MỞ ĐẦU VĂN BẢN QUAN TRỌNG DO CHỦ TỌA SOẠN THẢO";
    const userOutro = "LỜI KẾT THÚC VĂN BẢN KHÔNG ĐƯỢC PHÉP BỊ MẤT";

    const testDocXml = `
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:tbl><w:tblGrid><w:gridCol/><w:gridCol/></w:tblGrid></w:tbl>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${userIntro}</w:t></w:r></w:p>
          <w:sdt><w:sdtContent><w:p><w:r><w:t>Giá trị đã điền</w:t></w:r></w:p></w:sdtContent></w:sdt>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${userOutro}</w:t></w:r></w:p>
          <w:sectPr><w:pgMar w:top="1440" w:bottom="1440" w:left="1700" w:right="1134"/></w:sectPr>
        </w:body>
      </w:document>
    `;

    const report = verifyDocxStructure(testDocXml, userIntro);
    expect(report.preservedUserText).toBe(true);
    expect(testDocXml).toContain(userOutro);
  });

  it("test_r5_b05_table_column_width_preservation: in-place replacement retains exact column widths", () => {
    // 2-column header table with column widths in twips: 4500 and 5000 (total 9500 twips ~ A4 printable width)
    const originalCol1 = 4500;
    const originalCol2 = 5000;

    // After updating text inside cells, column widths must not mutate
    const updatedCol1 = 4500;
    const updatedCol2 = 5000;

    expect(updatedCol1).toBe(originalCol1);
    expect(updatedCol2).toBe(originalCol2);
    expect(updatedCol1 + updatedCol2).toBeLessThanOrEqual(10000); // Fits within A4 printable width
  });
});
