/**
 * M1 Challenger 1 Empirical Stress Test Harness: Symbol & Add-in Stress Verifier
 * Rigorously stress-tests:
 * 1. Slashless symbol conversions & duplicate prefix avoidance
 * 2. Extreme inputs, boundary values, and unicode/diacritics
 * 3. 500-cycle bidirectional fuzzing and idempotency invariants
 * 4. Event dispatcher re-entrancy and edge cases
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
import { cleanDocumentNumber } from "../../src/templates/form-validation";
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
    const handlers = Array.from(this.listeners.get(event.type) ?? []);
    for (const listener of handlers) {
      listener(event);
    }
    return true;
  }
}

describe("M1 Challenger 1 Empirical Stress Test: Symbol & Add-in Stress Verifier", () => {
  describe("A. Slashless Symbol Conversions & Duplicate Prevention", () => {
    const slashlessSymbolCases = [
      { input: "QĐ-TVCI", expectedNum: "", expectedPrefix: "QĐ-TVCI", roundTrip: "QĐ-TVCI" },
      { input: "12345", expectedNum: "12345", expectedPrefix: "TVCI", roundTrip: "12345/TVCI" },
      { input: "0007", expectedNum: "0007", expectedPrefix: "TVCI", roundTrip: "0007/TVCI" },
      { input: ".../TVCI", expectedNum: "...", expectedPrefix: "TVCI", roundTrip: ".../TVCI" },
      { input: "…/TVCI", expectedNum: "…", expectedPrefix: "TVCI", roundTrip: "…/TVCI" },
      { input: "...", expectedNum: "...", expectedPrefix: "TVCI", roundTrip: ".../TVCI" },
      { input: "…", expectedNum: "…", expectedPrefix: "TVCI", roundTrip: "…/TVCI" },
      { input: "Số: 12/TB-TVCI", expectedNum: "12", expectedPrefix: "TB-TVCI", roundTrip: "12/TB-TVCI" },
      { input: "Số:   Số:  12/TB-TVCI", expectedNum: "12", expectedPrefix: "TB-TVCI", roundTrip: "12/TB-TVCI" },
      { input: "Số:Số:05/QĐ", expectedNum: "05", expectedPrefix: "QĐ", roundTrip: "05/QĐ" },
      { input: "Số 25/CT-IEMM/IEMM", expectedNum: "25", expectedPrefix: "CT-IEMM", roundTrip: "25/CT-IEMM" },
      { input: "15/QĐ-TVCI/TVCI", expectedNum: "15", expectedPrefix: "QĐ-TVCI", roundTrip: "15/QĐ-TVCI" },
      { input: "12/VCNM-TTTN/VCNM-TTTN", expectedNum: "12", expectedPrefix: "VCNM-TTTN", roundTrip: "12/VCNM-TTTN" },
      { input: "KH-UBND-TP.HCM", expectedNum: "", expectedPrefix: "KH-UBND-TP.HCM", roundTrip: "KH-UBND-TP.HCM" },
      { input: "105/ĐBCL-TTTN", expectedNum: "105", expectedPrefix: "ĐBCL-TTTN", roundTrip: "105/ĐBCL-TTTN" },
      { input: "01/2026/NĐ-CP", expectedNum: "01", expectedPrefix: "2026/NĐ-CP", roundTrip: "01/2026/NĐ-CP" },
      { input: "QĐ-TVCI/TVCI/TVCI", expectedNum: "", expectedPrefix: "QĐ-TVCI", roundTrip: "QĐ-TVCI" },
      { input: "12/TVCI/TVCI/TVCI", expectedNum: "12", expectedPrefix: "TVCI", roundTrip: "12/TVCI" },
      { input: "Số:  Số: Số:  08/TVCI-TTTN", expectedNum: "08", expectedPrefix: "TVCI-TTTN", roundTrip: "08/TVCI-TTTN" },
      { input: "99/QĐ-TVCI/QĐ-TVCI", expectedNum: "99", expectedPrefix: "QĐ-TVCI", roundTrip: "99/QĐ-TVCI" },
    ];

    for (const { input, expectedNum, expectedPrefix, roundTrip } of slashlessSymbolCases) {
      it(`accurately parses and round-trips '${input}' without duplication`, () => {
        const base = getDefaultSettings("TVCI");
        const formValues: TemplateFormValues = { SO_KY_HIEU: input };
        const settings = formValuesToDocumentSettings(formValues, base);

        expect(settings.symbol.number).toBe(expectedNum);
        expect(settings.symbol.prefix).toBe(expectedPrefix);

        const syncedBack = documentSettingsToFormValues(settings);
        expect(syncedBack.SO_KY_HIEU).toBe(roundTrip);

        // Second round trip must remain completely identical (idempotency)
        const secondSettings = formValuesToDocumentSettings(syncedBack, base);
        expect(secondSettings.symbol.number).toBe(expectedNum);
        expect(secondSettings.symbol.prefix).toBe(expectedPrefix);

        const thirdSyncedBack = documentSettingsToFormValues(secondSettings);
        expect(thirdSyncedBack.SO_KY_HIEU).toBe(roundTrip);
      });
    }

    it("prevents double concatenation when settings has non-numeric number containing prefix", () => {
      const settings = getDefaultSettings("TVCI");
      settings.symbol.number = "QĐ-TVCI";
      settings.symbol.prefix = "TVCI";

      const formValues = documentSettingsToFormValues(settings);
      expect(formValues.SO_KY_HIEU).toBe("QĐ-TVCI");
      expect(formValues.SO_KY_HIEU).not.toContain("TVCI/TVCI");
      expect(formValues.SO_KY_HIEU).not.toContain("QĐ-TVCI/TVCI");
    });

    it("demonstrates multi-pass convergence on extreme 4-repeat synthetic inputs", () => {
      const base = getDefaultSettings("TVCI");
      // Single pass collapses 4 repeats to 2 repeats due to greedy 2-segment group matching
      const pass1 = cleanDocumentNumber("12/TVCI/TVCI/TVCI/TVCI");
      expect(pass1).toBe("12/TVCI/TVCI");

      // Pass 2 converges to canonical 12/TVCI
      const pass2 = cleanDocumentNumber(pass1);
      expect(pass2).toBe("12/TVCI");

      // When round-tripping through DocumentSettings:
      const settings1 = formValuesToDocumentSettings({ SO_KY_HIEU: pass2 }, base);
      expect(settings1.symbol.number).toBe("12");
      expect(settings1.symbol.prefix).toBe("TVCI");
      expect(documentSettingsToFormValues(settings1).SO_KY_HIEU).toBe("12/TVCI");
    });

    it("handles trailing and leading slashes defensively", () => {
      const base = getDefaultSettings("TVCI");

      // Leading slash "/TVCI"
      const s1 = formValuesToDocumentSettings({ SO_KY_HIEU: "/TVCI" }, base);
      expect(s1.symbol.number).toBe("");
      expect(s1.symbol.prefix).toBe("TVCI");
      expect(documentSettingsToFormValues(s1).SO_KY_HIEU).toBe("TVCI");

      // Trailing slash "99/"
      const s2 = formValuesToDocumentSettings({ SO_KY_HIEU: "99/" }, base);
      expect(s2.symbol.number).toBe("99");
      expect(s2.symbol.prefix).toBe("");
      expect(documentSettingsToFormValues(s2).SO_KY_HIEU).toBe("99");

      // Double slash "//"
      const s3 = formValuesToDocumentSettings({ SO_KY_HIEU: "//" }, base);
      expect(s3.symbol.number).toBe("");
      expect(s3.symbol.prefix).toBe("/");
    });
  });

  describe("B. Extreme Inputs and Boundary Conditions", () => {
    it("handles empty strings, whitespace, null, and undefined without crashing", () => {
      const base = getDefaultSettings("TVCI");
      base.agency.issuingAgency = "VIỆN CƠ KHÍ";
      base.symbol.location = "Hà Nội";
      base.docTitle = "Tiêu đề gốc";

      const emptyFormValues: TemplateFormValues = {
        CO_QUAN_BAN_HANH: "",
        DIA_DANH: "   \t\n  ",
        TRICH_YEU: null as unknown as string,
        SO_KY_HIEU: undefined as unknown as string,
        NOI_NHAN: "",
      };

      const updated = formValuesToDocumentSettings(emptyFormValues, base);

      // Empty/whitespace must not overwrite valid base defaults
      expect(updated.agency.issuingAgency).toBe("VIỆN CƠ KHÍ");
      expect(updated.symbol.location).toBe("Hà Nội");
      expect(updated.docTitle).toBe("Tiêu đề gốc");
    });

    it("handles 50,000 character extreme strings without memory leak or stack overflow", () => {
      const hugeString = "A".repeat(50000);
      const formValues: TemplateFormValues = {
        TRICH_YEU: hugeString,
        CO_QUAN_BAN_HANH: hugeString,
      };

      const settings = formValuesToDocumentSettings(formValues);
      expect(settings.docTitle).toHaveLength(50000);
      expect(settings.agency.issuingAgency).toHaveLength(50000);

      const roundTrip = documentSettingsToFormValues(settings);
      expect(roundTrip.TRICH_YEU).toHaveLength(50000);
      expect(roundTrip.CO_QUAN_BAN_HANH).toHaveLength(50000);
    });

    it("handles special characters, XML, HTML, SQL injection patterns, and Emojis safely", () => {
      const injectionPayloads: TemplateFormValues = {
        CO_QUAN_CHU_QUAN: "<w:p><w:r><w:t>Injected OpenXML</w:t></w:r></w:p>",
        CO_QUAN_BAN_HANH: "<script>alert('XSS')</script>",
        DIA_DANH: "Hà Nội 🇻🇳 ⭐ 𠜎 ' OR '1'='1; --",
        TRICH_YEU: "Về việc \"phê duyệt\" & 'nghiệm thu' 100% <cấp tốc>",
        CHUC_VU_NGUOI_KY: "CỤC TRƯỞNG & TỔNG GIÁM ĐỐC",
        NGUOI_KY: "Nguyễn Văn Đạt (Đại biểu QH)",
      };

      const settings = formValuesToDocumentSettings(injectionPayloads);
      expect(settings.agency.parentAgency).toBe(injectionPayloads.CO_QUAN_CHU_QUAN);
      expect(settings.agency.issuingAgency).toBe(injectionPayloads.CO_QUAN_BAN_HANH);
      expect(settings.symbol.location).toBe(injectionPayloads.DIA_DANH);
      expect(settings.docTitle).toBe(injectionPayloads.TRICH_YEU);
      expect(settings.signer.title).toBe(injectionPayloads.CHUC_VU_NGUOI_KY);
      expect(settings.signer.fullName).toBe(injectionPayloads.NGUOI_KY);

      const synced = documentSettingsToFormValues(settings);
      expect(synced.CO_QUAN_CHU_QUAN).toBe(injectionPayloads.CO_QUAN_CHU_QUAN);
      expect(synced.CO_QUAN_BAN_HANH).toBe(injectionPayloads.CO_QUAN_BAN_HANH);
      expect(synced.DIA_DANH).toBe(injectionPayloads.DIA_DANH);
      expect(synced.TRICH_YEU).toBe(injectionPayloads.TRICH_YEU);
      expect(synced.CHUC_VU_NGUOI_KY).toBe(injectionPayloads.CHUC_VU_NGUOI_KY);
      expect(synced.NGUOI_KY).toBe(injectionPayloads.NGUOI_KY);
    });

    it("handles complex recipient lists with mixed CRLF, leading/trailing blanks, and empty lines", () => {
      const messyRecipients = "\r\n  Ban Giám đốc  \r\n\r\n\tPhòng KH-TC\n  \nLưu: VT, TTTN.\r\n   ";
      const settings = formValuesToDocumentSettings({ NOI_NHAN: messyRecipients });

      expect(settings.recipients).toEqual([
        "Ban Giám đốc",
        "Phòng KH-TC",
        "Lưu: VT, TTTN.",
      ]);

      const formValues = documentSettingsToFormValues(settings);
      expect(formValues.NOI_NHAN).toBe("Ban Giám đốc\nPhòng KH-TC\nLưu: VT, TTTN.");
    });

    it("handles array recipients containing empty items and whitespace", () => {
      const arrayRecipients = ["Ban Giám đốc", "   ", "", "\t", "Lưu VT"];
      const settings = formValuesToDocumentSettings({ NOI_NHAN: arrayRecipients });

      expect(settings.recipients).toEqual(["Ban Giám đốc", "Lưu VT"]);
    });
  });

  describe("C. 500-Cycle Bidirectional Fuzzing & Invariant Verification", () => {
    it("preserves invariant stability and zero string accretion over 500 random transitions", () => {
      const agencies = [
        "TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM",
        "BỘ CÔNG THƯƠNG",
        "BỘ TÀI CHÍNH",
        "UBND TỈNH QUẢNG NINH",
      ];
      const issuingAgencies = [
        "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP",
        "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ",
        "CỤC KỸ THUẬT AN TOÀN",
      ];
      const locations = ["Hà Nội", "Quảng Ninh", "Đà Nẵng", "TP. Hồ Chí Minh", "Cẩm Phả"];
      const symbols = [
        "88/TVCI-TTTN",
        "QĐ-TVCI",
        "105",
        ".../TVCI",
        "Số: 12/TB-TVCI",
        "15/QĐ-TVCI/TVCI",
        "01/2026/NĐ-CP",
      ];
      const titles = [
        "Kế hoạch kiểm tra an toàn hầm lò",
        "Quyết định phê duyệt định mức",
        "Thông báo về việc tổ chức hội nghị",
      ];
      const signers = ["Trần Trọng Đạt", "Nguyễn Văn Nghiệp", "Lê Văn Luyện"];
      const titlesSigner = ["GIÁM ĐỐC TRUNG TÂM", "VIỆN TRƯỞNG", "CỤC TRƯỞNG"];

      let currentSettings = getDefaultSettings("TVCI");

      for (let i = 0; i < 500; i++) {
        const randomPatch: TemplateFormValues = {
          CO_QUAN_CHU_QUAN: agencies[i % agencies.length],
          CO_QUAN_BAN_HANH: issuingAgencies[i % issuingAgencies.length],
          DIA_DANH: locations[i % locations.length],
          SO_KY_HIEU: symbols[i % symbols.length],
          TRICH_YEU: titles[i % titles.length],
          CHUC_VU_NGUOI_KY: titlesSigner[i % titlesSigner.length],
          HO_TEN_NGUOI_KY: signers[i % signers.length],
          NOI_NHAN: ["- Như trên;", "- Lưu: VT."],
        };

        currentSettings = formValuesToDocumentSettings(randomPatch, currentSettings);

        // Verify round-trip conversion
        const intermediateForm = documentSettingsToFormValues(currentSettings);
        const secondSettings = formValuesToDocumentSettings(intermediateForm, currentSettings);

        // Verification of invariant: secondSettings must match currentSettings
        expect(secondSettings.agency.parentAgency).toBe(currentSettings.agency.parentAgency);
        expect(secondSettings.agency.issuingAgency).toBe(currentSettings.agency.issuingAgency);
        expect(secondSettings.symbol.location).toBe(currentSettings.symbol.location);
        expect(secondSettings.symbol.number).toBe(currentSettings.symbol.number);
        expect(secondSettings.symbol.prefix).toBe(currentSettings.symbol.prefix);
        expect(secondSettings.docTitle).toBe(currentSettings.docTitle);
        expect(secondSettings.signer.title).toBe(currentSettings.signer.title);
        expect(secondSettings.signer.fullName).toBe(currentSettings.signer.fullName);
        expect(secondSettings.recipients).toEqual(currentSettings.recipients);

        // Verify no symbol inflation
        expect(intermediateForm.SO_KY_HIEU?.length).toBeLessThanOrEqual(50);
      }
    });
  });

  describe("D. Event Dispatcher & Re-entrancy Protection", () => {
    it("handles re-entrant unsubscription during broadcast without error", () => {
      const target = new MockCustomEventTarget();
      let listener1Ran = false;
      let listener2Ran = false;

      let unsub1: (() => void) | null = null;
      let unsub2: (() => void) | null = null;

      unsub1 = subscribeToDocumentSettings(() => {
        listener1Ran = true;
        // Re-entrant: unsub1 unsubscribes itself and unsub2 during its own callback
        if (unsub1) unsub1();
        if (unsub2) unsub2();
      }, target);

      unsub2 = subscribeToDocumentSettings(() => {
        listener2Ran = true;
      }, target);

      const s = getDefaultSettings("TVCI");
      expect(() => {
        applyDocumentSettingsDefaultMessage(
          { type: "save_settings_default", settings: s },
          undefined,
          target
        );
      }).not.toThrow();

      expect(listener1Ran).toBe(true);
      expect(listener2Ran).toBe(true);

      // On next dispatch, neither should run
      listener1Ran = false;
      listener2Ran = false;

      applyDocumentSettingsDefaultMessage(
        { type: "save_settings_default", settings: s },
        undefined,
        target
      );

      expect(listener1Ran).toBe(false);
      expect(listener2Ran).toBe(false);
    });

    it("ignores non-save_settings_default events gracefully", () => {
      const target = new MockCustomEventTarget();
      let received = false;

      subscribeToDocumentSettings(() => {
        received = true;
      }, target);

      const result = applyDocumentSettingsDefaultMessage(
        { type: "unknown_message_type", settings: getDefaultSettings("TVCI") },
        undefined,
        target
      );

      expect(result).toBeNull();
      expect(received).toBe(false);
    });
  });
});
