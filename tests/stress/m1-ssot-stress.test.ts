/**
 * M1 Challenger 2 Empirical Stress Test: Word Add-in Two-Way Sync
 * Tests round-trip fidelity between DocumentSettings and TemplateFormValues
 */

import {
  documentSettingsToFormValues,
  formValuesToDocumentSettings,
  DOCUMENT_SETTINGS_UPDATED_EVENT,
  subscribeToDocumentSettings,
  applyDocumentSettingsDefaultMessage,
  type DocumentSettingsEventTarget,
} from "../../src/models/document-settings-bridge";
import { getDefaultSettings, type DocumentSettings } from "../../src/models/document-settings";
import type { TemplateFormValues } from "../../src/templates/form-schema";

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

describe("Challenger 2 Empirical Stress Test: Word Add-in Two-Way Sync", () => {
  describe("1. DocumentSettings <-> TemplateFormValues Round-Trip Fidelity", () => {
    it("preserves all administrative fields across a single full round-trip", () => {
      const initialSettings = getDefaultSettings("TVCI");
      initialSettings.agency.parentAgency = "TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM";
      initialSettings.agency.issuingAgency = "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP";
      initialSettings.symbol.location = "Quảng Ninh";
      initialSettings.symbol.date = "2026-11-20";
      initialSettings.symbol.number = "88";
      initialSettings.symbol.prefix = "TVCI-TTTN";
      initialSettings.docTitle = "Kế hoạch kiểm tra an toàn hầm lò quý IV";
      initialSettings.signer.title = "GIÁM ĐỐC TRUNG TÂM";
      initialSettings.signer.fullName = "Trần Trọng Đạt";
      initialSettings.recipients = ["- Như trên;", "- Lưu: VT, TTTN."];

      // Convert Settings -> FormValues
      const formValues = documentSettingsToFormValues(initialSettings);

      expect(formValues.CO_QUAN_CHU_QUAN).toBe("TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM");
      expect(formValues.CO_QUAN_BAN_HANH).toBe("TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP");
      expect(formValues.DIA_DANH).toBe("Quảng Ninh");
      expect(formValues.NGAY_BAN_HANH).toBe("2026-11-20");
      expect(formValues.SO_KY_HIEU).toBe("88/TVCI-TTTN");
      expect(formValues.TRICH_YEU).toBe("Kế hoạch kiểm tra an toàn hầm lò quý IV");
      expect(formValues.CHUC_VU_NGUOI_KY).toBe("GIÁM ĐỐC TRUNG TÂM");
      expect(formValues.NGUOI_KY).toBe("Trần Trọng Đạt");
      expect(formValues.NOI_NHAN).toBe("- Như trên;\n- Lưu: VT, TTTN.");

      // Convert FormValues -> Settings (using base)
      const roundTripSettings = formValuesToDocumentSettings(formValues, initialSettings);

      expect(roundTripSettings.agency.parentAgency).toBe(initialSettings.agency.parentAgency);
      expect(roundTripSettings.agency.issuingAgency).toBe(initialSettings.agency.issuingAgency);
      expect(roundTripSettings.symbol.location).toBe(initialSettings.symbol.location);
      expect(roundTripSettings.symbol.date).toBe(initialSettings.symbol.date);
      expect(roundTripSettings.symbol.number).toBe(initialSettings.symbol.number);
      expect(roundTripSettings.symbol.prefix).toBe(initialSettings.symbol.prefix);
      expect(roundTripSettings.docTitle).toBe(initialSettings.docTitle);
      expect(roundTripSettings.signer.title).toBe(initialSettings.signer.title);
      expect(roundTripSettings.signer.fullName).toBe(initialSettings.signer.fullName);
      expect(roundTripSettings.recipients).toEqual(initialSettings.recipients);
    });

    it("survives 100 consecutive round-trip cycles without data degradation or drift", () => {
      let currentSettings = getDefaultSettings("TVCI");
      currentSettings.agency.parentAgency = "TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM";
      currentSettings.agency.issuingAgency = "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP";
      currentSettings.symbol.location = "Cẩm Phả";
      currentSettings.symbol.date = "2026-12-01";
      currentSettings.symbol.number = "105";
      currentSettings.symbol.prefix = "QĐ-TVCI";
      currentSettings.docTitle = "Quyết định phê duyệt định mức kỹ thuật";
      currentSettings.signer.title = "VIỆN TRƯỞNG";
      currentSettings.signer.fullName = "Phạm Văn Nghiệp";
      currentSettings.recipients = ["Các phòng ban", "Lưu: VT."];

      for (let i = 0; i < 100; i++) {
        // Settings -> FormValues
        const formValues = documentSettingsToFormValues(currentSettings);
        // FormValues -> Settings
        currentSettings = formValuesToDocumentSettings(formValues, currentSettings);
      }

      expect(currentSettings.symbol.number).toBe("105");
      expect(currentSettings.symbol.prefix).toBe("QĐ-TVCI");
      expect(currentSettings.symbol.location).toBe("Cẩm Phả");
      expect(currentSettings.signer.fullName).toBe("Phạm Văn Nghiệp");
      expect(currentSettings.recipients).toEqual(["Các phòng ban", "Lưu: VT."]);
    });

    it("correctly handles slashless document symbols without prefix-doubling", () => {
      // User is drafting a document where number is not yet assigned by văn thư, only prefix "QĐ-TVCI"
      const formValues: TemplateFormValues = {
        SO_KY_HIEU: "QĐ-TVCI",
      };

      const settings = formValuesToDocumentSettings(formValues);
      // Because "QĐ-TVCI" is a symbol prefix, it is assigned to prefix and number is cleared
      expect(settings.symbol.number).toBe("");
      expect(settings.symbol.prefix).toBe("QĐ-TVCI");

      // When synced back to formValues:
      const syncedBackFormValues = documentSettingsToFormValues(settings);
      // Must NOT produce prefix-doubling like "QĐ-TVCI/TVCI" or "QĐ-TVCI/QĐ-TVCI"
      expect(syncedBackFormValues.SO_KY_HIEU).toBe("QĐ-TVCI");
    });

    it("handles purely numeric slashless SO_KY_HIEU by assigning to symbol.number and retaining preset prefix", () => {
      const formValues: TemplateFormValues = {
        SO_KY_HIEU: "105",
      };

      const settings = formValuesToDocumentSettings(formValues);
      expect(settings.symbol.number).toBe("105");
      expect(settings.symbol.prefix).toBe("TVCI"); // Preserves preset prefix

      const syncedBackFormValues = documentSettingsToFormValues(settings);
      expect(syncedBackFormValues.SO_KY_HIEU).toBe("105/TVCI");
    });

    it("preserves array and multiline string recipients seamlessly", () => {
      // 1. Array of recipients
      const valuesWithArray: TemplateFormValues = {
        NOI_NHAN: ["Ban Giám đốc", "Phòng Kế hoạch", "Lưu: VT."],
      };
      const settings1 = formValuesToDocumentSettings(valuesWithArray);
      expect(settings1.recipients).toEqual(["Ban Giám đốc", "Phòng Kế hoạch", "Lưu: VT."]);

      // 2. Multiline string
      const valuesWithString: TemplateFormValues = {
        NOI_NHAN: "Ban Giám đốc\r\nPhòng Kế hoạch\nLưu: VT.\n   \n",
      };
      const settings2 = formValuesToDocumentSettings(valuesWithString);
      expect(settings2.recipients).toEqual(["Ban Giám đốc", "Phòng Kế hoạch", "Lưu: VT."]);

      // 3. Settings back to FormValues
      const formValuesAgain = documentSettingsToFormValues(settings2);
      expect(formValuesAgain.NOI_NHAN).toBe("Ban Giám đốc\nPhòng Kế hoạch\nLưu: VT.");
    });

    it("handles whitespace trimming and empty value guards", () => {
      const base = getDefaultSettings("TVCI");
      base.symbol.location = "Hà Nội";
      base.signer.fullName = "Nguyễn Văn Ban Đầu";

      // Passing whitespace only should NOT overwrite existing settings with empty string
      const formValues: TemplateFormValues = {
        DIA_DANH: "   ",
        HO_TEN_NGUOI_KY: "   ",
      };

      const updated = formValuesToDocumentSettings(formValues, base);
      expect(updated.symbol.location).toBe("Hà Nội");
      expect(updated.signer.fullName).toBe("Nguyễn Văn Ban Đầu");
    });

    it("supports HO_TEN_NGUOI_KY and NGUOI_KY fallback for signer name", () => {
      const formValues1: TemplateFormValues = {
        HO_TEN_NGUOI_KY: "Nguyễn Văn Một",
      };
      const s1 = formValuesToDocumentSettings(formValues1);
      expect(s1.signer.fullName).toBe("Nguyễn Văn Một");

      const formValues2: TemplateFormValues = {
        NGUOI_KY: "Trần Văn Hai",
      };
      const s2 = formValuesToDocumentSettings(formValues2);
      expect(s2.signer.fullName).toBe("Trần Văn Hai");

      // HO_TEN_NGUOI_KY takes precedence over NGUOI_KY
      const formValues3: TemplateFormValues = {
        HO_TEN_NGUOI_KY: "Ưu Tiên Một",
        NGUOI_KY: "Dự Phòng Hai",
      };
      const s3 = formValuesToDocumentSettings(formValues3);
      expect(s3.signer.fullName).toBe("Ưu Tiên Một");
    });
  });

  describe("2. Broadcast Event Subscription Resilience", () => {
    it("handles multiple rapid dispatches and unsubscriptions without memory leaks", () => {
      const target = new MockCustomEventTarget();
      let callCount = 0;
      let lastSettings: DocumentSettings | null = null;

      const unsubscribe = subscribeToDocumentSettings((settings) => {
        callCount++;
        lastSettings = settings;
      }, target);

      for (let i = 0; i < 50; i++) {
        const s = getDefaultSettings("TVCI");
        s.symbol.number = `${i}`;
        applyDocumentSettingsDefaultMessage(
          { type: "save_settings_default", settings: s },
          undefined,
          target
        );
      }

      expect(callCount).toBe(50);
      expect((lastSettings as DocumentSettings | null)?.symbol.number).toBe("49");

      unsubscribe();

      // Dispatch after unsubscribe should not invoke listener
      const sAfter = getDefaultSettings("TVCI");
      sAfter.symbol.number = "999";
      applyDocumentSettingsDefaultMessage(
        { type: "save_settings_default", settings: sAfter },
        undefined,
        target
      );

      expect(callCount).toBe(50);
      expect((lastSettings as DocumentSettings | null)?.symbol.number).toBe("49");
    });
  });
});
