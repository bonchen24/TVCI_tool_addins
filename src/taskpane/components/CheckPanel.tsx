import React, { useState } from "react";
import type { DocumentEvaluationSummary, ValidationIssue } from "../../rules/models";
import type { SpellcheckIssue } from "../../spellcheck/types";
import { loadVietnameseDictionary, loadUserDictionaryWords, addUserDictionaryWord } from "../../spellcheck/dictionary";
import { checkParagraphSnapshots } from "../../spellcheck/engine";
import { inspectDocumentParagraphs, selectParagraphByTargetId } from "../../word/formatting.service";
import { replaceFirstInSelection } from "../../word/selection.service";
import { analyzeExistingDocumentForConversion, type DocumentConversionPlan } from "../../rules/document-converter";
import type { TemplateRecord } from "../../templates/library";

export type CheckSubTab = "format" | "spelling" | "convert";

export interface CheckPanelProps {
  subTab: CheckSubTab;
  onSubTabChange: (tab: CheckSubTab) => void;
  busy: boolean;
  issues: ValidationIssue[];
  evaluationSummary: DocumentEvaluationSummary | null;
  templates: TemplateRecord[];
  onCheckFormat: () => void;
  onLocateIssue: (issue: ValidationIssue) => void;
  onFixIssue: (issue: ValidationIssue) => void;
  onFixAllSafe: () => void;
  on1ClickStandardize: () => void;
  onRollback: () => void;
  onApplyConversion: (template: TemplateRecord, fieldValues: Record<string, string>) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function CheckPanel({
  subTab,
  onSubTabChange,
  busy,
  issues,
  evaluationSummary,
  templates,
  onCheckFormat,
  onLocateIssue,
  onFixIssue,
  onFixAllSafe,
  on1ClickStandardize,
  onRollback,
  onApplyConversion,
  onNotify,
}: CheckPanelProps): React.ReactElement {
  const [spellBusy, setSpellBusy] = useState(false);
  const [spellIssues, setSpellIssues] = useState<SpellcheckIssue[]>([]);
  const [spellScanned, setSpellScanned] = useState(false);
  const [ignoredSpellIds, setIgnoredSpellIds] = useState<Set<string>>(() => new Set());
  const [userWords, setUserWords] = useState<string[]>(() => loadUserDictionaryWords());

  const [convertBusy, setConvertBusy] = useState(false);
  const [conversionPlan, setConversionPlan] = useState<DocumentConversionPlan | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [editedFields, setEditedFields] = useState<Record<string, string>>({});

  const runSpellcheck = async () => {
    setSpellBusy(true);
    try {
      const [dict, paragraphs] = await Promise.all([
        loadVietnameseDictionary(),
        inspectDocumentParagraphs(),
      ]);
      const found = checkParagraphSnapshots(
        paragraphs.map((p, idx) => ({ index: idx, targetId: p.id, text: p.text })),
        dict,
        userWords,
        ignoredSpellIds,
      );
      setSpellIssues(found);
      setSpellScanned(true);
      onNotify(found.length === 0 ? "Không phát hiện lỗi chính tả." : `Phát hiện ${found.length} lỗi chính tả/diễn đạt.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : String(err));
    } finally {
      setSpellBusy(false);
    }
  };

  const handleGotoSpellIssue = async (issue: SpellcheckIssue) => {
    if (!issue.targetId) return;
    await selectParagraphByTargetId(issue.targetId);
  };

  const handleReplaceSpellIssue = async (issue: SpellcheckIssue, suggestion: string) => {
    if (!issue.targetId) return;
    setSpellBusy(true);
    try {
      await selectParagraphByTargetId(issue.targetId);
      await replaceFirstInSelection(issue.text, suggestion);
      setSpellIssues((prev) => prev.filter((item) => item.id !== issue.id));
      onNotify(`Đã sửa “${issue.text}” → “${suggestion}”.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : String(err));
    } finally {
      setSpellBusy(false);
    }
  };

  const handleIgnoreSpellIssue = (issue: SpellcheckIssue) => {
    setIgnoredSpellIds((prev) => new Set(prev).add(issue.id));
    setSpellIssues((prev) => prev.filter((item) => item.id !== issue.id));
  };

  const handleAddUserWord = (issue: SpellcheckIssue) => {
    const next = addUserDictionaryWord(issue.text);
    setUserWords(next);
    setSpellIssues((prev) => prev.filter((item) => item.text.toLowerCase() !== issue.text.toLowerCase()));
    onNotify(`Đã thêm “${issue.text}” vào từ điển cá nhân.`);
  };

  const handleAnalyzeConversion = async () => {
    setConvertBusy(true);
    try {
      const paragraphs = await inspectDocumentParagraphs();
      const plan = analyzeExistingDocumentForConversion(
        paragraphs.map((p) => p.text),
        templates,
      );
      setConversionPlan(plan);
      setSelectedTemplateId(plan.selectedTemplateId);
      setEditedFields(Object.fromEntries(plan.fields.map((f) => [f.key, f.value])));
      onNotify(`Nhận diện: ${plan.detection.documentType} (${plan.detection.detectedOrg}). Hãy kiểm tra các trường cần xác nhận.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : String(err));
    } finally {
      setConvertBusy(false);
    }
  };

  const handleExecuteConversion = async () => {
    const targetTemplate = templates.find((t) => t.id === selectedTemplateId);
    if (!targetTemplate) {
      onNotify("Hãy chọn biểu mẫu đích trước khi chuyển đổi.");
      return;
    }
    setConvertBusy(true);
    try {
      await onApplyConversion(targetTemplate, editedFields);
      onNotify(`Đã chuyển đổi văn bản sang mẫu "${targetTemplate.name}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : String(err));
    } finally {
      setConvertBusy(false);
    }
  };

  return (
    <section className="taskpanePanel" aria-label="Kiểm tra và chuẩn hóa văn bản">
      <div className="tpSubTabs" role="tablist" aria-label="Chế độ kiểm tra">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === "format"}
          className={`tpSubTabBtn${subTab === "format" ? " is-active" : ""}`}
          onClick={() => onSubTabChange("format")}
        >
          Thể thức ({issues.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === "spelling"}
          className={`tpSubTabBtn${subTab === "spelling" ? " is-active" : ""}`}
          onClick={() => onSubTabChange("spelling")}
        >
          Chính tả ({spellIssues.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === "convert"}
          className={`tpSubTabBtn${subTab === "convert" ? " is-active" : ""}`}
          onClick={() => onSubTabChange("convert")}
        >
          Chuyển đổi mẫu
        </button>
      </div>

      {subTab === "format" && (
        <>
          {evaluationSummary && !evaluationSummary.isBlankDocument && (
            <div className="tpScoreBar">
              <div>
                <div className="tpScoreValue">
                  Đạt {evaluationSummary.passedRules}/{evaluationSummary.applicableRules} tiêu chí
                </div>
                <div className="tpScoreMeta">
                  {evaluationSummary.failedRules} cần sửa · {evaluationSummary.missingRules} thiếu
                </div>
              </div>
              <span className={`tpTag ${evaluationSummary.healthScore >= 90 ? "tpTagVerified" : evaluationSummary.healthScore >= 70 ? "tpTagWarn" : "tpTagDanger"}`}>
                {evaluationSummary.healthScore}%
              </span>
            </div>
          )}
          <div className="tpCardActions">
            <button type="button" className="tpBtn tpBtnPrimary" onClick={onCheckFormat} disabled={busy}>
              {busy ? "Đang kiểm tra..." : "Kiểm tra thể thức"}
            </button>
            <button type="button" className="tpBtn tpBtnSecondary" onClick={on1ClickStandardize} disabled={busy}>
              Chuẩn hóa nhanh
            </button>
            {issues.length > 0 && (
              <button type="button" className="tpBtn tpBtnSecondary" onClick={onFixAllSafe} disabled={busy}>
                Sửa an toàn
              </button>
            )}
            <button type="button" className="tpBtn tpBtnSecondary" onClick={onRollback} disabled={busy}>
              Hoàn tác
            </button>
          </div>
          {issues.length === 0 ? (
            <div className="tpEmpty">
              {evaluationSummary
                ? "Văn bản đạt chuẩn thể thức NĐ 30/2020/NĐ-CP."
                : "Nhấn “Kiểm tra thể thức” để rà soát khổ giấy, lề, font chữ và các thành phần bắt buộc."}
            </div>
          ) : (
            <div className="tpList">
              {issues.map((issue) => (
                <div key={issue.id} className="tpCard">
                  <div className="tpCardHead">
                    <span className="tpCardTitle">{issue.message}</span>
                    <span className={`tpTag ${issue.severity === "error" ? "tpTagDanger" : "tpTagWarn"}`}>
                      {issue.severity === "error" ? "Lỗi" : "Cảnh báo"}
                    </span>
                  </div>
                  <div className="tpCardActions">
                    <button type="button" className="tpBtn tpBtnSecondary" onClick={() => onLocateIssue(issue)} disabled={busy}>
                      Đi tới
                    </button>
                    {issue.autoFixable && (
                      <button type="button" className="tpBtn tpBtnPrimary" onClick={() => onFixIssue(issue)} disabled={busy}>
                        Sửa tự động
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {subTab === "spelling" && (
        <>
          <div className="tpCardActions">
            <button type="button" className="tpBtn tpBtnPrimary" onClick={() => void runSpellcheck()} disabled={spellBusy}>
              {spellBusy ? "Đang quét..." : "Quét chính tả tiếng Việt"}
            </button>
          </div>
          {spellIssues.length === 0 ? (
            <div className="tpEmpty">
              {spellScanned
                ? "Không phát hiện lỗi chính tả tiếng Việt."
                : "Nhấn “Quét chính tả tiếng Việt” để kiểm tra lỗi chính tả, từ lặp và dấu câu."}
            </div>
          ) : (
            <div className="tpList">
              {spellIssues.map((issue) => (
                <div key={issue.id} className="tpCard">
                  <div className="tpCardHead">
                    <span className="tpCardTitle">{issue.message}</span>
                    <span className={`tpTag ${issue.category === "spelling" ? "tpTagDanger" : "tpTagWarn"}`}>
                      {issue.category === "spelling" ? "Chính tả" : "Diễn đạt"}
                    </span>
                  </div>
                  <div className="tpCardActions">
                    {issue.suggestions.slice(0, 3).map((s) => (
                      <button
                        key={s}
                        type="button"
                        className="tpBtn tpBtnPrimary"
                        onClick={() => void handleReplaceSpellIssue(issue, s)}
                        disabled={spellBusy}
                      >
                        Sửa: {s}
                      </button>
                    ))}
                    <button type="button" className="tpBtn tpBtnSecondary" onClick={() => void handleGotoSpellIssue(issue)} disabled={spellBusy}>
                      Đi tới
                    </button>
                    <button type="button" className="tpBtn tpBtnSecondary" onClick={() => handleIgnoreSpellIssue(issue)} disabled={spellBusy}>
                      Bỏ qua
                    </button>
                    {issue.ruleId === "unknown-syllable" && (
                      <button type="button" className="tpBtn tpBtnSecondary" onClick={() => handleAddUserWord(issue)} disabled={spellBusy}>
                        + Từ điển
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {subTab === "convert" && (
        <>
          <div className="tpCardActions">
            <button type="button" className="tpBtn tpBtnPrimary" onClick={() => void handleAnalyzeConversion()} disabled={convertBusy}>
              {convertBusy ? "Đang phân tích..." : "Phân tích văn bản đang mở"}
            </button>
          </div>
          {!conversionPlan ? (
            <div className="tpEmpty">
              Mở văn bản Word có sẵn và nhấn “Phân tích văn bản đang mở” để nhận diện loại văn bản, bóc tách trường và chuyển sang biểu mẫu chuẩn.
            </div>
          ) : (
            <div className="tpList">
              <div className="tpCard">
                <div className="tpCardHead">
                  <span className="tpCardTitle">
                    Nhận diện: {conversionPlan.detection.documentType} ({conversionPlan.detection.detectedOrg === "DANG" ? "Đảng" : conversionPlan.detection.detectedOrg})
                  </span>
                  <span className={`tpTag ${conversionPlan.detection.confidence >= 0.75 ? "tpTagVerified" : "tpTagWarn"}`}>
                    {conversionPlan.detection.confidence >= 0.75 ? "Khớp cao" : "Cần kiểm tra"}
                  </span>
                </div>
                <label className="tpLabel" htmlFor="tp-convert-template">Biểu mẫu chuẩn đích</label>
                <select
                  id="tp-convert-template"
                  className="tpSelect"
                  value={selectedTemplateId}
                  onChange={(e) => setSelectedTemplateId(e.target.value)}
                >
                  {conversionPlan.suggestedTemplates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>{tpl.name} ({tpl.organization === "DANG" ? "Đảng" : tpl.organization})</option>
                  ))}
                </select>
              </div>

              {conversionPlan.fields.map((field) => (
                <div key={field.key} className="tpCard">
                  <div className="tpCardHead">
                    <label className="tpLabel" htmlFor={`conv-${field.key}`}>{field.label}</label>
                    {field.uncertain && <span className="tpTag tpTagWarn">Cần xác nhận</span>}
                  </div>
                  {field.key === "NOI_DUNG_CHINH" || field.key === "NOI_NHAN" ? (
                    <textarea
                      id={`conv-${field.key}`}
                      className="tpInput"
                      rows={field.key === "NOI_DUNG_CHINH" ? 4 : 2}
                      value={editedFields[field.key] ?? ""}
                      onChange={(e) => setEditedFields((prev) => ({ ...prev, [field.key]: e.target.value }))}
                    />
                  ) : (
                    <input
                      id={`conv-${field.key}`}
                      type="text"
                      className="tpInput"
                      value={editedFields[field.key] ?? ""}
                      onChange={(e) => setEditedFields((prev) => ({ ...prev, [field.key]: e.target.value }))}
                    />
                  )}
                </div>
              ))}

              <button
                type="button"
                className="tpBtn tpBtnPrimary"
                onClick={() => void handleExecuteConversion()}
                disabled={convertBusy || !selectedTemplateId}
              >
                {convertBusy ? "Đang chuyển đổi..." : "Áp dụng biểu mẫu chuẩn"}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
