import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SmartDraftingModal } from "../../src/taskpane/components/SmartDraftingModal";
import type { TemplateRecord } from "../../src/templates/library";

const template: TemplateRecord = {
  id: "test-cong-van",
  name: "Công văn kiểm thử",
  organization: "TVCI",
  department: "",
  documentType: "Công văn",
  keywords: [],
  source: { kind: "user", storageId: "test" },
  version: "1",
  status: "active",
};
const reportTemplate: TemplateRecord = { ...template, id: "test-bao-cao", documentType: "Báo cáo", name: "Báo cáo kiểm thử" };

function renderModal(initialTemplate?: TemplateRecord): string {
  return renderToStaticMarkup(
    <SmartDraftingModal
      isOpen
      onClose={() => undefined}
      templates={[template]}
      initialTemplate={initialTemplate}
      aiSettings={{ provider: "openai", model: "test-model", apiKey: "" }}
      onOpenAiSettings={() => undefined}
      onCompleteAndFill={async () => undefined}
    />,
  );
}

describe("SmartDraftingModal guided workflow", () => {
  it("shows three steps that match template selection, guided input, and review", () => {
    const markup = renderModal();

    expect(markup).toContain("Bước 1: Chọn mẫu");
    expect(markup).toContain("Bước 2: Nhập yêu cầu và dữ kiện");
    expect(markup).toContain("Bước 3: Xem và sửa dự thảo");
    expect(markup).not.toContain("Quy trình 5 bước");
  });

  it("asks for required schema data first and keeps optional fields collapsed", () => {
    const markup = renderModal(reportTemplate);

    expect(markup).toContain("Yêu cầu và nội dung cần soạn");
    expect(markup).toContain("Dữ kiện bắt buộc theo biểu mẫu");
    expect(markup).toContain("Số và ký hiệu");
    expect(markup).toContain("Ngày ban hành");
    expect(markup).toContain("Thông tin bổ sung (tùy chọn)");
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).toContain("Không tự thêm căn cứ pháp luật, số liệu, ngày tháng hoặc tên cơ quan/đơn vị còn thiếu.");
    expect(markup.indexOf("Dữ kiện bắt buộc theo biểu mẫu")).toBeLessThan(markup.indexOf("Thông tin bổ sung (tùy chọn)"));
    expect(markup).not.toContain("Xác nhận và điền vào Word");
  });
});
