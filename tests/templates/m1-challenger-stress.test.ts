import {
  cleanDocumentNumber,
  formatAdministrativeDate,
  normalizeTemplateFormValues,
  validateTemplateForm,
} from "../../src/templates/form-validation";
import {
  cleanDocumentNumber as webCleanDocumentNumber,
  formatAdministrativeDate as webFormatAdministrativeDate,
  validateDocumentNumber as webValidateDocumentNumber,
} from "../../web_app/src/templates/form-validation";

describe("M1 Challenger Empirical Stress Tests", () => {
  describe("1. cleanDocumentNumber extreme edge cases", () => {
    it("handles multiple repeated 'Số: Số: Số: 123/QĐ' prefixes", () => {
      const input = "Số: Số: Số: 123/QĐ";
      expect(cleanDocumentNumber(input)).toBe("123/QĐ");
      expect(webCleanDocumentNumber(input)).toBe("123/QĐ");
    });

    it("handles leading whitespace and repeated suffix segments '  Số: 45/VCNM-TTTN/VCNM-TTTN'", () => {
      const input = "  Số: 45/VCNM-TTTN/VCNM-TTTN";
      expect(cleanDocumentNumber(input)).toBe("45/VCNM-TTTN");
      expect(webCleanDocumentNumber(input)).toBe("45/VCNM-TTTN");
    });

    it("handles hyphen-slash contamination and suffix deduplication", () => {
      // Direct hyphen-slash duplication: 99/QĐ-TVCI/TVCI -> 99/QĐ-TVCI
      expect(cleanDocumentNumber("99/QĐ-TVCI/TVCI")).toBe("99/QĐ-TVCI");
      expect(webCleanDocumentNumber("99/QĐ-TVCI/TVCI")).toBe("99/QĐ-TVCI");

      // Complex suffix: 99/QĐ-TVCI-TVCI/TVCI -> 99/QĐ-TVCI-TVCI
      expect(cleanDocumentNumber("99/QĐ-TVCI-TVCI/TVCI")).toBe("99/QĐ-TVCI-TVCI");
      expect(webCleanDocumentNumber("99/QĐ-TVCI-TVCI/TVCI")).toBe("99/QĐ-TVCI-TVCI");

      // Multi-layer suffix: 123/QĐ-TVCI/TVCI/TVCI -> 123/QĐ-TVCI
      expect(cleanDocumentNumber("123/QĐ-TVCI/TVCI/TVCI")).toBe("123/QĐ-TVCI");
      expect(webCleanDocumentNumber("123/QĐ-TVCI/TVCI/TVCI")).toBe("123/QĐ-TVCI");
    });

    it("handles placeholder 'Số: [Ký hiệu]'", () => {
      const input = "Số: [Ký hiệu]";
      expect(cleanDocumentNumber(input)).toBe("[Ký hiệu]");
      expect(webCleanDocumentNumber(input)).toBe("[Ký hiệu]");
    });

    it("handles empty string, whitespace-only, null, and undefined safely", () => {
      expect(cleanDocumentNumber("")).toBe("");
      expect(cleanDocumentNumber("   ")).toBe("");
      expect(cleanDocumentNumber("\t \n \r ")).toBe("");
      expect(cleanDocumentNumber(null as unknown as string)).toBe("");
      expect(cleanDocumentNumber(undefined as unknown as string)).toBe("");

      expect(webCleanDocumentNumber("")).toBe("");
      expect(webCleanDocumentNumber("   ")).toBe("");
      expect(webCleanDocumentNumber("\t \n \r ")).toBe("");
      expect(webCleanDocumentNumber(null as unknown as string)).toBe("");
      expect(webCleanDocumentNumber(undefined as unknown as string)).toBe("");
    });

    it("handles case-insensitive prefixes and abnormal colons/spaces", () => {
      expect(cleanDocumentNumber("số: số: 10/BC-TVCI")).toBe("10/BC-TVCI");
      expect(cleanDocumentNumber("SỐ: SỐ: 01/QĐ-TVCI")).toBe("01/QĐ-TVCI");
      expect(cleanDocumentNumber("Số :  Số:   Số : 77/KH-VCNM")).toBe("77/KH-VCNM");
      expect(cleanDocumentNumber("Số:Số:05/QĐ")).toBe("05/QĐ");

      expect(webCleanDocumentNumber("số: số: 10/BC-TVCI")).toBe("10/BC-TVCI");
      expect(webCleanDocumentNumber("SỐ: SỐ: 01/QĐ-TVCI")).toBe("01/QĐ-TVCI");
      expect(webCleanDocumentNumber("Số :  Số:   Số : 77/KH-VCNM")).toBe("77/KH-VCNM");
    });

    it("handles multiple (3x) repeated slash segments", () => {
      expect(cleanDocumentNumber("12/VCNM/VCNM/VCNM")).toBe("12/VCNM");
      expect(webCleanDocumentNumber("12/VCNM/VCNM/VCNM")).toBe("12/VCNM");
    });

    it("handles prefix-only input gracefully", () => {
      expect(cleanDocumentNumber("Số:")).toBe("");
      expect(cleanDocumentNumber("Số: Số:")).toBe("");
      expect(webCleanDocumentNumber("Số:")).toBe("");
      expect(webCleanDocumentNumber("Số: Số:")).toBe("");
    });

    it("preserves legitimate year numbers and dashes in symbols", () => {
      expect(cleanDocumentNumber("Số: 01/2026/QĐ-TVCI")).toBe("01/2026/QĐ-TVCI");
      expect(cleanDocumentNumber("Số: 12/KH-ĐUQG")).toBe("12/KH-ĐUQG");
      expect(webCleanDocumentNumber("Số: 01/2026/QĐ-TVCI")).toBe("01/2026/QĐ-TVCI");
    });

    it("integrates with web app's validateDocumentNumber", () => {
      const validRes = webValidateDocumentNumber("Số: Số: 123/QĐ-TVCI");
      expect(validRes.valid).toBe(true);

      const emptyRes = webValidateDocumentNumber("Số:   ");
      expect(emptyRes.valid).toBe(false);
      expect(emptyRes.message).toContain("không được để trống");
    });
  });

  describe("2. formatAdministrativeDate across all localities and Decree 30 padding", () => {
    const testLocalities = [
      "Quảng Ninh",
      "Lào Cai",
      "TP. Hồ Chí Minh",
      "Bà Rịa - Vũng Tàu",
      "Hà Nội",
      "Đà Nẵng",
      "Cần Thơ",
      "Thái Nguyên",
      "Đắk Lắk",
      "Thừa Thiên Huế",
      "TP. Pleiku - Gia Lai",
    ];

    it("formats all specified localities correctly", () => {
      for (const locality of testLocalities) {
        const formatted = formatAdministrativeDate(locality, "2026-05-15");
        expect(formatted).toBe(`${locality}, ngày 15 tháng 5 năm 2026`);

        // Test reverse argument order (date, place)
        const reverseFormatted = formatAdministrativeDate("2026-05-15", locality);
        expect(reverseFormatted).toBe(`${locality}, ngày 15 tháng 5 năm 2026`);

        // Test Date object input
        const dateObjFormatted = formatAdministrativeDate(locality, new Date(2026, 4, 15));
        expect(dateObjFormatted).toBe(`${locality}, ngày 15 tháng 5 năm 2026`);
      }
    });

    it("verifies Decree 30/2020/NĐ-CP padding rules for ALL 12 months", () => {
      const monthExpectations: Array<{ month: number; expectedMonthStr: string }> = [
        { month: 1, expectedMonthStr: "tháng 01" }, // Month <= 2 padded with 0
        { month: 2, expectedMonthStr: "tháng 02" }, // Month <= 2 padded with 0
        { month: 3, expectedMonthStr: "tháng 3" },  // Month >= 3 unpadded
        { month: 4, expectedMonthStr: "tháng 4" },
        { month: 5, expectedMonthStr: "tháng 5" },
        { month: 6, expectedMonthStr: "tháng 6" },
        { month: 7, expectedMonthStr: "tháng 7" },
        { month: 8, expectedMonthStr: "tháng 8" },
        { month: 9, expectedMonthStr: "tháng 9" },
        { month: 10, expectedMonthStr: "tháng 10" },
        { month: 11, expectedMonthStr: "tháng 11" },
        { month: 12, expectedMonthStr: "tháng 12" },
      ];

      for (const { month, expectedMonthStr } of monthExpectations) {
        const isoDate = `2026-${String(month).padStart(2, "0")}-08`;
        const resultWord = formatAdministrativeDate("Bà Rịa - Vũng Tàu", isoDate);
        expect(resultWord).toBe(`Bà Rịa - Vũng Tàu, ngày 08 ${expectedMonthStr} năm 2026`);

        const resultWeb = webFormatAdministrativeDate("Bà Rịa - Vũng Tàu", isoDate);
        expect(resultWeb).toBe(`Bà Rịa - Vũng Tàu, ngày 08 ${expectedMonthStr} năm 2026`);
      }
    });

    it("verifies Decree 30/2020/NĐ-CP day padding (day < 10 padded, day >= 10 unpadded)", () => {
      expect(formatAdministrativeDate("Quảng Ninh", "2026-01-01")).toBe("Quảng Ninh, ngày 01 tháng 01 năm 2026");
      expect(formatAdministrativeDate("Quảng Ninh", "2026-01-09")).toBe("Quảng Ninh, ngày 09 tháng 01 năm 2026");
      expect(formatAdministrativeDate("Quảng Ninh", "2026-01-10")).toBe("Quảng Ninh, ngày 10 tháng 01 năm 2026");
      expect(formatAdministrativeDate("Quảng Ninh", "2026-01-31")).toBe("Quảng Ninh, ngày 31 tháng 01 năm 2026");
    });

    it("verifies leap year handling (29/02/2024 is valid, 29/02/2026 is invalid)", () => {
      // 2024 is leap year: 29/02/2024 is valid
      const leapFormatted = formatAdministrativeDate("Lào Cai", "2024-02-29");
      expect(leapFormatted).toBe("Lào Cai, ngày 29 tháng 02 năm 2024");

      // 2026 is non-leap year: 2026-02-29 is invalid date, returns raw string without crashing
      const nonLeapFormatted = formatAdministrativeDate("Lào Cai", "2026-02-29");
      expect(nonLeapFormatted).toBe("2026-02-29");
    });

    it("supports DD/MM/YYYY local date string format", () => {
      expect(formatAdministrativeDate("Quảng Ninh", "05/01/2026")).toBe("Quảng Ninh, ngày 05 tháng 01 năm 2026");
      expect(formatAdministrativeDate("Quảng Ninh", "15/5/2026")).toBe("Quảng Ninh, ngày 15 tháng 5 năm 2026");
    });

    it("falls back to 'Hà Nội' when locality is omitted, empty, or whitespace", () => {
      expect(formatAdministrativeDate("2026-03-15")).toBe("Hà Nội, ngày 15 tháng 3 năm 2026");
      expect(formatAdministrativeDate("", "2026-03-15")).toBe("Hà Nội, ngày 15 tháng 3 năm 2026");
      expect(formatAdministrativeDate("   ", "2026-03-15")).toBe("Hà Nội, ngày 15 tháng 3 năm 2026");
      expect(formatAdministrativeDate("2026-03-15", "")).toBe("Hà Nội, ngày 15 tháng 3 năm 2026");
    });

    it("correctly re-formats pre-existing administrative date strings preserving locality", () => {
      const existing = "TP. Hồ Chí Minh, ngày 02 tháng 09 năm 2026";
      expect(formatAdministrativeDate(existing)).toBe("TP. Hồ Chí Minh, ngày 02 tháng 9 năm 2026");
      expect(webFormatAdministrativeDate(existing)).toBe("TP. Hồ Chí Minh, ngày 02 tháng 9 năm 2026");
    });
  });

  describe("3. Biên bản auto-sync and explicit override toggle", () => {
    it("auto-syncs CHU_TRI to HO_TEN_CHU_TRI and THU_KY to HO_TEN_THU_KY by default", () => {
      const rawValues = {
        TEN_BIEN_BAN: "Biên bản họp hội đồng",
        CHU_TRI: "Nguyễn Văn Chủ Trì",
        THU_KY: "Trần Thị Thư Ký",
      };

      const normalized = normalizeTemplateFormValues("bien_ban", rawValues);
      expect(normalized.HO_TEN_CHU_TRI).toBe("Nguyễn Văn Chủ Trì");
      expect(normalized.HO_TEN_THU_KY).toBe("Trần Thị Thư Ký");

      // Required field validation passes because signers are auto-satisfied
      const errors = validateTemplateForm("bien_ban", rawValues);
      const signerErrors = errors.filter(
        (e) => e.tag === "HO_TEN_CHU_TRI" || e.tag === "HO_TEN_THU_KY"
      );
      expect(signerErrors).toHaveLength(0);
    });

    it("handles partial sync when only CHU_TRI is provided", () => {
      const rawValues = {
        TEN_BIEN_BAN: "Biên bản họp hội đồng",
        CHU_TRI: "Nguyễn Văn Chủ Trì",
      };

      const normalized = normalizeTemplateFormValues("bien_ban", rawValues);
      expect(normalized.HO_TEN_CHU_TRI).toBe("Nguyễn Văn Chủ Trì");
      expect(normalized.HO_TEN_THU_KY).toBeUndefined();

      // THU_KY / HO_TEN_THU_KY is still flagged as missing
      const errors = validateTemplateForm("bien_ban", rawValues);
      expect(errors.some((e) => e.tag === "THU_KY" || e.tag === "HO_TEN_THU_KY")).toBe(true);
      expect(errors.some((e) => e.tag === "HO_TEN_CHU_TRI")).toBe(false);
    });

    it("preserves explicit override when custom signer names are provided", () => {
      const overriddenValues = {
        TEN_BIEN_BAN: "Biên bản họp đại hội",
        CHU_TRI: "Nguyễn Văn Chủ Trì",
        THU_KY: "Trần Thị Thư Ký",
        HO_TEN_CHU_TRI: "Phạm Văn Người Ký Thay Chủ Trì",
        HO_TEN_THU_KY: "Lê Văn Thư Ký Đoàn",
      };

      const normalized = normalizeTemplateFormValues("bien_ban", overriddenValues);
      // Overridden names must NOT be replaced by CHU_TRI / THU_KY
      expect(normalized.HO_TEN_CHU_TRI).toBe("Phạm Văn Người Ký Thay Chủ Trì");
      expect(normalized.HO_TEN_THU_KY).toBe("Lê Văn Thư Ký Đoàn");

      const errors = validateTemplateForm("bien_ban", overriddenValues);
      const signerErrors = errors.filter(
        (e) => e.tag === "HO_TEN_CHU_TRI" || e.tag === "HO_TEN_THU_KY"
      );
      expect(signerErrors).toHaveLength(0);
    });

    it("simulates dynamic user flow: typing meeting roles -> auto-syncing -> overriding -> resetting", () => {
      // Step 1: User types CHU_TRI
      let values: Record<string, string> = {};
      let overrideSigners = false;

      function simulateFieldChange(field: string, input: string) {
        values[field] = input;
        if (field === "HO_TEN_CHU_TRI" || field === "HO_TEN_THU_KY") {
          overrideSigners = true;
        } else if (!overrideSigners) {
          if (field === "CHU_TRI") values["HO_TEN_CHU_TRI"] = input;
          if (field === "THU_KY") values["HO_TEN_THU_KY"] = input;
        }
      }

      function simulateToggleOverride(checked: boolean) {
        overrideSigners = checked;
        if (!checked) {
          if (values["CHU_TRI"]) values["HO_TEN_CHU_TRI"] = values["CHU_TRI"];
          if (values["THU_KY"]) values["HO_TEN_THU_KY"] = values["THU_KY"];
        }
      }

      // 1. Initial typing
      simulateFieldChange("CHU_TRI", "Trần Đình Trọng");
      simulateFieldChange("THU_KY", "Lê Văn Thư Ký");
      expect(values["HO_TEN_CHU_TRI"]).toBe("Trần Đình Trọng");
      expect(values["HO_TEN_THU_KY"]).toBe("Lê Văn Thư Ký");
      expect(overrideSigners).toBe(false);

      // 2. User checks override toggle and edits signer name
      simulateToggleOverride(true);
      simulateFieldChange("HO_TEN_CHU_TRI", "Nguyễn Văn Đại Diện");
      expect(values["HO_TEN_CHU_TRI"]).toBe("Nguyễn Văn Đại Diện");
      expect(values["CHU_TRI"]).toBe("Trần Đình Trọng");
      expect(overrideSigners).toBe(true);

      // 3. Modifying CHU_TRI while overridden does not change HO_TEN_CHU_TRI
      simulateFieldChange("CHU_TRI", "Trần Đình Trọng (Đổi người)");
      expect(values["HO_TEN_CHU_TRI"]).toBe("Nguyễn Văn Đại Diện");

      // 4. User unchecks override toggle -> instantly re-syncs
      simulateToggleOverride(false);
      expect(values["HO_TEN_CHU_TRI"]).toBe("Trần Đình Trọng (Đổi người)");
      expect(overrideSigners).toBe(false);
    });
  });
});
