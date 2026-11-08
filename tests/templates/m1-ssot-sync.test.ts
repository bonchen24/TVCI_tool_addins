import {
  cleanDocumentNumber,
  formatAdministrativeDate,
  ensureCongVanRecipientLead,
  normalizeTemplateFormValues,
  validateTemplateForm,
} from "../../src/templates/form-validation";
import {
  documentSettingsToFormValues,
  formValuesToDocumentSettings,
  applyDocumentSettingsDefaultMessage,
  subscribeToDocumentSettings,
  DOCUMENT_SETTINGS_UPDATED_EVENT,
  type DocumentSettingsEventTarget,
} from "../../src/models/document-settings-bridge";
import { getDefaultSettings, type DocumentSettings } from "../../src/models/document-settings";
import { getTemplateFormSchemaByDocumentType } from "../../src/templates/form-schema";
import { preserveTemplateDocumentNumber } from "../../src/word/form-content-control.service";

class MockCustomEventTarget implements DocumentSettingsEventTarget {
  private listeners = new Map<string, Set<(event: Event) => void>>();

  addEventListener(type: string, listener: (event: Event) => void): void {
    const handlers = this.listeners.get(type) ?? new Set<(event: Event) => void>();
    handlers.add(listener);
    this.listeners.set(type, handlers);
  }

  removeEventListener(type: string, listener: (event: Event) => void): void {
    this.listeners.get(type)?.delete(listener);
  }

  dispatchEvent(event: Event): boolean {
    for (const listener of this.listeners.get(event.type) ?? []) {
      listener(event);
    }
    return true;
  }
}

describe("M1 SSOT Synchronization & Business Rules", () => {
  describe("cleanDocumentNumber", () => {
    it("strips single and repeated 'Số:' prefix variations", () => {
      expect(cleanDocumentNumber("Số: 12/TVCI-KH")).toBe("12/TVCI-KH");
      expect(cleanDocumentNumber("Số:  12/TVCI-KH")).toBe("12/TVCI-KH");
      expect(cleanDocumentNumber("Số : 12/TVCI-KH")).toBe("12/TVCI-KH");
      expect(cleanDocumentNumber("Số: Số: 05/QĐ")).toBe("05/QĐ");
      expect(cleanDocumentNumber("Số:Số:05/QĐ")).toBe("05/QĐ");
    });

    it("deduplicates identical suffix segments", () => {
      expect(cleanDocumentNumber("12/VCNM/VCNM")).toBe("12/VCNM");
      expect(cleanDocumentNumber("15/QĐ-TVCI/TVCI")).toBe("15/QĐ-TVCI");
      expect(cleanDocumentNumber("Số: 25/CT-IEMM/IEMM")).toBe("25/CT-IEMM");
      expect(cleanDocumentNumber("12/VCNM-TTTN/VCNM-TTTN")).toBe("12/VCNM-TTTN");
    });

    it("preserves already clean document numbers and handles empty inputs safely", () => {
      expect(cleanDocumentNumber("01/QĐ-TVCI")).toBe("01/QĐ-TVCI");
      expect(cleanDocumentNumber("123/BC-VCNM")).toBe("123/BC-VCNM");
      expect(cleanDocumentNumber("")).toBe("");
      expect(cleanDocumentNumber("   ")).toBe("");
      expect(cleanDocumentNumber(null as unknown as string)).toBe("");
      expect(cleanDocumentNumber(undefined as unknown as string)).toBe("");
    });

    it("integrates with preserveTemplateDocumentNumber in Word content control service", () => {
      expect(preserveTemplateDocumentNumber("Số: …/VCNM-TTTN", "Số: 45/VCNM-TTTN")).toBe("Số: 45/VCNM-TTTN");
      expect(preserveTemplateDocumentNumber("…/VCNM-TTTN", "45/VCNM-TTTN/TTTN")).toBe("Số: 45/VCNM-TTTN");
    });
  });

  describe("formatAdministrativeDate dynamic locality and defaults", () => {
    it("formats dynamic locality with date string and date object", () => {
      expect(formatAdministrativeDate("Hà Nội", "2026-10-15")).toBe("Hà Nội, ngày 15 tháng 10 năm 2026");
      expect(formatAdministrativeDate("Quảng Ninh", "2026-05-01")).toBe("Quảng Ninh, ngày 01 tháng 5 năm 2026");
      expect(formatAdministrativeDate("TP. Hồ Chí Minh", new Date(2026, 8, 2))).toBe("TP. Hồ Chí Minh, ngày 02 tháng 9 năm 2026");
    });

    it("supports backward-compatible single argument defaulting to Hà Nội", () => {
      expect(formatAdministrativeDate("2026-10-15")).toBe("Hà Nội, ngày 15 tháng 10 năm 2026");
      expect(formatAdministrativeDate(new Date(2026, 11, 25))).toBe("Hà Nội, ngày 25 tháng 12 năm 2026");
    });

    it("falls back to Hà Nội when locality is empty or whitespace", () => {
      expect(formatAdministrativeDate("", "2026-10-15")).toBe("Hà Nội, ngày 15 tháng 10 năm 2026");
      expect(formatAdministrativeDate("   ", "2026-10-15")).toBe("Hà Nội, ngày 15 tháng 10 năm 2026");
    });
  });

  describe("document-settings-bridge two-way synchronization", () => {
    it("converts DocumentSettings into canonical TemplateFormValues", () => {
      const settings = getDefaultSettings("TVCI");
      settings.agency.parentAgency = "TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM";
      settings.agency.issuingAgency = "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN";
      settings.symbol.location = "Quảng Ninh";
      settings.signer.title = "VIỆN TRƯỞNG";
      settings.signer.fullName = "Trần Trọng Đạt";

      const formValues = documentSettingsToFormValues(settings);

      expect(formValues.CO_QUAN_CHU_QUAN).toBe("TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM");
      expect(formValues.CO_QUAN_BAN_HANH).toBe("VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN");
      expect(formValues.DIA_DANH).toBe("Quảng Ninh");
      expect(formValues.CHUC_VU_NGUOI_KY).toBe("VIỆN TRƯỞNG");
      expect(formValues.NGUOI_KY).toBe("Trần Trọng Đạt");
    });

    it("maps TemplateFormValues back to DocumentSettings", () => {
      const formValues = {
        CO_QUAN_CHU_QUAN: "BỘ CÔNG THƯƠNG",
        CO_QUAN_BAN_HANH: "CỤC KỸ THUẬT AN TOÀN",
        DIA_DANH: "Đà Nẵng",
        CHUC_VU_NGUOI_KY: "CỤC TRƯỞNG",
        HO_TEN_NGUOI_KY: "Lê Văn Luyện",
      };

      const settingsPatch = formValuesToDocumentSettings(formValues);

      expect(settingsPatch.agency.parentAgency).toBe("BỘ CÔNG THƯƠNG");
      expect(settingsPatch.agency.issuingAgency).toBe("CỤC KỸ THUẬT AN TOÀN");
      expect(settingsPatch.symbol.location).toBe("Đà Nẵng");
      expect(settingsPatch.signer.title).toBe("CỤC TRƯỞNG");
      expect(settingsPatch.signer.fullName).toBe("Lê Văn Luyện");
    });

    it("subscribes and listens to document settings broadcast events", () => {
      const target = new MockCustomEventTarget();
      const updatedSettings = getDefaultSettings("IEMM");
      updatedSettings.symbol.location = "Thái Nguyên";

      const received: DocumentSettings[] = [];
      const unsubscribe = subscribeToDocumentSettings((settings) => {
        received.push(settings);
      }, target);

      target.dispatchEvent(
        new CustomEvent(DOCUMENT_SETTINGS_UPDATED_EVENT, { detail: updatedSettings })
      );

      expect(received).toHaveLength(1);
      expect(received[0].symbol.location).toBe("Thái Nguyên");

      unsubscribe();
      target.dispatchEvent(
        new CustomEvent(DOCUMENT_SETTINGS_UPDATED_EVENT, { detail: updatedSettings })
      );
      expect(received).toHaveLength(1); // Not called again after unsubscribe
    });
  });

  describe("Business rules: Biên bản signers auto-sync and Công văn recipient lead", () => {
    it("auto-syncs Biên bản signers (HO_TEN_CHU_TRI/HO_TEN_THU_KY) from CHU_TRI/THU_KY", () => {
      const rawValues = {
        TEN_BIEN_BAN: "Biên bản họp nghiệm thu",
        CHU_TRI: "Nguyễn Văn Chủ Trì",
        THU_KY: "Trần Thị Thư Ký",
      };

      const normalized = normalizeTemplateFormValues("bien_ban", rawValues);

      expect(normalized.HO_TEN_CHU_TRI).toBe("Nguyễn Văn Chủ Trì");
      expect(normalized.HO_TEN_THU_KY).toBe("Trần Thị Thư Ký");

      // Validation succeeds when CHU_TRI and THU_KY are provided (auto-satisfies signers)
      const validationErrors = validateTemplateForm("bien_ban", rawValues);
      const signerErrors = validationErrors.filter(
        (e) => e.tag === "HO_TEN_CHU_TRI" || e.tag === "HO_TEN_THU_KY"
      );
      expect(signerErrors).toHaveLength(0);
    });

    it("auto-leads Công văn recipients with '- Như trên;' when KINH_GUI is specified and recipients empty", () => {
      const rawWithEmpty = {
        KINH_GUI: "Ủy ban nhân dân tỉnh Quảng Ninh",
      };

      const normalizedEmpty = normalizeTemplateFormValues("cong_van", rawWithEmpty);
      expect(normalizedEmpty.NOI_NHAN).toContain("Như trên");
      expect(normalizedEmpty.NOI_NHAN).toContain("Lưu: VT.");

      const leadDirect = ensureCongVanRecipientLead("UBND Tỉnh", ["Sở Khoa học"]);
      expect(leadDirect).toContain("- Như trên;");
      expect(leadDirect).toContain("Sở Khoa học");
    });
  });

  describe("Canonical Schema Metadata Field Expansion", () => {
    it("verifies canonical administrative schemas contain the required metadata fields", () => {
      const administrativeTypes = [
        "Công văn",
        "Quyết định",
        "Thông báo",
        "Tờ trình",
        "Báo cáo",
        "Thư mời",
      ];

      for (const docType of administrativeTypes) {
        const schema = getTemplateFormSchemaByDocumentType(docType);
        expect(schema).toBeDefined();

        const tags = schema.fields.map((f) => f.tag);
        expect(tags).toContain("CO_QUAN_CHU_QUAN");
        expect(tags).toContain("CO_QUAN_BAN_HANH");
        expect(tags).toContain("DIA_DANH");
        expect(tags).toContain("CHUC_VU_NGUOI_KY");

        // Strict golden master contract: DO NOT add TRICH_YEU to "Thông báo"
        if (docType === "Thông báo") {
          expect(tags).not.toContain("TRICH_YEU");
        }
      }
    });

    it("verifies Biên bản schema contains corporate agency fields and dual signers", () => {
      const bienBanSchema = getTemplateFormSchemaByDocumentType("Biên bản");
      const tags = bienBanSchema.fields.map((f) => f.tag);
      expect(tags).toContain("CO_QUAN_CHU_QUAN");
      expect(tags).toContain("CO_QUAN_BAN_HANH");
      expect(tags).toContain("CHU_TRI");
      expect(tags).toContain("THU_KY");
      expect(tags).toContain("HO_TEN_CHU_TRI");
      expect(tags).toContain("HO_TEN_THU_KY");
    });

    it("verifies Đơn nghỉ phép schema contains locality and leave duration fields", () => {
      const donSchema = getTemplateFormSchemaByDocumentType("Đơn nghỉ phép");
      const tags = donSchema.fields.map((f) => f.tag);
      expect(tags).toContain("DIA_DANH");
      expect(tags).toContain("NGAY_BAN_HANH");
      expect(tags).toContain("TU_NGAY");
      expect(tags).toContain("DEN_NGAY");
    });
  });
});
