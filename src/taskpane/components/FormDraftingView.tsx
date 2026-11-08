import React from "react";
import type { TemplateRecord } from "../../templates/library";
import type { TemplateFormAiSuggestion } from "../../ai/template-form";
import {
  isMainContentField,
  type TemplateFormField,
  type TemplateFormSchema,
  type TemplateFormValue,
  type TemplateFormValues,
} from "../../templates/form-schema";
import { MIN_TEMPLATE_FORM_AI_CONFIDENCE } from "../../ai/template-form";
import { templateFormInputToValue, templateFormInputValue } from "../template-form.service";
import { formatDateForUi, normalizeDateInputValue } from "../../templates/form-validation";
import { A4DocumentPreview } from "./A4DocumentPreview";
import { FORM_WORKFLOW_STEPS, getFormWorkflowStatus } from "../form-workflow";
import { SearchableSelect } from "./SearchableSelect";
import { VietnameseDatePicker } from "./VietnameseDatePicker";
import {
  getCatalogOptionsForField,
  VIETNAMESE_PROVINCES,
} from "../../templates/administrative-catalogs";

const PRESET_OPTIONS: Record<string, string[]> = {
  CO_QUAN_CHU_QUAN: [
    "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN",
    "TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM",
    "BỘ CÔNG THƯƠNG",
  ],
  CO_QUAN_BAN_HANH: [
    "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN",
    "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP",
    "TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM",
  ],
  DON_VI_BAN_HANH: [
    "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP",
    "PHÒNG THỬ NGHIỆM & ĐO LƯỜNG CHẤT LƯỢNG",
    "PHÒNG KIỂM ĐỊNH AN TOÀN THIẾT BỊ",
  ],
  DIA_DANH: [
    "Hà Nội",
    "Quảng Ninh",
    "Cẩm Phả",
    "Hạ Long",
    "Uông Bí",
    "Thái Nguyên",
    "Lào Cai",
    ...VIETNAMESE_PROVINCES.map((p) => p.name),
  ],
  CHUC_VU_NGUOI_KY: [
    "GIÁM ĐỐC",
    "PHÓ GIÁM ĐỐC",
    "VIỆN TRƯỞNG",
    "PHÓ VIỆN TRƯỞNG",
    "TRƯỞNG PHÒNG",
    "PHÓ TRƯỞNG PHÒNG",
  ],
  CAN_CU: [
    "Căn cứ Nghị định số 30/2020/NĐ-CP ngày 05/3/2020 của Chính phủ về công tác văn thư;",
    "Căn cứ Điều lệ tổ chức và hoạt động của Viện Cơ khí Năng lượng và Mỏ - Vinacomin;",
    "Căn cứ Quy chế làm việc của Trung tâm Thử nghiệm - Kiểm định Công nghiệp;",
    "Theo đề nghị của Trưởng phòng Thử nghiệm và Đo lường chất lượng,",
  ],
  NOI_NHAN: [
    "- Như trên;\n- Lưu: VT, TVCI.",
    "- Lãnh đạo Viện (để b/c);\n- Các đơn vị liên quan (để t/h);\n- Lưu: VT, hồ sơ.",
    "- Ban Giám đốc TVCI;\n- Các phòng nghiệp vụ;\n- Lưu: VT.",
  ],
  KY_BAO_CAO: [
    "Tháng " + (new Date().getMonth() + 1) + " năm " + new Date().getFullYear(),
    "Quý " + Math.floor((new Date().getMonth() + 3) / 3) + " năm " + new Date().getFullYear(),
    "6 tháng đầu năm " + new Date().getFullYear(),
    "Năm " + new Date().getFullYear(),
  ],
};


export interface FormDraftingViewProps {
  template: TemplateRecord;
  schema: TemplateFormSchema;
  values: TemplateFormValues;
  sourceText: string;
  suggestions: TemplateFormAiSuggestion[];
  busy: boolean;
  syncMessage?: string;
  relatedKnowledgeCount?: number;
  onOpenRelatedKnowledge?: () => void;
  onOpenLearnExperience?: () => void;
  onChange: (tag: string, value: TemplateFormValue) => void;
  onClose: () => void;
  onInsertBlank: () => void;
  onInsertAndFill: () => void;
  onApplyToWord: () => void;
  onSaveDraft: () => void;
  onChangeTemplate: () => void;
  onSourceTextChange: (value: string) => void;
  onSuggestAi: () => void;
  onAcceptAi: () => void;
  onReviewAi: (tag: string) => void;
  onAiValueChange: (tag: string, value: string) => void;
}

function fieldControl(
  field: TemplateFormField,
  value: string,
  onChange: (value: string) => void,
  place?: string
): React.ReactNode {
  if (field.type === "date") {
    return (
      <VietnameseDatePicker
        id={`form-date-${field.tag}`}
        value={value}
        onChange={(newVal) => onChange(newVal)}
        place={place || "Hà Nội"}
        placeholder="dd/mm/yyyy"
      />
    );
  }

  const catalogOptions = getCatalogOptionsForField(
    field.tag,
    field.tag,
    field.options
  );

  if (field.type === "select" || catalogOptions) {
    return (
      <SearchableSelect
        id={`form-select-${field.tag}`}
        value={value}
        onChange={(newVal) => onChange(newVal)}
        options={catalogOptions || (field.options as any) || []}
        allowCustomValue={true}
        placeholder={field.placeholder || "Chọn hoặc nhập giá trị..."}
      />
    );
  }

  if (field.type === "textarea" || field.type === "multi-line" || field.type === "repeatable") {
    return (
      <textarea
        value={value}
        rows={field.type === "textarea" ? 4 : 3}
        onChange={(event) => onChange(event.target.value)}
        placeholder={field.placeholder}
      />
    );
  }

  return (
    <input
      type="text"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={field.placeholder}
    />
  );
}

export function FormDraftingView({
  template,
  schema,
  values,
  sourceText,
  suggestions,
  busy,
  syncMessage,
  relatedKnowledgeCount = 0,
  onOpenRelatedKnowledge,
  onOpenLearnExperience,
  onChange,
  onClose,
  onInsertBlank,
  onInsertAndFill,
  onApplyToWord,
  onSaveDraft,
  onChangeTemplate,
  onSourceTextChange,
  onSuggestAi,
  onAcceptAi,
  onReviewAi,
  onAiValueChange,
}: FormDraftingViewProps): React.ReactElement {
  const requiresReview = suggestions.some(
    (suggestion) => suggestion.confidence < MIN_TEMPLATE_FORM_AI_CONFIDENCE && suggestion.reviewed !== true
  );
  const workflowStatus = getFormWorkflowStatus(schema, values, suggestions.length);
  const activeWorkflowIndex = FORM_WORKFLOW_STEPS.findIndex((step) => step.id === workflowStatus.activeStep);
  const syncIsError = Boolean(syncMessage && /lỗi|không thể|thất bại/i.test(syncMessage));

  const breadcrumbOrg = template.organization === "TVCI"
    ? "Trung tâm Thử nghiệm - Kiểm định Công nghiệp"
    : template.organization === "IEMM"
      ? "Viện Cơ khí Năng lượng và Mỏ - Vinacomin"
      : "Văn bản Đảng";
  const breadcrumbDept = template.department || "Văn bản chung";
  const breadcrumbType = template.documentType;

  const isMinutes = schema.documentType === "Biên bản" || schema.label === "Biên bản";
  const [overrideSigners, setOverrideSigners] = React.useState<boolean>(() => {
    const customChair = Boolean(values.HO_TEN_CHU_TRI && values.CHU_TRI && values.HO_TEN_CHU_TRI !== values.CHU_TRI);
    const customSec = Boolean(values.HO_TEN_THU_KY && values.THU_KY && values.HO_TEN_THU_KY !== values.THU_KY);
    return customChair || customSec;
  });

  const handleFieldChange = (field: TemplateFormField, input: string) => {
    const converted = templateFormInputToValue(field, input);
    onChange(field.tag, converted);

    if (isMinutes) {
      if (field.tag === "HO_TEN_CHU_TRI" || field.tag === "HO_TEN_THU_KY") {
        setOverrideSigners(true);
      } else if (!overrideSigners) {
        if (field.tag === "CHU_TRI") {
          onChange("HO_TEN_CHU_TRI", converted);
        } else if (field.tag === "THU_KY") {
          onChange("HO_TEN_THU_KY", converted);
        }
      }
    }

    if ((schema.documentType === "Công văn" || schema.label === "Công văn") && (field.tag === "KINH_GUI" || field.tag === "NOI_NHAN_TRUC_TIEP")) {
      const cleanKinhGui = input.trim();
      if (cleanKinhGui) {
        const currentNoiNhan = templateFormInputValue(values.NOI_NHAN);
        if (!currentNoiNhan.trim()) {
          onChange("NOI_NHAN", "- Như trên;\n- Lưu: VT.");
        } else if (!/[-–—]?\s*Như trên/iu.test(currentNoiNhan)) {
          onChange("NOI_NHAN", `- Như trên;\n${currentNoiNhan}`);
        }
      }
    }
  };

  return (
    <section className="formDraftingView" aria-label={`Soạn thảo biểu mẫu: ${schema.label}`}>
      <div className="formDraftingHeader">
        <div className="formDraftingNavTop">
          <button type="button" className="formDraftingBackBtn" onClick={onClose} disabled={busy}>
            ← Quay lại
          </button>
          <div className="formDraftingActionsTop">
            <button type="button" className="btnText" onClick={onChangeTemplate} disabled={busy} title="Chọn một mẫu khác">
              Đổi mẫu
            </button>
            <button type="button" className="btnText" onClick={onSaveDraft} disabled={busy} title="Lưu nháp vào máy">
              💾 Lưu nháp
            </button>
          </div>
        </div>

        <div className="formDraftingBreadcrumb" aria-label="Đường dẫn biểu mẫu">
          <span>{breadcrumbOrg}</span><span className="bcSep">&gt;</span><span>{breadcrumbDept}</span><span className="bcSep">&gt;</span><span>{breadcrumbType}</span>
        </div>

        <div className="formDraftingTitleRow">
          <div>
            <span className="formEyebrow">TẠO BIỂU MẪU · {schema.label}</span>
            <h3>{template.name}</h3>
          </div>
          {schema.compatibility && <span className="badgeNeutral">Mẫu tương thích</span>}
        </div>

        <div className="formWorkflow" aria-label="Luồng tạo biểu mẫu">
          {FORM_WORKFLOW_STEPS.map((step, index) => {
            const isActive = index === activeWorkflowIndex;
            const isDone = index < activeWorkflowIndex;
            return (
              <div key={step.id} className={`formWorkflowStep ${isActive ? "active" : ""} ${isDone ? "done" : ""}`} aria-current={isActive ? "step" : undefined}>
                <span className="formWorkflowNumber">{isDone ? "✓" : index + 1}</span>
                <span className="formWorkflowLabel"><span>{step.label}</span><small>{step.shortLabel}</small></span>
              </div>
            );
          })}
        </div>

        <div className="formTemplateBoundary" aria-label="Phân biệt nội dung mẫu và trường cần nhập">
          <div className="formBoundaryFixed">
            <strong>Phần cố định của mẫu</strong>
            <span>Quốc hiệu, tiêu đề, nhãn và bố cục có sẵn được giữ nguyên; không chép lại nhãn, Kính gửi, nơi nhận hay chữ ký.</span>
          </div>
          <div className="formBoundaryEditable">
            <strong>Phần cần nhập</strong>
            <span>Chỉ điền giá trị thay đổi vào {workflowStatus.totalFieldCount} trường bên dưới; không tự tạo thêm heading hoặc khối bố cục.</span>
          </div>
        </div>

        {relatedKnowledgeCount > 0 && (
          <button type="button" className="formRelatedKnowledgeBanner" onClick={onOpenRelatedKnowledge} disabled={!onOpenRelatedKnowledge}>
            <span className="bannerIcon">💡</span>
            <span>Có <strong>{relatedKnowledgeCount} lưu ý nghiệp vụ</strong> phù hợp với phạm vi mẫu.</span>
            <span className="bannerLink">Xem lưu ý →</span>
          </button>
        )}
        {busy && <div className="formStatus formStatusLoading" role="status" aria-live="polite">⏳ Đang xử lý, vui lòng chờ...</div>}
      </div>

      <div className="formDraftingWorkspace splitView">
        <div className="formFieldsContainer">
          <div className="formSectionHeading">
            <div>
              <span className="formStepKicker">BƯỚC 3 · 4</span>
              <h4>Xác định trường và soạn nội dung</h4>
              <p>Nhập phần thay đổi. Không chép lại các thành phần đã có trong mẫu.</p>
            </div>
            <span className={`formCompletionCount ${workflowStatus.isReadyToApply ? "complete" : ""}`}>
              {workflowStatus.completedRequiredCount}/{workflowStatus.requiredCount} bắt buộc
            </span>
          </div>

          {!workflowStatus.isReadyToApply && (
            <div className="formStatus formStatusHint" role="status">
              Còn {workflowStatus.requiredCount - workflowStatus.completedRequiredCount} trường bắt buộc cần nhập trước khi áp dụng.
            </div>
          )}

          <div className="formFieldsList">
            {schema.fields.map((field) => {
              let value = templateFormInputValue(values[field.tag]);
              if (isMinutes && !overrideSigners) {
                if (field.tag === "HO_TEN_CHU_TRI" && !value && values.CHU_TRI) {
                  value = templateFormInputValue(values.CHU_TRI);
                } else if (field.tag === "HO_TEN_THU_KY" && !value && values.THU_KY) {
                  value = templateFormInputValue(values.THU_KY);
                }
              }
              const isMain = isMainContentField(field);
              const showOverrideToggle = isMinutes && field.tag === "HO_TEN_CHU_TRI";

              return (
                <React.Fragment key={field.tag}>
                  {showOverrideToggle && (
                    <div className="templateFormField templateFormFieldFull" style={{ background: "#f8fafc", padding: "8px 12px", borderRadius: "6px", border: "1px solid #e2e8f0", margin: "4px 0" }}>
                      <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", cursor: "pointer", fontWeight: 500 }}>
                        <input
                          type="checkbox"
                          checked={overrideSigners}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setOverrideSigners(checked);
                            if (!checked) {
                              if (values.CHU_TRI) onChange("HO_TEN_CHU_TRI", values.CHU_TRI);
                              if (values.THU_KY) onChange("HO_TEN_THU_KY", values.THU_KY);
                            }
                          }}
                        />
                        <span>Người ký biên bản khác người chủ trì / thư ký cuộc họp</span>
                      </label>
                      {!overrideSigners && (
                        <small style={{ color: "#64748b", display: "block", marginTop: "2px", marginLeft: "24px" }}>
                          ✓ Tự động đồng bộ tên người ký từ "Chủ trì" và "Thư ký"
                        </small>
                      )}
                    </div>
                  )}
                  <div className={`templateFormField ${isMain ? "templateFormFieldFull" : "templateFormFieldHalf"}`}>
                    <div className="fieldLabelRow">
                      <label className="fieldLabel">
                        {field.label}{field.required ? <span className="reqStar"> *</span> : ""}
                        <span className="fieldTagBadge">({field.tag})</span>
                      </label>
                      {PRESET_OPTIONS[field.tag] && (
                        <select
                          className="fieldQuickPreset"
                          value=""
                          title={`Chọn nhanh mẫu cho ${field.label}`}
                          onChange={(e) => {
                            const selected = e.target.value;
                            if (!selected) return;
                            if (field.type === "repeatable" || field.type === "multi-line" || field.tag === "CAN_CU" || field.tag === "NOI_NHAN") {
                              const next = value.trim() ? `${value.trim()}\n${selected}` : selected;
                              handleFieldChange(field, next);
                            } else {
                              handleFieldChange(field, selected);
                            }
                          }}
                        >
                          <option value="">⚡ Chọn nhanh</option>
                          {PRESET_OPTIONS[field.tag].map((opt) => <option key={opt} value={opt}>{opt.length > 32 ? `${opt.slice(0, 32)}...` : opt}</option>)}
                        </select>
                      )}
                    </div>
                    {fieldControl(field, value, (input) => handleFieldChange(field, input), String(values.DIA_DANH || "Hà Nội"))}
                    {field.helpText && <small className="fieldHelp">{field.helpText}</small>}
                  </div>
                </React.Fragment>
              );
            })}
          </div>

          <details className="templateFormAi">
            <summary>Gợi ý điền nhanh từ văn bản nguồn (tùy chọn)</summary>
            <span className="aiHint">Dán email, tờ trình hoặc ghi chú. Hãy rà soát đề xuất trước khi đưa vào form.</span>
            <textarea value={sourceText} rows={3} onChange={(e) => onSourceTextChange(e.target.value)} placeholder="Dán nội dung văn bản nguồn tại đây..." />
            <div className="templateFormAiActions">
              <button type="button" className="btnSecondary btnSmall" onClick={onSuggestAi} disabled={busy || !sourceText.trim()}>Phân tích văn bản</button>
              {suggestions.length > 0 && <button type="button" className="btnPrimary btnSmall" onClick={onAcceptAi} disabled={busy || requiresReview}>Dùng đề xuất ({suggestions.length})</button>}
            </div>
            {suggestions.length > 0 && (
              <div className="templateFormSuggestions" aria-label="Đề xuất cần rà soát">
                <div className="formSuggestionNotice">Đề xuất chưa được chấp nhận. Kiểm tra từng giá trị trước khi dùng.</div>
                {suggestions.map((suggestion) => {
                  const field = schema.fields.find((f) => f.tag === suggestion.tag);
                  return (
                    <div key={suggestion.tag} className="templateFormSuggestion">
                      <label><strong>{field?.label || suggestion.tag}</strong><input value={suggestion.value || ""} onChange={(e) => onAiValueChange(suggestion.tag, e.target.value)} /></label>
                      <button type="button" className="btnTextSmall" onClick={() => onReviewAi(suggestion.tag)}>{suggestion.reviewed ? "✓ Đã rà soát" : "Rà soát"}</button>
                    </div>
                  );
                })}
              </div>
            )}
          </details>
        </div>

        <div className="formPreviewContainer">
          <div className="formPreviewHeading"><span className="formStepKicker">BƯỚC 5 · XEM TRƯỚC</span><span>{workflowStatus.filledCount}/{workflowStatus.totalFieldCount} trường đã có dữ liệu</span></div>
          <A4DocumentPreview template={template} schema={schema} values={values} />
        </div>
      </div>

      {syncMessage && (
        <div className={`formStatus ${syncIsError ? "formStatusError" : "formStatusSuccess"}`} role={syncIsError ? "alert" : "status"} aria-live="polite">
          <span>{syncIsError ? "!" : "✓"} {syncMessage}</span>
          {!syncIsError && onOpenLearnExperience && <button type="button" className="btnTextSmall" onClick={onOpenLearnExperience}>Ghi nhớ một kinh nghiệm</button>}
        </div>
      )}

      <div className="formDraftingBottomActions">
        <div className="primaryActionsRow">
          <button type="button" className="btnPrimary mainFillBtn" onClick={onInsertAndFill} disabled={busy} title="Chèn biểu mẫu vào văn bản và điền phần dữ liệu đã nhập">
            {busy ? "Đang chuẩn bị..." : "Áp dụng biểu mẫu vào Word"}
          </button>
        </div>
        <details className="formMoreActions">
          <summary>Tùy chọn khác</summary>
          <div className="secondaryActionsRow">
            <button type="button" className="btnSecondary" onClick={onApplyToWord} disabled={busy} title="Cập nhật vào các ô đã có">Cập nhật trường trong Word hiện tại</button>
            <button type="button" className="btnSecondary" onClick={onInsertBlank} disabled={busy} title="Chèn file mẫu sạch">Chèn mẫu trống</button>
          </div>
        </details>
      </div>
    </section>
  );
}
