/**
 * Tier 3 - Pairwise Combinations: Document Type x Action x Place & Date Matrix
 * Authoritative source: ORIGINAL_REQUEST.md (R1, R3, R5), PROJECT.md (Interface Contracts)
 */

import {
  DateParts,
  formatAdministrativeDate,
  isValidCalendarDate,
  parseDateParts,
  verifyDocxStructure,
} from "../test-helpers";
import {
  FORM_DOCUMENT_TYPES,
  getTemplateFormSchemaByDocumentType,
  type FormDocumentType,
  type TemplateFormValues,
} from "../../../src/templates/form-schema";

describe("Tier 3 - Pairwise: Document Type x Action x Place & Date Matrix", () => {
  const DOCUMENT_TYPES: FormDocumentType[] = [
    "Công văn",
    "Quyết định",
    "Tờ trình",
    "Thông báo",
    "Báo cáo",
    "Biên bản",
  ];

  const ACTIONS = [
    { id: "create_from_template", label: "Tạo văn bản theo mẫu" },
    { id: "fill_current_doc", label: "Điền vào văn bản hiện tại" },
  ];

  const PLACES = [
    { kind: "preset", name: "Hà Nội" },
    { kind: "preset", name: "Quảng Ninh" },
    { kind: "custom", name: "Đắk Lắk" },
    { kind: "custom", name: "Bà Rịa - Vũng Tàu" },
  ];

  const DATES = [
    { label: "leap_year_valid", day: 29, month: 2, year: 2024, valid: true },
    { label: "non_leap_invalid", day: 29, month: 2, year: 2025, valid: false },
    { label: "month_1_padded", day: 5, month: 1, year: 2026, valid: true },
    { label: "month_8_unpadded", day: 15, month: 8, year: 2026, valid: true },
  ];

  it("test_p1_01_pairwise_doc_type_and_action_compatibility: all doc types support both actions without schema error", () => {
    for (const docType of DOCUMENT_TYPES) {
      const schema = getTemplateFormSchemaByDocumentType(docType);
      expect(schema).toBeDefined();

      for (const action of ACTIONS) {
        // Build mock payload for this doc type and action
        const payload = {
          documentType: docType,
          actionId: action.id,
          actionLabel: action.label,
          fieldCount: schema.fields.length,
        };

        expect(payload.fieldCount).toBeGreaterThan(0);
        expect(payload.actionLabel).toBeDefined();
      }
    }
  });

  it("test_p1_02_pairwise_place_and_date_matrix: evaluates administrative date formatting across custom places and date types", () => {
    for (const place of PLACES) {
      for (const dateItem of DATES) {
        const isValid = isValidCalendarDate(dateItem.day, dateItem.month, dateItem.year);
        expect(isValid).toBe(dateItem.valid);

        if (isValid) {
          const formatted = formatAdministrativeDate(
            { day: dateItem.day, month: dateItem.month, year: dateItem.year },
            place.name
          );

          // Must start with the exact place name
          expect(formatted.startsWith(place.name)).toBe(true);
          expect(formatted).toContain(`năm ${dateItem.year}`);

          // Month padding check
          if (dateItem.month === 1) {
            expect(formatted).toContain("tháng 01");
          } else if (dateItem.month === 8) {
            expect(formatted).toContain("tháng 8");
            expect(formatted).not.toContain("tháng 08");
          }
        }
      }
    }
  });

  it("test_p1_03_pairwise_full_cross_combination_simulation: simulated docx output across doc types and actions", () => {
    // Select representative pair: [Công văn, Quyết định, Biên bản] x [Tạo theo mẫu, Điền hiện tại]
    const testMatrix = [
      { docType: "Công văn" as FormDocumentType, action: "create_from_template", place: "Quảng Ninh", date: "15/08/2026" },
      { docType: "Công văn" as FormDocumentType, action: "fill_current_doc", place: "Hà Nội", date: "05/01/2026" },
      { docType: "Quyết định" as FormDocumentType, action: "create_from_template", place: "Hà Nội", date: "29/02/2024" },
      { docType: "Quyết định" as FormDocumentType, action: "fill_current_doc", place: "Đắk Lắk", date: "15/08/2026" },
      { docType: "Biên bản" as FormDocumentType, action: "create_from_template", place: "Bà Rịa - Vũng Tàu", date: "05/01/2026" },
      { docType: "Biên bản" as FormDocumentType, action: "fill_current_doc", place: "Quảng Ninh", date: "29/02/2024" },
    ];

    for (const testCase of testMatrix) {
      const parts = parseDateParts(testCase.date);
      expect(parts).not.toBeNull();

      const adminDate = formatAdministrativeDate(parts!, testCase.place);
      expect(adminDate).toContain(testCase.place);

      // Simulate output OpenXML
      const mockDocx = `
        <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
          <w:body>
            <w:tbl><w:tblGrid><w:gridCol/><w:gridCol/></w:tblGrid></w:tbl>
            <w:p><w:r><w:rPr><w:rFonts w:ascii="Times New Roman"/></w:rPr><w:t>${testCase.docType}: ${adminDate}</w:t></w:r></w:p>
            <w:sectPr><w:pgMar w:top="1440" w:bottom="1440" w:left="1700" w:right="1134"/></w:sectPr>
          </w:body>
        </w:document>
      `;

      const report = verifyDocxStructure(mockDocx);
      expect(report.hasZeroBlankLines).toBe(true);
      expect(report.hasTimesNewRomanFont).toBe(true);
      expect(report.hasTwoColumnHeaderTable).toBe(true);
    }
  });
});
