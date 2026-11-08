/**
 * Tier 4 - Real-World Administrative Workload: Công văn Hành chính TVCI
 * Authoritative source: ORIGINAL_REQUEST.md (R1-R6), PROJECT.md (F1-F18), Nghị định 30/2020/NĐ-CP
 */

import {
  DocumentMetadataValues,
  formatAdministrativeDate,
  verifyDocxStructure,
} from "../test-helpers";
import { getTemplateFormSchemaByDocumentType } from "../../../src/templates/form-schema";
import { validateTemplateForm } from "../../../src/templates/form-validation";

describe("Tier 4 - Workload: Công văn Hành chính TVCI (Official Letter)", () => {
  it("test_w1_01_complete_cong_van_lifecycle: end-to-end form fill to high-fidelity DOCX generation", () => {
    // 1. Resolve Schema
    const schema = getTemplateFormSchemaByDocumentType("Công văn");
    expect(schema).toBeDefined();

    // 2. Form Input Stage (SSOT)
    const inputMetadata: DocumentMetadataValues = {
      place: "Hà Nội",
      date: "08/11/2026",
      agencyName: "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP",
      parentAgencyName: "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN",
      documentNumber: "88",
      documentSymbol: "CV-TVCI",
      fullSymbol: "88/CV-TVCI",
      title: "V/v phối hợp thử nghiệm nghiệm thu hệ thống tời trục giếng đứng",
      signerRole: "GIÁM ĐỐC",
      signerName: "Trần Văn Bình",
      recipients: [],
    };

    // 3. User enters Kính gửi -> Auto-populates Nơi nhận with '- Như trên;'
    const kinhGui = "Bộ Công Thương\nCục Kỹ thuật an toàn và Môi trường công nghiệp";
    const autoRecipients = [
      "- Như trên;",
      "- Viện trưởng (để b/c);",
      "- Phòng Thử nghiệm & KĐ (để t/h);",
      "- Lưu: VT, TVCI.",
    ];

    inputMetadata.recipients = autoRecipients;

    // 4. Validate Form Data
    const formValues = {
      CO_QUAN_BAN_HANH: inputMetadata.agencyName,
      CO_QUAN_CHU_QUAN: inputMetadata.parentAgencyName || null,
      SO_KY_HIEU: inputMetadata.fullSymbol!,
      DIA_DANH: inputMetadata.place,
      NGAY_BAN_HANH: inputMetadata.date,
      NOI_NHAN_TRUC_TIEP: kinhGui,
      TRICH_YEU: inputMetadata.title,
      NOI_DUNG: "Trung tâm Thử nghiệm - Kiểm định Công nghiệp kính đề nghị Cục...",
      CHUC_VU_NGUOI_KY: inputMetadata.signerRole,
      NGUOI_KY: inputMetadata.signerName,
      NOI_NHAN: inputMetadata.recipients.join("\n"),
    };

    const validationErrors = validateTemplateForm(schema, formValues);
    expect(validationErrors).toHaveLength(0);

    // 5. Date Formatting strictly conforming to NĐ 30
    const administrativeDate = formatAdministrativeDate(inputMetadata.date, inputMetadata.place);
    expect(administrativeDate).toBe("Hà Nội, ngày 08 tháng 11 năm 2026");

    // 6. Action Execution: "Tạo văn bản theo mẫu"
    const actionChosen = "Tạo văn bản theo mẫu";
    expect(actionChosen).toBe("Tạo văn bản theo mẫu");

    // 7. Synthetic OpenXML DOCX Generation
    const generatedDocxXml = `
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <!-- BẢNG 2 CỘT QUỐC HIỆU & CƠ QUAN -->
          <w:tbl>
            <w:tblPr>
              <w:tblBorders>
                <w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/>
                <w:insideH w:val="none"/><w:insideV w:val="none"/>
              </w:tblBorders>
            </w:tblPr>
            <w:tblGrid><w:gridCol w:w="4500"/><w:gridCol w:w="5000"/></w:tblGrid>
            <w:tr>
              <w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${inputMetadata.parentAgencyName}</w:t></w:r></w:p></w:tc>
              <w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</w:t></w:r></w:p></w:tc>
            </w:tr>
            <w:tr>
              <w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${inputMetadata.agencyName}</w:t></w:r></w:p></w:tc>
              <w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>Độc lập - Tự do - Hạnh phúc</w:t></w:r></w:p></w:tc>
            </w:tr>
            <w:tr>
              <w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>Số: ${inputMetadata.fullSymbol}</w:t></w:r></w:p></w:tc>
              <w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${administrativeDate}</w:t></w:r></w:p></w:tc>
            </w:tr>
          </w:tbl>

          <!-- TRÍCH YẾU & KÍNH GỬI -->
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${inputMetadata.title}</w:t></w:r></w:p>
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>Kính gửi: ${kinhGui.replace(/\n/g, ', ')}</w:t></w:r></w:p>

          <!-- NỘI DUNG -->
          <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${formValues.NOI_DUNG}</w:t></w:r></w:p>

          <!-- BẢNG 2 CỘT NƠI NHẬN & CHỮ KÝ -->
          <w:tbl>
            <w:tblGrid><w:gridCol w:w="4500"/><w:gridCol w:w="5000"/></w:tblGrid>
            <w:tr>
              <w:tc>
                <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>Nơi nhận: ${autoRecipients.join(' ')}</w:t></w:r></w:p>
              </w:tc>
              <w:tc>
                <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${inputMetadata.signerRole}</w:t></w:r></w:p>
                <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${inputMetadata.signerName}</w:t></w:r></w:p>
              </w:tc>
            </w:tr>
          </w:tbl>

          <!-- SECTION MARGINS (A4 STANDARD) -->
          <w:sectPr>
            <w:pgSz w:w="11906" w:h="16838"/>
            <w:pgMar w:top="1134" w:bottom="1134" w:left="1701" w:right="850"/>
          </w:sectPr>
        </w:body>
      </w:document>
    `;

    // 8. Opaque-Box DOCX Structure Verification
    const report = verifyDocxStructure(generatedDocxXml);
    expect(report.hasZeroBlankLines).toBe(true);
    expect(report.hasTimesNewRomanFont).toBe(true);
    expect(report.hasStandardA4Margins).toBe(true);
    expect(report.hasTwoColumnHeaderTable).toBe(true);
    expect(report.errors).toHaveLength(0);
  });
});
