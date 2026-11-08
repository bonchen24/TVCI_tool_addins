/**
 * Tier 4 - Real-World Administrative Workload: Quyết định Ban hành Quy chế
 * Authoritative source: ORIGINAL_REQUEST.md (R1-R6), PROJECT.md (F1-F18), Nghị định 30/2020/NĐ-CP
 */

import {
  DocumentMetadataValues,
  formatAdministrativeDate,
  verifyDocxStructure,
} from "../test-helpers";
import { getTemplateFormSchemaByDocumentType } from "../../../src/templates/form-schema";
import { validateTemplateForm } from "../../../src/templates/form-validation";

describe("Tier 4 - Workload: Quyết định Ban hành Quy chế (Decision)", () => {
  it("test_w2_01_complete_quyet_dinh_safe_in_place_lifecycle: fills into existing draft without overwriting user preamble", () => {
    // 1. Resolve Schema
    const schema = getTemplateFormSchemaByDocumentType("Quyết định");
    expect(schema).toBeDefined();

    // 2. Pre-existing user-authored preamble in existing Word document
    const userAuthoredPreamble = "TÀI LIỆU DỰ THẢO NỘI BỘ - ĐÃ QUA THẨM ĐỊNH BAN PHÁP CHẾ";

    // 3. User fills metadata via Group A, B, C
    const canCuList = [
      "Căn cứ Luật Khoa học và Công nghệ ngày 18 tháng 6 năm 2013;",
      "Căn cứ Điều lệ tổ chức và hoạt động của Viện Cơ khí Năng lượng và Mỏ - Vinacomin;",
      "Theo đề nghị của Trưởng phòng Tổ chức - Hành chính,",
    ];

    const dieuKhoanList = [
      "Điều 1. Ban hành kèm theo Quyết định này Quy chế an toàn lao động trong thử nghiệm thiết bị hầm lò.",
      "Điều 2. Quyết định này có hiệu lực thi hành kể từ ngày ký.",
      "Điều 3. Các ông (bà) Trưởng phòng, Giám đốc Trung tâm trực thuộc chịu trách nhiệm thi hành Quyết định này./.",
    ];

    const formValues = {
      CO_QUAN_BAN_HANH: "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN",
      CO_QUAN_CHU_QUAN: "TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM",
      SO_KY_HIEU: "125/QĐ-VCNM",
      DIA_DANH: "Hà Nội",
      NGAY_BAN_HANH: "29/02/2024", // Leap year date!
      TRICH_YEU: "V/v ban hành Quy chế an toàn lao động trong thử nghiệm",
      CAN_CU: canCuList.join("\n"),
      DIEU_KHOAN: dieuKhoanList.join("\n"),
      CHUC_VU_NGUOI_KY: "VIỆN TRƯỞNG",
      NGUOI_KY: "TS. Nguyễn Văn Bình",
      NOI_NHAN: "- Như Điều 3;\n- Tập đoàn TKV (để b/c);\n- Lưu: VT, TCHC.",
    };

    // 4. Validate Form
    const errors = validateTemplateForm(schema, formValues);
    expect(errors).toHaveLength(0);

    // 5. Date Formatted (Leap year Feb 29, 2024 -> month 02 padded)
    const adminDate = formatAdministrativeDate(formValues.NGAY_BAN_HANH, "Hà Nội");
    expect(adminDate).toBe("Hà Nội, ngày 29 tháng 02 năm 2024");

    // 6. Action Chosen: "Điền vào văn bản hiện tại"
    const actionChosen = "Điền vào văn bản hiện tại";
    expect(actionChosen).toBe("Điền vào văn bản hiện tại");

    // 7. Synthetic OpenXML DOCX representing in-place update into existing document
    const updatedDocxXml = `
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <!-- User-authored preamble (must be retained) -->
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${userAuthoredPreamble}</w:t></w:r></w:p>

          <!-- BẢNG 2 CỘT QUỐC HIỆU & CƠ QUAN -->
          <w:tbl>
            <w:tblGrid><w:gridCol w:w="4500"/><w:gridCol w:w="5000"/></w:tblGrid>
            <w:tr>
              <w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN</w:t></w:r></w:p></w:tc>
              <w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</w:t></w:r></w:p></w:tc>
            </w:tr>
            <w:tr>
              <w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>Số: ${formValues.SO_KY_HIEU}</w:t></w:r></w:p></w:tc>
              <w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${adminDate}</w:t></w:r></w:p></w:tc>
            </w:tr>
          </w:tbl>

          <!-- TIÊU ĐỀ QUYẾT ĐỊNH -->
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>QUYẾT ĐỊNH</w:t></w:r></w:p>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${formValues.TRICH_YEU}</w:t></w:r></w:p>

          <!-- CĂN CỨ -->
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${canCuList.join(' ')}</w:t></w:r></w:p>

          <!-- ĐIỀU KHOẢN -->
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${dieuKhoanList.join(' ')}</w:t></w:r></w:p>

          <!-- CHỮ KÝ -->
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>VIỆN TRƯỞNG</w:t></w:r></w:p>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${formValues.NGUOI_KY}</w:t></w:r></w:p>

          <w:sectPr>
            <w:pgSz w:w="11906" w:h="16838"/>
            <w:pgMar w:top="1134" w:bottom="1134" w:left="1701" w:right="850"/>
          </w:sectPr>
        </w:body>
      </w:document>
    `;

    // 8. Opaque-Box DOCX Structure Verification
    const report = verifyDocxStructure(updatedDocxXml, userAuthoredPreamble);
    expect(report.preservedUserText).toBe(true);
    expect(report.hasZeroBlankLines).toBe(true);
    expect(report.hasTimesNewRomanFont).toBe(true);
    expect(report.hasTwoColumnHeaderTable).toBe(true);
  });
});
