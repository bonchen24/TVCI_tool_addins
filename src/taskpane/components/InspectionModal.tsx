import React, { useState } from "react";
import type { ValidationIssue, DocumentEvaluationSummary, RuleCategory, RuleEvaluationResult } from "../../rules/models";

export interface InspectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCheck: () => Promise<void>;
  summary: DocumentEvaluationSummary | null;
  issues: ValidationIssue[];
  onLocateIssue: (issue: ValidationIssue) => void;
  onFixIssue: (issue: ValidationIssue) => void;
  onFixAllSafe: () => void;
  on1ClickStandardize?: () => void;
  onRollback?: () => void;
  busy: boolean;
}

type FilterStatus = "all" | "fail" | "missing";

const CATEGORY_ORDER: RuleCategory[] = ["page", "header", "symbol_date", "title", "recipients", "body", "signer"];

const CATEGORY_LABELS: Record<RuleCategory, string> = {
  page: "Khổ giấy, căn lề",
  header: "Quốc hiệu, tiêu ngữ, cơ quan",
  symbol_date: "Số, ký hiệu, ngày tháng",
  title: "Tên loại, trích yếu",
  recipients: "Kính gửi, nơi nhận",
  body: "Nội dung",
  signer: "Người ký",
};

function statusCounts(results: RuleEvaluationResult[]): { pass: number; fail: number; missing: number } {
  return {
    pass: results.filter((result) => result.status === "PASS").length,
    fail: results.filter((result) => result.status === "FAIL").length,
    missing: results.filter((result) => result.status === "MISSING").length,
  };
}

export function InspectionModal({
  isOpen,
  onClose,
  onCheck,
  summary,
  issues,
  onLocateIssue,
  onFixIssue,
  onFixAllSafe,
  on1ClickStandardize,
  onRollback,
  busy,
}: InspectionModalProps): React.ReactElement | null {
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [collapsedCategories, setCollapsedCategories] = useState<Set<RuleCategory>>(() => new Set());

  const isDialog = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("dialog") === "1";

  if (!isOpen) return null;

  const isBlank = summary?.isBlankDocument === true;
  const safeIssuesCount = issues.filter((issue) => issue.autoFixable).length;
  const failCount = summary?.failedRules ?? 0;
  const missingCount = summary?.missingRules ?? 0;
  const passCount = summary?.passedRules ?? 0;
  const totalCount = summary?.applicableRules ?? 0;
  const allResults = summary?.results ?? [];
  const filteredResults = allResults.filter((result) => {
    if (filter === "fail") return result.status === "FAIL";
    if (filter === "missing") return result.status === "MISSING";
    return true;
  });
  const groupedResults = CATEGORY_ORDER
    .map((category) => ({
      category,
      results: filteredResults.filter((result) => result.category === category),
    }))
    .filter((group) => group.results.length > 0);

  const toggleCategory = (category: RuleCategory) => {
    setCollapsedCategories((current) => {
      const next = new Set(current);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  };

  const modalContent = (
    <div
      className={`inspectionModalDialog ${isDialog ? "dialogRootWindow" : "modalDialog"}`}
      role="dialog"
      aria-modal="true"
      aria-label="Kiểm tra thể thức văn bản"
      aria-busy={busy}
      style={isDialog
        ? { boxSizing: "border-box", width: "100%", height: "100vh", minHeight: 0, display: "flex", flexDirection: "column", background: "#f8fafc" }
        : { boxSizing: "border-box", maxWidth: 760, width: "95%", height: "80vh", minHeight: 0, display: "flex", flexDirection: "column" }}
      onClick={(event) => event.stopPropagation()}
    >
      <div className="modalHeader" style={{ padding: "10px 16px", borderBottom: "1px solid #e2e8f0", background: "#ffffff", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 13.5, color: "#0f3f67" }}>KIỂM TRA THỂ THỨC VĂN BẢN</div>
          <div style={{ fontSize: 10.5, color: "#64748b" }}>
            Đánh giá quy cách thể thức theo Nghị định 30/2020/NĐ-CP
          </div>
        </div>
        <button type="button" className="modalCloseBtn" onClick={onClose} title="Đóng" aria-label="Đóng">
          ✕
        </button>
      </div>

      <div className="modalBody" aria-busy={busy} style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "12px 16px", background: "#ffffff" }}>
        {busy && (
          <div role="status" aria-live="polite" style={{ marginBottom: 10, padding: "8px 10px", borderRadius: 5, background: "#eff6ff", color: "#1d4ed8", fontSize: 12 }}>
            Đang xử lý kiểm tra và cập nhật thể thức...
          </div>
        )}

        {isBlank ? (
          <div style={{ padding: 24, textAlign: "center", color: "#b45309", background: "#fffbeb", borderRadius: 6, border: "1px solid #fde68a" }}>
            <div style={{ fontWeight: 700, fontSize: 13 }}>Tài liệu chưa có nội dung</div>
            <div style={{ fontSize: 11, marginTop: 4 }}>Hãy tạo văn bản hoặc chọn mẫu trên Ribbon trước khi kiểm tra.</div>
          </div>
        ) : summary ? (
          <>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 6, padding: "8px 12px", marginBottom: 12 }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
                <div>
                  <span style={{ fontSize: 16, fontWeight: 700, color: "#0d4f8b" }}>{passCount} / {totalCount}</span>
                  <span style={{ fontSize: 11, color: "#64748b", marginLeft: 4 }}>đạt</span>
                </div>
                {failCount > 0 && <div style={{ color: "#dc2626", fontWeight: 700, fontSize: 12 }}>{failCount} lỗi cần sửa</div>}
                {missingCount > 0 && <div style={{ color: "#d97706", fontWeight: 600, fontSize: 12 }}>{missingCount} thiếu</div>}
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }} aria-label="Lọc kết quả kiểm tra">
                <button type="button" className={`btn ${filter === "all" ? "btn-primary" : "btn-outline"}`} style={{ minHeight: 26, fontSize: 11, padding: "0 10px" }} onClick={() => setFilter("all")} aria-pressed={filter === "all"}>
                  Tất cả ({allResults.length})
                </button>
                <button type="button" className={`btn ${filter === "fail" ? "btn-primary" : "btn-outline"}`} style={{ minHeight: 26, fontSize: 11, padding: "0 10px" }} onClick={() => setFilter("fail")} aria-pressed={filter === "fail"}>
                  Cần sửa ({failCount})
                </button>
                <button type="button" className={`btn ${filter === "missing" ? "btn-primary" : "btn-outline"}`} style={{ minHeight: 26, fontSize: 11, padding: "0 10px" }} onClick={() => setFilter("missing")} aria-pressed={filter === "missing"}>
                  Thiếu ({missingCount})
                </button>
              </div>
            </div>

            {groupedResults.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {groupedResults.map(({ category, results: categoryResults }) => {
                  const counts = statusCounts(categoryResults);
                  const collapsed = collapsedCategories.has(category);
                  const groupId = `inspection-category-${category}`;

                  return (
                    <section key={category} aria-label={CATEGORY_LABELS[category]} style={{ border: "1px solid #e2e8f0", borderRadius: 6, overflow: "hidden" }}>
                      <button
                        type="button"
                        aria-expanded={!collapsed}
                        aria-controls={groupId}
                        aria-label={`${CATEGORY_LABELS[category]}: Đạt ${counts.pass}, sai ${counts.fail}, thiếu ${counts.missing}`}
                        onClick={() => toggleCategory(category)}
                        style={{ boxSizing: "border-box", width: "100%", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "9px 12px", border: 0, background: "#f8fafc", color: "#1e293b", textAlign: "left", cursor: "pointer" }}
                      >
                        <span style={{ fontWeight: 700, fontSize: 12 }}>{CATEGORY_LABELS[category]}</span>
                        <span style={{ display: "flex", flexWrap: "wrap", gap: 10, fontSize: 10.5, color: "#475569" }}>
                          <span style={{ color: "#15803d" }}>Đạt {counts.pass}</span>
                          <span style={{ color: "#b91c1c" }}>Sai {counts.fail}</span>
                          <span style={{ color: "#b45309" }}>Thiếu {counts.missing}</span>
                          <span aria-hidden="true">{collapsed ? "＋" : "−"}</span>
                        </span>
                      </button>

                      <div id={groupId} hidden={collapsed} style={{ display: collapsed ? "none" : "flex", flexDirection: "column", gap: 6, padding: 8 }}>
                        {categoryResults.map((result) => {
                          const issue = issues.find((candidate) => candidate.ruleId === result.ruleId);
                          const isPass = result.status === "PASS";
                          const isFail = result.status === "FAIL";
                          const isMissing = result.status === "MISSING";
                          const canFix = issue?.autoFixable === true;
                          const needsReview = (isFail || isMissing) && !canFix;
                          const actual = issue?.actual ?? result.actual;
                          const expected = issue?.expected ?? result.expected;
                          const statusColor = isPass ? "#16a34a" : isFail ? "#dc2626" : isMissing ? "#d97706" : "#64748b";
                          const borderColor = isFail ? "#fca5a5" : isMissing ? "#fde68a" : "#e2e8f0";
                          const background = isFail ? "#fff5f5" : isMissing ? "#fffbeb" : "#ffffff";

                          return (
                            <div key={result.ruleId} style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: 8, padding: "8px 10px", borderRadius: 4, border: `1px solid ${borderColor}`, background }}>
                              <div style={{ display: "flex", alignItems: "flex-start", gap: 10, flex: "1 1 220px", minWidth: 0 }}>
                                <span aria-hidden="true" style={{ flex: "0 0 auto", fontWeight: 700, fontSize: 14, color: statusColor }}>{isPass ? "✓" : isFail ? "✕" : isMissing ? "!" : "–"}</span>
                                <div style={{ minWidth: 0, flex: 1 }}>
                                  <div style={{ fontWeight: 600, fontSize: 11.5, color: "#1e293b", overflowWrap: "anywhere" }}>{result.title}</div>
                                  {result.message && !isPass && <div style={{ fontSize: 10.5, color: "#64748b", overflowWrap: "anywhere" }}>{result.message}</div>}
                                  {needsReview && <div style={{ display: "inline-block", marginTop: 4, padding: "2px 6px", borderRadius: 10, background: "#fff7ed", color: "#9a3412", fontSize: 10, fontWeight: 700 }}>Cần người duyệt</div>}
                                  {(actual !== undefined || expected !== undefined) && (
                                    <div style={{ display: "flex", flexWrap: "wrap", gap: "3px 12px", marginTop: 5, fontSize: 10.5, color: "#475569", overflowWrap: "anywhere" }}>
                                      {actual !== undefined && <span><strong>Hiện tại:</strong> {String(actual)}</span>}
                                      {expected !== undefined && <span><strong>Mong đợi:</strong> {String(expected)}</span>}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {(isFail || isMissing) && issue && (
                                <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginLeft: "auto", flex: "0 0 auto" }}>
                                  <button type="button" className="btn btn-outline" style={{ minHeight: 26, fontSize: 10.5, padding: "0 8px" }} onClick={() => onLocateIssue(issue)} disabled={busy}>
                                    Đi tới
                                  </button>
                                  {canFix && (
                                    <button type="button" className="btn btn-primary" style={{ minHeight: 26, fontSize: 10.5, padding: "0 8px", background: "#0d4f8b" }} onClick={() => onFixIssue(issue)} disabled={busy}>
                                      Sửa
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            ) : (
              <div style={{ padding: "24px 12px", textAlign: "center", color: "#64748b", fontSize: 12 }}>
                Không có kết quả phù hợp với bộ lọc.
              </div>
            )}
          </>
        ) : (
          <div style={{ padding: 30, textAlign: "center", color: "#64748b", fontSize: 12 }}>
            Đang tải kết quả rà soát thể thức...
          </div>
        )}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "10px 16px", borderTop: "1px solid #e2e8f0", background: "#f8fafc" }}>
        <button type="button" className="btn btn-outline" style={{ minHeight: 32, fontSize: 11.5, padding: "0 14px" }} onClick={() => void onCheck()} disabled={busy}>
          {busy ? "Đang quét..." : "🔄 Quét lại"}
        </button>

        <div style={{ display: "flex", flex: "1 1 280px", flexWrap: "wrap", justifyContent: "flex-end", gap: 8, minWidth: 0 }}>
          {on1ClickStandardize && (
            <button type="button" className="btn btn-outline" style={{ minHeight: 32, fontSize: 11.5, padding: "0 12px" }} onClick={on1ClickStandardize} disabled={busy}>
              Chuẩn hóa
            </button>
          )}
          {onRollback && (
            <button type="button" className="btn btn-outline" style={{ minHeight: 32, fontSize: 11.5, padding: "0 12px" }} onClick={onRollback} disabled={busy}>
              Hoàn tác
            </button>
          )}
          {safeIssuesCount > 0 && (
            <button type="button" className="btn btn-primary" style={{ minHeight: 32, fontSize: 11.5, padding: "0 16px", background: "#0d4f8b" }} onClick={onFixAllSafe} disabled={busy}>
              ⚡ Sửa tất cả {safeIssuesCount} lỗi an toàn
            </button>
          )}
          <button type="button" className="btn btn-outline" style={{ minHeight: 32, fontSize: 11.5, padding: "0 14px" }} onClick={onClose}>
            Đóng
          </button>
        </div>
      </div>
    </div>
  );

  if (isDialog) return modalContent;

  return (
    <div className="modalBackdrop" onClick={onClose}>
      {modalContent}
    </div>
  );
}
