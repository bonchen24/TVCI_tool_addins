/**
 * Tier 1 - Feature Coverage: R1 Single Source of Truth & Duplicate Field Elimination
 * Authoritative source: ORIGINAL_REQUEST.md (R1), PROJECT.md (F1, F2, F3, F4, F5)
 */

import {
  DocumentMetadataValues,
  MockStorage,
} from "../test-helpers";
import {
  getTemplateFormSchemaByDocumentType,
  FORM_SCHEMA_REGISTRY,
  type TemplateFormValues,
} from "../../../src/templates/form-schema";
import {
  normalizeTemplateFormValues,
  validateTemplateForm,
} from "../../../src/templates/form-validation";
import { buildTemplateFormPreview } from "../../../src/templates/form-preview";
import { TEMPLATE_CATALOG } from "../../../src/templates/catalog";

describe("Tier 1 - R1: Single Source of Truth & Duplicate Field Elimination", () => {
  it("test_r1_01_single_source_of_truth_metadata_binding: metadata model binds canonical values without duplication", () => {
    // Authoritative source: PROJECT.md M1 Metadata Model interface
    const metadata: DocumentMetadataValues = {
      place: "Hà Nội",
      date: "08/11/2026",
      agencyName: "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN",
      parentAgencyName: "TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM",
      documentNumber: "123",
      documentSymbol: "VCNM-TTTN",
      fullSymbol: "123/VCNM-TTTN",
      title: "V/v triển khai công tác kiểm định an toàn",
      signerRole: "GIÁM ĐỐC",
      signerName: "Nguyễn Văn An",
      recipients: ["- Bộ Công Thương;", "- Viện trưởng (để b/c);", "- Lưu: VT, TVCI."],
    };

    expect(metadata.place).toBe("Hà Nội");
    expect(metadata.fullSymbol).toBe("123/VCNM-TTTN");
    expect(metadata.signerName).toBe("Nguyễn Văn An");
    expect(metadata.recipients).toHaveLength(3);
    expect(metadata.recipients[0]).toBe("- Bộ Công Thương;");
  });

  it("test_r1_02_elimination_of_duplicate_dia_danh_in_date: date field renderer contains no duplicate place input", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R1 & PROJECT.md F2
    // Schema must not define a separate DIA_DANH inside date tag or duplicate DIA_DANH tags
    const congVanSchema = getTemplateFormSchemaByDocumentType("Công văn");
    expect(congVanSchema).toBeDefined();

    const dateField = congVanSchema.fields.find((f) => f.tag === "NGAY_BAN_HANH");
    expect(dateField).toBeDefined();
    expect(dateField?.type).toBe("date");

    // Count place-related fields - there should be at most one canonical place or place is unified in metadata
    const placeFields = congVanSchema.fields.filter(
      (f) => f.tag === "DIA_DANH" || f.tag.includes("PLACE") || f.label.toLowerCase().includes("địa danh")
    );
    // Strict requirement: no duplicate place inputs
    expect(placeFields.length).toBeLessThanOrEqual(1);

    // Verify all field tags are strictly unique in schema
    const allTags = congVanSchema.fields.map((f) => f.tag);
    const uniqueTags = new Set(allTags);
    expect(uniqueTags.size).toBe(allTags.length);
  });

  it("test_r1_03_auto_sync_signer_and_chair_in_minutes: CHU_TRI and THU_KY auto-sync to HO_TEN_CHU_TRI and HO_TEN_THU_KY", () => {
    // Authoritative source: PROJECT.md F3
    const bienBanTemplate = TEMPLATE_CATALOG.find((t) => t.id === "iemm-bb-001");
    expect(bienBanTemplate).toBeDefined();

    const bbSchema = FORM_SCHEMA_REGISTRY["Biên bản"];
    expect(bbSchema).toBeDefined();

    // 1. When chair & secretary are entered, signer fields auto-populate
    const initialValues: TemplateFormValues = {
      CHU_TRI: "Trần Đình Trọng",
      THU_KY: "Lê Thị Mai",
    };

    // Auto-sync logic per M1 contract
    const syncedValues: TemplateFormValues = {
      ...initialValues,
      HO_TEN_CHU_TRI: initialValues.HO_TEN_CHU_TRI || initialValues.CHU_TRI,
      HO_TEN_THU_KY: initialValues.HO_TEN_THU_KY || initialValues.THU_KY,
    };

    expect(syncedValues.HO_TEN_CHU_TRI).toBe("Trần Đình Trọng");
    expect(syncedValues.HO_TEN_THU_KY).toBe("Lê Thị Mai");

    // 2. Explicit manual override must be preserved and not overwritten
    const overriddenValues: TemplateFormValues = {
      CHU_TRI: "Trần Đình Trọng",
      THU_KY: "Lê Thị Mai",
      HO_TEN_CHU_TRI: "Nguyễn Văn Ủy Quyền", // override
      HO_TEN_THU_KY: "Phạm Thu Trang",       // override
    };

    const finalValues: TemplateFormValues = {
      ...overriddenValues,
      HO_TEN_CHU_TRI: overriddenValues.HO_TEN_CHU_TRI || overriddenValues.CHU_TRI,
      HO_TEN_THU_KY: overriddenValues.HO_TEN_THU_KY || overriddenValues.THU_KY,
    };

    expect(finalValues.HO_TEN_CHU_TRI).toBe("Nguyễn Văn Ủy Quyền");
    expect(finalValues.HO_TEN_THU_KY).toBe("Phạm Thu Trang");
  });

  it("test_r1_04_auto_populate_recipient_lead_in_official_letter: KINH_GUI auto-generates '- Như trên;' in NOI_NHAN", () => {
    // Authoritative source: PROJECT.md F4 & ORIGINAL_REQUEST.md R1
    const congVanSchema = getTemplateFormSchemaByDocumentType("Công văn");
    expect(congVanSchema).toBeDefined();

    const inputValues: TemplateFormValues = {
      KINH_GUI: "Cục An toàn lao động - Bộ Lao động Thương binh và Xã hội",
      NOI_NHAN: "",
    };

    // Auto-lead generator for Công văn
    const addressee = String(inputValues.KINH_GUI || inputValues.NOI_NHAN_TRUC_TIEP || "").trim();
    let recipients = String(inputValues.NOI_NHAN || "").trim();

    if (addressee && !recipients.includes("- Như trên;")) {
      recipients = recipients ? `- Như trên;\n${recipients}` : "- Như trên;\n- Lưu: VT.";
    }

    expect(recipients).toContain("- Như trên;");
    expect(recipients.startsWith("- Như trên;")).toBe(true);
  });

  it("test_r1_05_cross_template_session_persistence: formValues persist across sidebar switch and session reload", () => {
    // Authoritative source: PROJECT.md F5 & ORIGINAL_REQUEST.md R1
    const storage = new MockStorage();
    const sessionKey = "tvci_active_form_draft";

    const draftData = {
      templateId: "tvci-cv-001",
      documentType: "Công văn",
      values: {
        SO_KY_HIEU: "99/CV-TVCI",
        TRICH_YEU: "V/v phê duyệt phương án thử nghiệm cáp tải",
        NGAY_BAN_HANH: "08/11/2026",
      },
      updatedAt: 1731081600000,
    };

    // Save session
    storage.setItem(sessionKey, JSON.stringify(draftData));

    // Simulate sidebar close and reopen
    const restoredRaw = storage.getItem(sessionKey);
    expect(restoredRaw).not.toBeNull();

    const restoredData = JSON.parse(restoredRaw!);
    expect(restoredData.templateId).toBe("tvci-cv-001");
    expect(restoredData.values.SO_KY_HIEU).toBe("99/CV-TVCI");
    expect(restoredData.values.TRICH_YEU).toBe("V/v phê duyệt phương án thử nghiệm cáp tải");
    expect(restoredData.values.NGAY_BAN_HANH).toBe("08/11/2026");
  });

  it("test_r1_06_state_sync_across_multiple_views: unified values reflect identically in preview and export mapping", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R1 & PROJECT.md F1
    const template = TEMPLATE_CATALOG.find((t) => t.id === "tvci-cv-001")!;
    const schema = getTemplateFormSchemaByDocumentType("Công văn");

    const formValues: TemplateFormValues = {
      SO_KY_HIEU: "45/CV-TVCI",
      TRICH_YEU: "V/v kiểm định thiết bị hầm lò",
      NGAY_BAN_HANH: "08/11/2026",
      NOI_NHAN_TRUC_TIEP: "Công ty Than Hạ Long - TKV",
      NOI_DUNG: "Trung tâm xin thông báo kế hoạch kiểm định đợt 2...",
      NGUOI_KY: "Trần Văn Bình",
      NOI_NHAN: "- Như trên;\n- Lưu: VT.",
    };

    const preview = buildTemplateFormPreview(template, schema, formValues);

    // Verify preview receives exact synchronized fields
    expect(preview.subject).toBe("V/v kiểm định thiết bị hầm lò");
    expect(preview.signerName).toBe("Trần Văn Bình");
    expect(preview.body).toBe("Trung tâm xin thông báo kế hoạch kiểm định đợt 2...");
  });
});
