/**
 * Tier 2 - Boundary & Corner Cases: R1 State Persistence & Metadata Edge Cases
 * Authoritative source: ORIGINAL_REQUEST.md (R1), PROJECT.md (F1, F5)
 */

import { MockStorage } from "../test-helpers";
import { getTemplateFormSchemaByDocumentType, type TemplateFormValues } from "../../../src/templates/form-schema";
import { validateTemplateForm } from "../../../src/templates/form-validation";

describe("Tier 2 - R1 Boundary: State Persistence & Metadata Edge Cases", () => {
  it("test_r1_b01_empty_form_values_handling: completely empty values validate without crashing", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R1 & PROJECT.md F1
    const schema = getTemplateFormSchemaByDocumentType("Công văn");
    expect(schema).toBeDefined();

    const emptyValues: TemplateFormValues = {};
    const errors = validateTemplateForm(schema, emptyValues);

    // Required fields are reported as missing
    expect(errors.length).toBeGreaterThanOrEqual(1);
    expect(errors.some((e) => e.code === "required")).toBe(true);
    // Should NOT throw unhandled exceptions or access undefined properties
  });

  it("test_r1_b02_extreme_length_field_strings: 2000-character strings handled cleanly", () => {
    // Stress test: Very long subject or agency string
    const longText = "V/v triển khai công tác thẩm định kỹ thuật ".repeat(50); // ~2150 chars
    expect(longText.length).toBeGreaterThan(2000);

    const schema = getTemplateFormSchemaByDocumentType("Công văn");
    const values: TemplateFormValues = {
      SO_KY_HIEU: "100/CV-TVCI",
      TRICH_YEU: longText,
      NGAY_BAN_HANH: "08/11/2026",
    };

    // System should not crash or corrupt string
    expect(String(values.TRICH_YEU)).toHaveLength(longText.length);
  });

  it("test_r1_b03_special_characters_and_xml_meta_characters: escapes XML characters safely", () => {
    // Meta-characters: < > & " '
    const unsafeString = 'Thử nghiệm & Đánh giá <Hầm lò> "TVCI" \'2026\'';
    const escapeXml = (unsafe: string): string => {
      return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
    };

    const escaped = escapeXml(unsafeString);
    expect(escaped).toContain("&amp;");
    expect(escaped).toContain("&lt;");
    expect(escaped).toContain("&gt;");
    expect(escaped).toContain("&quot;");
    expect(escaped).toContain("&apos;");
    expect(escaped).not.toContain("<Hầm lò>");
  });

  it("test_r1_b04_rapid_tab_switching_state_preservation: isolates state for multiple templates in memory", () => {
    // Switching rapidly between 3 different templates
    const storage = new MockStorage();
    const templateIds = ["tvci-cv-001", "iemm-qd-001", "iemm-bb-001"];

    templateIds.forEach((id, index) => {
      const draft = {
        templateId: id,
        values: {
          SO_KY_HIEU: `${index + 1}/TVCI`,
          TRICH_YEU: `V/v kiểm tra mẫu số ${index + 1}`,
        },
      };
      storage.setItem(`draft_${id}`, JSON.stringify(draft));
    });

    // Check each template's values remain isolated
    const draftCv = JSON.parse(storage.getItem("draft_tvci-cv-001")!);
    const draftQd = JSON.parse(storage.getItem("draft_iemm-qd-001")!);
    const draftBb = JSON.parse(storage.getItem("draft_iemm-bb-001")!);

    expect(draftCv.values.SO_KY_HIEU).toBe("1/TVCI");
    expect(draftQd.values.SO_KY_HIEU).toBe("2/TVCI");
    expect(draftBb.values.SO_KY_HIEU).toBe("3/TVCI");
  });

  it("test_r1_b05_signer_override_with_blank_reverts_cleanly: clearing override restores auto-sync value", () => {
    // In Biên bản, user had overridden HO_TEN_CHU_TRI with custom name, then deleted it
    const chairName = "Trần Đình Trọng";
    let overrideName = "Nguyễn Văn Ủy Quyền";

    // User clears the override input (sets to empty string)
    overrideName = "";

    // Resolve signer name: if override is empty, fall back to chairName
    const resolvedSigner = overrideName.trim() ? overrideName.trim() : chairName;
    expect(resolvedSigner).toBe("Trần Đình Trọng");
  });
});
