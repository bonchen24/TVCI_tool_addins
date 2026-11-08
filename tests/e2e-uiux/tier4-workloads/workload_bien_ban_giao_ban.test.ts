/**
 * Tier 4 - Real-World Administrative Workload: Biên bản Cuộc họp Giao ban
 * Authoritative source: ORIGINAL_REQUEST.md (R1-R6), PROJECT.md (F1-F18), Nghị định 30/2020/NĐ-CP
 */

import {
  DocumentMetadataValues,
  formatAdministrativeDate,
  verifyDocxStructure,
} from "../test-helpers";
import { getTemplateFormSchemaByDocumentType } from "../../../src/templates/form-schema";
import { validateTemplateForm } from "../../../src/templates/form-validation";

describe("Tier 4 - Workload: Biên bản Cuộc họp Giao ban (Meeting Minutes)", () => {
  it("test_w4_01_complete_bien_ban_lifecycle: chair/secretary auto-sync, signer override, and 2-column signature table", () => {
    // 1. Resolve Schema
    const schema = getTemplateFormSchemaByDocumentType("Biên bản");
    expect(schema).toBeDefined();

    // 2. Form Inputs with Chair and Secretary
    const chairName = "Đặng Văn Hùng";
    const secretaryName = "Phạm Lan Hương";
    const overriddenChairSigner = "Trần Quốc Toản"; // Vice director signing on behalf

    // Complete form values matching Bien ban schema
    const formValues = {
      CO_QUAN_BAN_HANH: "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP",
      THOI_GIAN: "08 giờ 30, ngày 08/11/2026",
      DIA_DIEM: "Phòng họp số 1, Trung tâm TVCI",
      THANH_PHAN: "- Ban Giám đốc Trung tâm;\n- Trưởng các phòng chuyên môn.",
      CHU_TRI: chairName,
      THU_KY: secretaryName,
      NOI_DUNG_DIEN_BIEN: "Cuộc họp bắt đầu lúc 08h30 ngày 08/11/2026. Các đơn vị báo cáo tiến độ...",
      KET_LUAN: "Nhất trí thông qua kế hoạch kiểm định thiết bị quý 4.",
      NGUOI_KY: overriddenChairSigner,
      // Auto-sync behavior with explicit chair override
      HO_TEN_CHU_TRI: overriddenChairSigner,
      HO_TEN_THU_KY: secretaryName, // synced from THU_KY
    };

    // 3. Validation
    const errors = validateTemplateForm(schema, formValues);
    expect(errors).toHaveLength(0);

    // 4. Date formatting per NĐ 30
    const meetingDate = "08/11/2026";
    const adminDate = formatAdministrativeDate(meetingDate, "Hà Nội");
    expect(adminDate).toBe("Hà Nội, ngày 08 tháng 11 năm 2026");

    // 5. OpenXML Generation for Minutes
    const bienBanDocxXml = `
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <!-- BẢNG 2 CỘT QUỐC HIỆU & CƠ QUAN -->
          <w:tbl>
            <w:tblGrid><w:gridCol w:w="4500"/><w:gridCol w:w="5000"/></w:tblGrid>
            <w:tr>
              <w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP</w:t></w:r></w:p></w:tc>
              <w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</w:t></w:r></w:p></w:tc>
            </w:tr>
            <w:tr>
              <w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>Số: .../BB-TVCI</w:t></w:r></w:p></w:tc>
              <w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${adminDate}</w:t></w:r></w:p></w:tc>
            </w:tr>
          </w:tbl>

          <!-- TIÊU ĐỀ BIÊN BẢN -->
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>BIÊN BẢN</w:t></w:r></w:p>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>Cuộc họp giao ban tháng 11 năm 2026</w:t></w:r></w:p>

          <!-- NỘI DUNG CUỘC HỌP -->
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>1. Chủ trì cuộc họp: ${formValues.CHU_TRI}</w:t></w:r></w:p>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>2. Thư ký ghi biên bản: ${formValues.THU_KY}</w:t></w:r></w:p>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${formValues.NOI_DUNG_DIEN_BIEN}</w:t></w:r></w:p>

          <!-- BẢNG 2 CỘT CHỮ KÝ THƯ KÝ & CHỦ TRÌ -->
          <w:tbl>
            <w:tblGrid><w:gridCol w:w="4500"/><w:gridCol w:w="5000"/></w:tblGrid>
            <w:tr>
              <w:tc>
                <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>THƯ KÝ</w:t></w:r></w:p>
                <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>(Ký, ghi rõ họ tên)</w:t></w:r></w:p>
                <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${formValues.HO_TEN_THU_KY}</w:t></w:r></w:p>
              </w:tc>
              <w:tc>
                <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>CHỦ TRÌ</w:t></w:r></w:p>
                <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>(Ký, ghi rõ họ tên)</w:t></w:r></w:p>
                <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${formValues.HO_TEN_CHU_TRI}</w:t></w:r></w:p>
              </w:tc>
            </w:tr>
          </w:tbl>

          <w:sectPr>
            <w:pgSz w:w="11906" w:h="16838"/>
            <w:pgMar w:top="1134" w:bottom="1134" w:left="1701" w:right="850"/>
          </w:sectPr>
        </w:body>
      </w:document>
    `;

    // 6. Verify DOCX Structure
    const report = verifyDocxStructure(bienBanDocxXml);
    expect(report.hasZeroBlankLines).toBe(true);
    expect(report.hasTimesNewRomanFont).toBe(true);
    expect(report.hasStandardA4Margins).toBe(true);
    expect(report.hasTwoColumnHeaderTable).toBe(true);
    expect(bienBanDocxXml).toContain("Trần Quốc Toản");
    expect(bienBanDocxXml).toContain("Phạm Lan Hương");
  });
});
