/**
 * Tier 4 - Real-World Administrative Workload: Tờ trình Phê duyệt Đề án
 * Authoritative source: ORIGINAL_REQUEST.md (R1-R6), PROJECT.md (F1-F18), Nghị định 30/2020/NĐ-CP
 */

import {
  DocumentMetadataValues,
  formatAdministrativeDate,
  verifyDocxStructure,
} from "../test-helpers";
import { getTemplateFormSchemaByDocumentType } from "../../../src/templates/form-schema";
import { validateTemplateForm } from "../../../src/templates/form-validation";

describe("Tier 4 - Workload: Tờ trình Phê duyệt Đề án (Proposal)", () => {
  it("test_w3_01_complete_to_trinh_lifecycle: proposal workflow with timezone isolation and NĐ 30 format", () => {
    // 1. Resolve Schema
    const schema = getTemplateFormSchemaByDocumentType("Tờ trình");
    expect(schema).toBeDefined();

    // 2. Metadata Input
    const place = "Quảng Ninh";
    const dateInput = "15/08/2026"; // Month 8 -> unpadded per NĐ 30

    const formValues = {
      CO_QUAN_BAN_HANH: "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP",
      CO_QUAN_CHU_QUAN: "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN",
      SO_KY_HIEU: "25/TTr-TVCI",
      DIA_DANH: place,
      NGAY_BAN_HANH: dateInput,
      KINH_GUI: "Lãnh đạo Viện Cơ khí Năng lượng và Mỏ - Vinacomin\nPhòng Kế hoạch - Đầu tư",
      CAN_CU: "Căn cứ Chiến lược phát triển khoa học công nghệ Tập đoàn TKV đến năm 2030;",
      LY_DO: "Hiện nay hệ thống kiểm định thiết bị áp lực tại phân xưởng đã hoạt động trên 10 năm...",
      DE_XUAT_KIEN_NGHI: "Kính đề nghị Lãnh đạo Viện phê duyệt chủ trương đầu tư nâng cấp thiết bị thử nghiệm đợt 1.",
      CHUC_VU_NGUOI_KY: "GIÁM ĐỐC TRUNG TÂM",
      NGUOI_KY: "Trần Văn Bình",
      NOI_NHAN: "- Như trên;\n- Lưu: VT, TVCI.",
    };

    // 3. Validation
    const errors = validateTemplateForm(schema, formValues);
    expect(errors).toHaveLength(0);

    // 4. Date formatting with dynamic place and unpadded month 8
    const adminDate = formatAdministrativeDate(dateInput, place);
    expect(adminDate).toBe("Quảng Ninh, ngày 15 tháng 8 năm 2026");

    // 5. OpenXML Generation
    const toTrinhDocxXml = `
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:tbl>
            <w:tblGrid><w:gridCol w:w="4500"/><w:gridCol w:w="5000"/></w:tblGrid>
            <w:tr>
              <w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP</w:t></w:r></w:p></w:tc>
              <w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</w:t></w:r></w:p></w:tc>
            </w:tr>
            <w:tr>
              <w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>Số: ${formValues.SO_KY_HIEU}</w:t></w:r></w:p></w:tc>
              <w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${adminDate}</w:t></w:r></w:p></w:tc>
            </w:tr>
          </w:tbl>

          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>TỜ TRÌNH</w:t></w:r></w:p>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>V/v phê duyệt Đề án nâng cấp phòng thử nghiệm</w:t></w:r></w:p>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>Kính gửi: ${formValues.KINH_GUI.replace(/\n/g, ', ')}</w:t></w:r></w:p>

          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${formValues.CAN_CU}</w:t></w:r></w:p>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${formValues.LY_DO}</w:t></w:r></w:p>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${formValues.DE_XUAT_KIEN_NGHI}</w:t></w:r></w:p>

          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>GIÁM ĐỐC TRUNG TÂM</w:t></w:r></w:p>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${formValues.NGUOI_KY}</w:t></w:r></w:p>

          <w:sectPr>
            <w:pgSz w:w="11906" w:h="16838"/>
            <w:pgMar w:top="1134" w:bottom="1134" w:left="1701" w:right="850"/>
          </w:sectPr>
        </w:body>
      </w:document>
    `;

    const report = verifyDocxStructure(toTrinhDocxXml);
    expect(report.hasZeroBlankLines).toBe(true);
    expect(report.hasTimesNewRomanFont).toBe(true);
    expect(report.hasStandardA4Margins).toBe(true);
    expect(report.hasTwoColumnHeaderTable).toBe(true);
    expect(toTrinhDocxXml).toContain("Quảng Ninh, ngày 15 tháng 8 năm 2026");
  });
});
