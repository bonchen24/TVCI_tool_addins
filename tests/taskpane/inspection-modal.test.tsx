import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { InspectionModal } from "../../src/taskpane/components/InspectionModal";
import type { DocumentEvaluationSummary, RuleEvaluationResult, ValidationIssue } from "../../src/rules/models";

const results: RuleEvaluationResult[] = [
  { ruleId: "page.a4", category: "page", title: "Khổ giấy A4", status: "PASS" },
  {
    ruleId: "header.agency_name",
    category: "header",
    title: "Tên cơ quan ban hành",
    status: "FAIL",
    message: "Tên cơ quan chưa đúng",
  },
  { ruleId: "symbol_date.number_symbol", category: "symbol_date", title: "Số, ký hiệu", status: "MISSING" },
  { ruleId: "title.document_type", category: "title", title: "Tên loại văn bản", status: "PASS" },
  { ruleId: "recipients.addressee", category: "recipients", title: "Kính gửi", status: "FAIL" },
  { ruleId: "body.fontName", category: "body", title: "Phông chữ", status: "FAIL" },
  { ruleId: "signer.name", category: "signer", title: "Họ tên người ký", status: "PASS" },
];

const summary: DocumentEvaluationSummary = {
  isBlankDocument: false,
  totalRules: 7,
  applicableRules: 7,
  passedRules: 3,
  failedRules: 3,
  missingRules: 1,
  notApplicableRules: 0,
  healthScore: 43,
  results,
  issues: [],
};

const issues: ValidationIssue[] = [
  {
    id: "issue-header",
    ruleId: "header.agency_name",
    targetId: "doc:p:0",
    message: "Tên cơ quan chưa đúng",
    severity: "error",
    autoFixable: false,
    actual: "Tên hiện tại",
    expected: "Tên theo quy định",
  },
  {
    id: "issue-recipients",
    ruleId: "recipients.addressee",
    targetId: "doc:p:2",
    message: "Khối Kính gửi cần được kiểm tra",
    severity: "error",
    autoFixable: false,
    actual: "Đơn vị A",
    expected: "Đơn vị B",
  },
  {
    id: "issue-body",
    ruleId: "body.fontName",
    targetId: "doc:p:4",
    message: "Phông chữ chưa đúng",
    severity: "error",
    autoFixable: true,
    actual: "Arial",
    expected: "Times New Roman",
  },
];

function renderInspection(busy = false): string {
  return renderToStaticMarkup(
    <InspectionModal
      isOpen
      onClose={() => undefined}
      onCheck={async () => undefined}
      summary={summary}
      issues={issues}
      onLocateIssue={() => undefined}
      onFixIssue={() => undefined}
      onFixAllSafe={() => undefined}
      busy={busy}
    />,
  );
}

describe("InspectionModal grouped results", () => {
  it("groups the seven rule categories and shows counts, values, and review state", () => {
    const markup = renderInspection();

    expect(markup).toContain("Khổ giấy, căn lề");
    expect(markup).toContain("Quốc hiệu, tiêu ngữ, cơ quan");
    expect(markup).toContain("Số, ký hiệu, ngày tháng");
    expect(markup).toContain("Tên loại, trích yếu");
    expect(markup).toContain("Kính gửi, nơi nhận");
    expect(markup).toContain("Nội dung");
    expect(markup).toContain("Người ký");
    expect(markup).toContain("Đạt 1");
    expect(markup).toContain("Sai 1");
    expect(markup).toContain("Thiếu 1");
    expect(markup).toContain("Hiện tại:");
    expect(markup).toContain("Tên hiện tại");
    expect(markup).toContain("Mong đợi:");
    expect(markup).toContain("Tên theo quy định");
    expect(markup).toContain("Cần người duyệt");
    expect(markup).toContain("Đi tới");
    expect(markup).toContain("Sửa");
    expect(markup.match(/>Sửa<\/button>/g)).toHaveLength(1);
    expect(markup.match(/aria-pressed="(?:true|false)"/g)).toHaveLength(3);
    expect(markup).toContain("aria-expanded=\"true\"");
    expect(markup).not.toContain("Bỏ qua");
  });

  it("shows an accessible busy status and disables actions while work is running", () => {
    const markup = renderInspection(true);

    expect(markup).toContain("role=\"status\"");
    expect(markup).toContain("aria-busy=\"true\"");
    expect(markup).toContain("disabled=\"\"");
  });
});
