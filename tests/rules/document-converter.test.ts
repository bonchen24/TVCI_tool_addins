import { analyzeExistingDocumentForConversion } from "../../src/rules/document-converter";
import { TEMPLATE_CATALOG } from "../../src/templates/catalog";

describe("Document conversion analyzer", () => {
  it("extracts administrative fields and ranks matching templates", () => {
    const sample = [
      "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP",
      "Số: 125/TVCI-KHTH",
      "Hà Nội, ngày 20 tháng 11 năm 2026",
      "V/v: Báo cáo tiến độ kiểm định thiết bị",
      "Kính gửi: Ban Giám đốc Viện",
      "Thực hiện kế hoạch kiểm định quý IV năm 2026, đơn vị đã hoàn thành 100% chỉ tiêu.",
      "Nơi nhận:",
      "- Như trên;",
      "- Lưu VT.",
      "GIÁM ĐỐC",
    ];
    const plan = analyzeExistingDocumentForConversion(sample, TEMPLATE_CATALOG);
    expect(plan.detection.detectedOrg).toBe("TVCI");
    expect(plan.suggestedTemplates.length).toBeGreaterThan(0);
    expect(plan.fields.find((f) => f.key === "SO_KY_HIEU")?.value).toBe("125/TVCI-KHTH");
    expect(plan.fields.find((f) => f.key === "TRICH_YEU")?.value).toContain("Báo cáo tiến độ");
    expect(plan.fields.find((f) => f.key === "SO_KY_HIEU")?.uncertain).toBe(false);
  });

  it("marks missing fields as uncertain so UI requires user confirmation", () => {
    const plan = analyzeExistingDocumentForConversion(["Đoạn văn bản tự do chưa có quốc hiệu tiêu ngữ."], TEMPLATE_CATALOG);
    expect(plan.fields.find((f) => f.key === "SO_KY_HIEU")?.uncertain).toBe(true);
    expect(plan.fields.find((f) => f.key === "NGAY_BAN_HANH")?.uncertain).toBe(true);
  });
});
