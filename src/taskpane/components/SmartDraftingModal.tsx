import React, { useState, useEffect, useMemo } from "react";
import { searchTemplates, type TemplateRecord, type TemplateOrganization } from "../../templates/library";
import { getTemplateFormSchema, type TemplateFormSchema, type TemplateFormValues } from "../../templates/form-schema";
import { segmentDraftIntoFormValues } from "../../ai/template-form";
import { requestAiPromptDirect, type AiSettings } from "../../ai/direct-client";
import { formatDateForUi, normalizeDateInputValue } from "../../templates/form-validation";

const SparkleIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ display: "inline-block", verticalAlign: "middle" }}>
    <path d="M12 2L14.4 7.6L20 10L14.4 12.4L12 18L9.6 12.4L4 10L9.6 7.6L12 2Z" />
  </svg>
);

const EditDocIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: "inline-block", verticalAlign: "middle" }}>
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const CheckIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ display: "inline-block", verticalAlign: "middle" }}>
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const CloseIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: "inline-block", verticalAlign: "middle" }}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const GearIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: "inline-block", verticalAlign: "middle" }}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);

export const DRAFT_PROMPT_PILLS = [
  { label: "Chuẩn NĐ30", prompt: "Chuẩn hóa cách trình bày và thuật ngữ hành chính; không tự thêm căn cứ pháp luật hoặc dữ kiện:" },
  { label: "Trang trọng hơn", prompt: "Hãy viết lại câu từ thật trang trọng, uy nghiêm, đúng chuẩn văn phong công vụ nhà nước:" },
  { label: "Soát lỗi chính tả", prompt: "Hãy kiểm tra và soát toàn bộ lỗi chính tả, ngữ pháp, dấu câu và thể thức văn bản:" },
  { label: "Rút gọn súc tích", prompt: "Hãy rút gọn, cô đọng nội dung nhưng giữ nguyên đầy đủ ý chính, số liệu và lập luận:" },
  { label: "Làm rõ ý", prompt: "Hãy diễn đạt rõ hơn dựa hoàn toàn trên dữ kiện đã có; không thêm căn cứ, số liệu, ngày tháng hoặc đơn vị:" },
];

export interface SmartDraftingModalProps {
  isOpen: boolean;
  onClose: () => void;
  templates: TemplateRecord[];
  initialTemplate?: TemplateRecord | null;
  aiSettings: AiSettings;
  onOpenAiSettings: () => void;
  onCompleteAndFill: (template: TemplateRecord, values: TemplateFormValues) => Promise<void>;
}

type StepNumber = 1 | 2 | 3;

function formValueText(value: TemplateFormValues[string]): string {
  return Array.isArray(value) ? value.join("\n") : value || "";
}

function hasFormValue(value: TemplateFormValues[string]): boolean {
  return formValueText(value).trim().length > 0;
}

export function SmartDraftingModal({
  isOpen,
  onClose,
  templates,
  initialTemplate,
  aiSettings,
  onOpenAiSettings,
  onCompleteAndFill,
}: SmartDraftingModalProps): React.ReactElement | null {
  const [step, setStep] = useState<StepNumber>(initialTemplate ? 2 : 1);
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateRecord | null>(initialTemplate || null);

  // Filter state for Step 1
  const [orgFilter, setOrgFilter] = useState<"ALL" | TemplateOrganization>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Step 2: Content
  const [rawContent, setRawContent] = useState("");
  const [polishedContent, setPolishedContent] = useState("");
  const [isPolishing, setIsPolishing] = useState(false);
  const [isSegmenting, setIsSegmenting] = useState(false);
  const [segmentationSource, setSegmentationSource] = useState<"ai" | "rules" | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Step 3: Fields
  const [fieldValues, setFieldValues] = useState<TemplateFormValues>({});
  const [isInserting, setIsInserting] = useState(false);
  const [showOptionalFields, setShowOptionalFields] = useState(false);

  useEffect(() => {
    if (initialTemplate) {
      setSelectedTemplate(initialTemplate);
      setStep(2);
      setFieldValues({});
      setPolishedContent("");
      setSegmentationSource(null);
      setAiError(null);
      setShowOptionalFields(false);
    }
  }, [initialTemplate]);

  useEffect(() => {
    if (!isOpen) {
      setStep(1);
      setRawContent("");
      setPolishedContent("");
      setFieldValues({});
      setSegmentationSource(null);
      setAiError(null);
      setShowOptionalFields(false);
    }
  }, [isOpen]);

  const activeSchema: TemplateFormSchema | null = useMemo(() => {
    if (!selectedTemplate) return null;
    return getTemplateFormSchema(selectedTemplate);
  }, [selectedTemplate]);

  const requiredFields = activeSchema?.fields.filter((field) => field.required) ?? [];
  const optionalFields = activeSchema?.fields.filter((field) => !field.required) ?? [];
  const missingRequiredFields = requiredFields.filter((field) => !hasFormValue(fieldValues[field.tag]));
  const hasFieldData = Object.values(fieldValues).some(hasFormValue);
  const hasDraftSource = Boolean(rawContent.trim() || polishedContent.trim() || hasFieldData);
  const draftField = activeSchema?.fields.find((field) => [
    "NOI_DUNG",
    "NOI_DUNG_CHUNG",
    "NOI_DUNG_DIEN_BIEN",
    "NOI_DUNG_CUOC_HOP",
    "DIEU_KHOAN",
    "DE_XUAT_KIEN_NGHI",
    "LY_DO",
  ].includes(field.tag));
  const reviewDraftContent = draftField
    ? formValueText(fieldValues[draftField.tag]) || polishedContent || rawContent
    : polishedContent || rawContent;

  const makeSourceText = () => {
    const facts = activeSchema?.fields
      .filter((field) => hasFormValue(fieldValues[field.tag]))
      .map((field) => `${field.label}: ${formValueText(fieldValues[field.tag])}`) ?? [];
    const draft = polishedContent.trim();
    const request = rawContent.trim();
    return [request, draft && draft !== request ? draft : "", ...facts].filter(Boolean).join("\n\n");
  };

  const makeDraftFacts = () => activeSchema?.fields
    .filter((field) => hasFormValue(fieldValues[field.tag]))
    .map((field) => `- ${field.label}: ${formValueText(fieldValues[field.tag])}`)
    .join("\n") ?? "";

  if (!isOpen) return null;

  // Filter templates
  const filteredTemplates = searchTemplates(templates, {
    query: searchQuery,
    organization: orgFilter === "ALL" ? undefined : orgFilter,
    includeHidden: true,
  });

  // Step 2: Draft with AI while keeping user-provided facts as the only source.
  const handleAiPolish = async (customInstruction?: string) => {
    if (!rawContent.trim() && !hasFieldData) {
      setAiError("Hãy nhập yêu cầu hoặc ít nhất một dữ kiện trước khi tạo dự thảo.");
      return;
    }
    if (!aiSettings.apiKey || !aiSettings.apiKey.trim()) {
      setAiError("Chưa có API Key AI. Bạn vẫn có thể tiếp tục theo quy trình không dùng AI; hoặc mở Cài đặt AI để thêm khóa.");
      return;
    }

    setIsPolishing(true);
    setAiError(null);

    try {
      const orgName = selectedTemplate?.organization === "IEMM"
        ? "Viện Cơ khí Năng lượng và Mỏ - Vinacomin"
        : selectedTemplate?.organization === "DANG"
          ? "Đảng bộ / Chi bộ"
          : "Trung tâm Thử nghiệm - Kiểm định Công nghiệp (TVCI)";

      const instruction = customInstruction || `Soạn nội dung cho trường “${draftField?.label || "nội dung văn bản"}” của mẫu đã chọn. Chỉ trả về nội dung của trường này; số hiệu, ngày, nơi nhận, người ký và các dữ kiện khác được nhập riêng theo biểu mẫu:`;

      const prompt = [
        `Bạn là chuyên gia soạn thảo văn bản hành chính theo Nghị định 30/2020/NĐ-CP cho ${orgName}.`,
        `Biểu mẫu đang áp dụng: "${selectedTemplate?.name || "Văn bản hành chính"}" (Thể loại: ${selectedTemplate?.documentType || "Công văn"}).`,
        instruction,
        "Chỉ sử dụng thông tin người dùng đã cung cấp. Tuyệt đối không tự tạo hoặc suy đoán căn cứ pháp luật, số hiệu, số liệu, ngày tháng, địa danh, tên cơ quan/đơn vị, người nhận hoặc người ký. Nếu thiếu, để trống trường tương ứng và nêu rõ trường cần bổ sung.",
        "",
        "--- YÊU CẦU / NỘI DUNG NGƯỜI DÙNG CUNG CẤP ---",
        rawContent.trim() || "(Không có yêu cầu bổ sung)",
        "",
        "--- DỮ KIỆN THEO BIỂU MẪU DO NGƯỜI DÙNG CUNG CẤP ---",
        makeDraftFacts() || "(Chưa có dữ kiện theo trường)",
        "-------------------------------",
        "Chỉ trả về nội dung văn bản hoàn chỉnh đã soạn thảo, không thêm lời chào, không thêm giải thích rườm rà.",
        "Không dùng Markdown hoặc ký hiệu trang trí như **, *, ###, _, backtick hay code fence. Không lặp lại một dữ kiện; không thêm dữ kiện không có trong nội dung người dùng cung cấp.",
      ].join("\n");

      const result = await requestAiPromptDirect(aiSettings, prompt, fetch, []);
      setPolishedContent(result.trim());
      if (draftField) setFieldValues((previous) => ({ ...previous, [draftField.tag]: result.trim() }));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsPolishing(false);
    }
  };

  // Step 3: Prepare a review draft and schema values. Rule-based extraction remains available without AI.
  const handleProceedToStep3 = async () => {
    if (isSegmenting) return;
    const textToDecompose = makeSourceText();
    if (!textToDecompose.trim()) {
      setAiError("Hãy nhập yêu cầu hoặc dữ kiện trước khi chuyển sang bước rà soát.");
      return;
    }

    if (activeSchema) {
      setIsSegmenting(true);
      setAiError(null);
      try {
        const result = await segmentDraftIntoFormValues(
          activeSchema,
          textToDecompose,
          fieldValues,
          (prompt) => {
            if (!aiSettings.apiKey.trim()) throw new Error("Chưa cấu hình API Key AI.");
            return requestAiPromptDirect(aiSettings, prompt, fetch, []);
          },
        );
        setFieldValues(result.values);
        setSegmentationSource(result.source);
        if (result.source === "rules") {
          const reason = !aiSettings.apiKey.trim()
            ? "Chưa cấu hình API Key AI; hệ thống đã dùng cách phân tích không AI."
            : "Không thể phân tích bằng AI; hệ thống đã dùng cách phân tích không AI.";
          setAiError(`${reason} Hãy tự kiểm tra các trường; trường còn thiếu sẽ không được tự điền. ${result.error || ""}`.trim());
        }
        if (!polishedContent.trim()) setPolishedContent(rawContent.trim());
        setStep(3);
      } catch (err) {
        setAiError(`Không thể chuẩn bị bản rà soát: ${err instanceof Error ? err.message : String(err)}. Dữ liệu bạn nhập vẫn được giữ.`);
      } finally {
        setIsSegmenting(false);
      }
      return;
    }
    if (!polishedContent.trim()) setPolishedContent(rawContent.trim());
    setStep(3);
  };

  // Called only by the explicit confirmation button in the review step.
  const handleFinalInsert = async () => {
    if (!selectedTemplate) return;
    if (missingRequiredFields.length > 0) {
      setAiError(`Hãy hoàn tất các trường bắt buộc: ${missingRequiredFields.map((field) => field.label).join(", ")}. Không tự suy đoán dữ kiện còn thiếu.`);
      return;
    }
    setIsInserting(true);
    try {
      await onCompleteAndFill(selectedTemplate, fieldValues);
    } catch (err) {
      setAiError(`Lỗi khi điền vào Word: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsInserting(false);
    }
  };

  const updateFieldValue = (tag: string, value: string) => {
    setFieldValues((previous) => ({ ...previous, [tag]: value }));
    if (tag === draftField?.tag) setPolishedContent(value);
    setAiError(null);
  };

  const renderField = (field: TemplateFormSchema["fields"][number]) => {
    const value = formValueText(fieldValues[field.tag]);
    const inputId = `smart-draft-${field.tag}`;
    const controlStyle: React.CSSProperties = {
      width: "100%",
      boxSizing: "border-box",
      padding: "7px 8px",
      fontSize: 12,
      lineHeight: 1.4,
      borderRadius: 4,
      border: "1px solid #cbd5e1",
      fontFamily: "inherit",
      backgroundColor: "#ffffff",
    };

    return (
      <div key={field.tag} style={{ display: "flex", flexDirection: "column", gap: 5, minWidth: 0 }}>
        <label htmlFor={inputId} style={{ fontSize: 11.5, fontWeight: 700, color: "#334155" }}>
          {field.label}
          {field.required && <span style={{ color: "#b91c1c" }}> · Bắt buộc</span>}
        </label>
        {field.type === "textarea" || field.type === "multi-line" || field.type === "repeatable" ? (
          <textarea
            id={inputId}
            rows={field.tag === "NOI_DUNG" || field.tag === "NOI_DUNG_CHUNG" ? 4 : 2}
            value={value}
            placeholder={field.placeholder || `Nhập ${field.label}...`}
            disabled={isPolishing || isSegmenting || isInserting}
            aria-required={field.required || undefined}
            onChange={(event) => updateFieldValue(field.tag, event.target.value)}
            style={{ ...controlStyle, resize: "vertical" }}
          />
        ) : field.type === "select" && field.options ? (
          <select
            id={inputId}
            value={value}
            disabled={isPolishing || isSegmenting || isInserting}
            aria-required={field.required || undefined}
            onChange={(event) => updateFieldValue(field.tag, event.target.value)}
            style={{ ...controlStyle, minHeight: 34 }}
          >
            <option value="">-- Chọn một giá trị --</option>
            {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        ) : (
          <input
            id={inputId}
            type="text"
            inputMode={field.type === "date" ? "numeric" : undefined}
            maxLength={field.type === "date" ? 10 : undefined}
            value={field.type === "date" ? formatDateForUi(value) : value}
            placeholder={field.type === "date" ? "dd/mm/yyyy" : (field.placeholder || `Nhập ${field.label}...`)}
            disabled={isPolishing || isSegmenting || isInserting}
            aria-required={field.required || undefined}
            onChange={(event) => updateFieldValue(field.tag, field.type === "date" ? normalizeDateInputValue(event.target.value) : event.target.value)}
            onBlur={(event) => {
              if (field.type === "date") updateFieldValue(field.tag, normalizeDateInputValue(event.target.value));
            }}
            style={{ ...controlStyle, minHeight: 34 }}
          />
        )}
        {field.helpText && <span style={{ fontSize: 10.5, color: "#64748b", lineHeight: 1.4 }}>{field.helpText}</span>}
      </div>
    );
  };

  const isDialog = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("dialog") === "1";

  const modalContent = (
    <div
      className={`smartDraftingModalDialog ${isDialog ? "dialogRootWindow" : ""}`}
      style={
        isDialog
          ? {
              width: "100%",
              height: "100vh",
              display: "flex",
              flexDirection: "column",
              background: "#ffffff",
              overflow: "hidden",
            }
          : {
              backgroundColor: "#ffffff",
              width: "100%",
              maxWidth: 780,
              height: "84vh",
              maxHeight: 700,
              borderRadius: 8,
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.2)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              border: "1px solid #cbd5e1",
            }
      }
      onClick={(e) => e.stopPropagation()}
    >
      {/* Modal Header */}
      <div
        style={{
          padding: "10px clamp(10px, 3vw, 16px)",
          borderBottom: "1px solid #e2e8f0",
          backgroundColor: "#f8fafc",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                backgroundColor: "#0d4f8b",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
              }}
            >
              <EditDocIcon />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#0f3f67", letterSpacing: "0.2px" }}>
                SOẠN THẢO VĂN BẢN THÔNG MINH (AI DRAFTING)
              </div>
              <div style={{ fontSize: 10.5, color: "#64748b" }}>
                3 bước: chọn biểu mẫu, nhập dữ kiện, rà soát trước khi điền
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              type="button"
              onClick={onOpenAiSettings}
              style={{
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: 4,
                padding: "3px 8px",
                fontSize: 11,
                color: "#475569",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <GearIcon />
              <span>Cài đặt AI</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Đóng cửa sổ"
              style={{
                background: "transparent",
                border: "none",
                color: "#64748b",
                cursor: "pointer",
                width: 28,
                height: 28,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 4,
              }}
            >
              <CloseIcon />
            </button>
          </div>
        </div>

        {/* Three-step workflow */}
        <div
          style={{
            padding: "8px 12px",
            backgroundColor: "#f8fafc",
            borderBottom: "1px solid #e2e8f0",
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: 6,
            fontSize: 11,
          }}
        >
          {[
            { num: 1, label: "Chọn mẫu", accessibleLabel: "Bước 1: Chọn mẫu", active: step === 1, done: step > 1, canGo: true, onClick: () => setStep(1) },
            { num: 2, label: "Nhập yêu cầu và dữ kiện", accessibleLabel: "Bước 2: Nhập yêu cầu và dữ kiện", active: step === 2, done: step > 2, canGo: Boolean(selectedTemplate), onClick: () => selectedTemplate && setStep(2) },
            { num: 3, label: "Xem và sửa dự thảo", accessibleLabel: "Bước 3: Xem và sửa dự thảo", active: step === 3, done: false, canGo: false, onClick: () => undefined },
          ].map((st) => (
              <button
                key={st.num}
                type="button"
                aria-label={st.accessibleLabel}
                aria-current={st.active ? "step" : undefined}
                disabled={!st.canGo || st.active || isPolishing || isSegmenting || isInserting}
                onClick={st.onClick}
                style={{
                  minWidth: 0,
                  padding: "5px 6px",
                  border: st.active ? "1px solid #93c5fd" : "1px solid transparent",
                  borderRadius: 5,
                  background: st.active ? "#eff6ff" : "transparent",
                  display: "flex",
                  alignItems: "center",
                  gap: 7,
                  textAlign: "left",
                  cursor: st.canGo && !st.active ? "pointer" : "default",
                  opacity: st.active || st.done ? 1 : 0.7,
                  color: st.active ? "#0d4f8b" : st.done ? "#15803d" : "#475569",
                }}
              >
                <div
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flex: "0 0 20px",
                    fontSize: 10,
                    fontWeight: 700,
                    backgroundColor: st.active ? "#0d4f8b" : st.done ? "#16a34a" : "#e2e8f0",
                    color: st.active || st.done ? "#ffffff" : "#64748b",
                    transition: "all 0.15s ease",
                  }}
                >
                  {st.done ? <CheckIcon /> : st.num}
                </div>
                <span
                  style={{
                    minWidth: 0,
                    fontSize: 10.5,
                    lineHeight: 1.25,
                    fontWeight: st.active ? 700 : 500,
                  }}
                >
                  {st.num}. {st.label}
                </span>
              </button>
          ))}
        </div>

        {/* Error / Alert banner */}
        {aiError && (
          <div
            style={{
              padding: "6px 14px",
              backgroundColor: "#fef2f2",
              borderBottom: "1px solid #fecaca",
              color: "#991b1b",
              fontSize: 11,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span role="alert" aria-live="assertive">⚠️ {aiError}</span>
            <button
              type="button"
              onClick={() => setAiError(null)}
              style={{ background: "none", border: "none", color: "#991b1b", cursor: "pointer" }}
            >
              ✕
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "14px clamp(10px, 3vw, 18px)", backgroundColor: "#ffffff" }}>
          {/* STEP 1: CHỌN BIỂU MẪU */}
          {step === 1 && (
            <div>
              <div style={{ marginBottom: 12, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ display: "flex", gap: 4, backgroundColor: "#e2e8f0", padding: 2, borderRadius: 4 }}>
                  {(["ALL", "TVCI", "IEMM", "DANG"] as const).map((org) => (
                    <button
                      key={org}
                      type="button"
                      onClick={() => setOrgFilter(org)}
                      style={{
                        border: "none",
                        backgroundColor: orgFilter === org ? "#ffffff" : "transparent",
                        color: orgFilter === org ? "#0f3f67" : "#475569",
                        fontWeight: orgFilter === org ? 700 : 500,
                        fontSize: 11,
                        padding: "4px 10px",
                        borderRadius: 3,
                        cursor: "pointer",
                      }}
                    >
                      {org === "ALL" ? "Tất cả" : org === "TVCI" ? "Trung tâm TVCI" : org === "IEMM" ? "Viện IEMM" : "Đảng"}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  placeholder="🔍 Tìm kiếm biểu mẫu..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    flex: 1,
                    minWidth: "min(100%, 220px)",
                    height: 28,
                    fontSize: 11.5,
                    padding: "0 10px",
                    border: "1px solid #cbd5e1",
                    borderRadius: 4,
                  }}
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 250px), 1fr))",
                  gap: 10,
                }}
              >
                {filteredTemplates.map((t) => {
                  const isSelected = selectedTemplate?.id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={isSelected}
                      disabled={isPolishing || isSegmenting || isInserting}
                      onClick={() => {
                        if (selectedTemplate?.id !== t.id) {
                          setSelectedTemplate(t);
                          setFieldValues({});
                          setPolishedContent("");
                          setSegmentationSource(null);
                          setAiError(null);
                        }
                      }}
                      style={{
                        display: "block",
                        width: "100%",
                        textAlign: "left",
                        font: "inherit",
                        padding: "10px 12px",
                        borderRadius: 6,
                        border: `1px solid ${isSelected ? "#0d4f8b" : "#e2e8f0"}`,
                        backgroundColor: isSelected ? "#f0f7ff" : "#ffffff",
                        cursor: "pointer",
                        transition: "all 0.12s",
                        boxShadow: isSelected ? "0 0 0 1px #0d4f8b" : "none",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                        <span
                          style={{
                            fontSize: 9.5,
                            fontWeight: 700,
                            padding: "1px 5px",
                            borderRadius: 3,
                            backgroundColor: t.organization === "IEMM" ? "#eff6ff" : t.organization === "DANG" ? "#fef2f2" : "#f0fdf4",
                            color: t.organization === "IEMM" ? "#1d4ed8" : t.organization === "DANG" ? "#b91c1c" : "#15803d",
                          }}
                        >
                          {t.organization === "IEMM" ? "Viện IEMM" : t.organization === "DANG" ? "Đảng" : "TVCI"}
                        </span>
                        <span style={{ fontSize: 9.5, color: "#64748b" }}>{t.documentType}</span>
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#1e293b", lineHeight: 1.35, marginBottom: 4 }}>
                        {t.name}
                      </div>
                      <div style={{ fontSize: 10.5, color: "#64748b", lineHeight: 1.3 }}>
                        {t.description || "Biểu mẫu hành chính chuẩn hóa theo quy định."}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: NHẬP YÊU CẦU VÀ DỮ KIỆN */}
          {step === 2 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div
                style={{
                  padding: "8px 12px",
                  backgroundColor: "#f0f9ff",
                  borderRadius: 6,
                  border: "1px solid #bae6fd",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <span style={{ fontSize: 11, color: "#0369a1", fontWeight: 600 }}>Biểu mẫu đang chọn: </span>
                  <strong style={{ fontSize: 12, color: "#0c4a6e" }}>{selectedTemplate?.name}</strong>
                  <span style={{ fontSize: 10.5, color: "#0284c7", marginLeft: 8 }}>({selectedTemplate?.documentType})</span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  style={{ background: "#ffffff", border: "1px solid #93c5fd", borderRadius: 4, padding: "4px 8px", fontSize: 10.5, color: "#0369a1", cursor: "pointer" }}
                >
                  Đổi biểu mẫu
                </button>
              </div>

              <section aria-labelledby="smart-draft-request-label" style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                <label id="smart-draft-request-label" htmlFor="smart-draft-request" style={{ fontSize: 12, fontWeight: 700, color: "#1e293b" }}>
                  Yêu cầu và nội dung cần soạn
                </label>
                <textarea
                  id="smart-draft-request"
                  rows={5}
                  value={rawContent}
                  disabled={isPolishing || isSegmenting}
                  onChange={(event) => {
                    setRawContent(event.target.value);
                    setAiError(null);
                  }}
                  placeholder="Mô tả mục đích, nội dung công việc và dữ kiện đã biết. Không cần tự điền thể thức của mẫu."
                  style={{ width: "100%", boxSizing: "border-box", padding: 10, fontSize: 12, lineHeight: 1.45, borderRadius: 6, border: "1px solid #cbd5e1", fontFamily: "inherit", resize: "vertical" }}
                />
                <div style={{ fontSize: 10.5, color: "#64748b", lineHeight: 1.45 }}>
                  Chỉ cung cấp thông tin đã xác minh. Không tự thêm căn cứ pháp luật, số liệu, ngày tháng hoặc tên cơ quan/đơn vị còn thiếu.
                </div>
                {!aiSettings.apiKey.trim() && (
                  <div role="status" style={{ padding: "7px 9px", borderRadius: 4, background: "#f8fafc", color: "#475569", fontSize: 11 }}>
                    Chưa có khóa AI. Bạn vẫn có thể nhập dữ kiện và tiếp tục theo quy trình không AI.
                  </div>
                )}
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                  {DRAFT_PROMPT_PILLS.map((pill) => (
                    <button
                      key={pill.label}
                      type="button"
                      disabled={isPolishing || !hasDraftSource}
                      onClick={() => void handleAiPolish(pill.prompt)}
                      style={{ background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: 12, padding: "4px 9px", fontSize: 10.5, color: "#334155", cursor: isPolishing || !hasDraftSource ? "not-allowed" : "pointer" }}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => void handleAiPolish()}
                  disabled={isPolishing || !hasDraftSource}
                  aria-busy={isPolishing}
                  style={{ minHeight: 36, padding: "7px 12px", backgroundColor: isPolishing ? "#94a3b8" : "#0d4f8b", color: "#ffffff", fontWeight: 700, fontSize: 12, border: "none", borderRadius: 6, cursor: isPolishing || !hasDraftSource ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                >
                  {isPolishing ? <span role="status">Đang tạo dự thảo bằng AI…</span> : <><SparkleIcon /><span>Tạo dự thảo bằng AI</span></>}
                </button>
                {polishedContent.trim() && <div role="status" style={{ fontSize: 11, color: "#166534" }}>Đã có bản nháp. Bạn sẽ xem và hiệu chỉnh ở bước 3.</div>}
              </section>

              {activeSchema && (
                <section aria-labelledby="smart-draft-required-heading" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div>
                    <h3 id="smart-draft-required-heading" style={{ margin: 0, fontSize: 12, color: "#1e293b" }}>Dữ kiện bắt buộc theo biểu mẫu</h3>
                    <div style={{ marginTop: 3, fontSize: 10.5, color: "#64748b" }}>Trường có dấu “Bắt buộc” cần được xác nhận trước khi điền vào Word.</div>
                  </div>
                  {requiredFields.length ? (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 230px), 1fr))", gap: 10 }}>
                      {requiredFields.map(renderField)}
                    </div>
                  ) : <div style={{ fontSize: 11, color: "#64748b" }}>Biểu mẫu không khai báo trường bắt buộc.</div>}
                  {optionalFields.length > 0 && (
                    <details open={showOptionalFields} onToggle={(event) => setShowOptionalFields(event.currentTarget.open)} style={{ border: "1px solid #e2e8f0", borderRadius: 6, padding: "8px 10px" }}>
                      <summary aria-expanded={showOptionalFields} style={{ cursor: "pointer", fontSize: 11.5, fontWeight: 700, color: "#334155" }}>Thông tin bổ sung (tùy chọn) · {optionalFields.length} trường</summary>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 230px), 1fr))", gap: 10, marginTop: 10 }}>
                        {optionalFields.map(renderField)}
                      </div>
                    </details>
                  )}
                </section>
              )}
            </div>
          )}

          {/* STEP 3: XEM VÀ SỬA DỰ THẢO */}
          {step === 3 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ padding: "9px 11px", backgroundColor: "#f0fdf4", borderRadius: 6, border: "1px solid #bbf7d0", color: "#166534", fontSize: 11.5, lineHeight: 1.45 }}>
                {!activeSchema
                  ? "Biểu mẫu này chưa có schema trường để phân mảnh."
                  : segmentationSource === "ai"
                    ? "AI đã gợi ý các giá trị trường."
                    : "Đang dùng dữ kiện đã nhập và kết quả phân tích dự phòng."}
                {" "}Kiểm tra bản nháp và từng trường. Chỉ dữ kiện bạn xác nhận mới được gửi vào Word.
              </div>
              {missingRequiredFields.length > 0 && (
                <div role="alert" style={{ padding: "9px 11px", backgroundColor: "#fff7ed", border: "1px solid #fed7aa", borderRadius: 6, color: "#9a3412", fontSize: 11.5, lineHeight: 1.45 }}>
                  Còn thiếu trường bắt buộc: {missingRequiredFields.map((field) => field.label).join(", ")}. Hãy bổ sung dữ kiện đã xác minh; không tự suy đoán.
                </div>
              )}
              <section aria-labelledby="smart-draft-review-label" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label id="smart-draft-review-label" htmlFor="smart-draft-review" style={{ fontSize: 12, fontWeight: 700, color: "#1e293b" }}>Dự thảo để rà soát và hiệu chỉnh</label>
                <textarea
                  id="smart-draft-review"
                  rows={7}
                  value={reviewDraftContent}
                  disabled={isPolishing || isSegmenting || isInserting}
                  onChange={(event) => {
                    setPolishedContent(event.target.value);
                    if (draftField) updateFieldValue(draftField.tag, event.target.value);
                    else setAiError(null);
                  }}
                  placeholder="Chưa có nội dung nháp. Nhập nội dung ở bước trước hoặc điền các trường bên dưới."
                  style={{ width: "100%", boxSizing: "border-box", padding: 10, fontSize: 12, lineHeight: 1.5, borderRadius: 6, border: "1px solid #cbd5e1", fontFamily: "inherit", resize: "vertical" }}
                />
                <div style={{ fontSize: 10.5, color: "#64748b", lineHeight: 1.45 }}>
                  Chỉnh sửa dự thảo sẽ cập nhật trường {draftField?.label || "nội dung chính"}; hãy rà soát và sửa riêng các trường khác bên dưới.
                </div>
              </section>
              {activeSchema && (
                <section aria-labelledby="smart-draft-review-fields" style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 6 }}>
                    <h3 id="smart-draft-review-fields" style={{ margin: 0, fontSize: 12, color: "#1e293b" }}>Giá trị trường sẽ điền vào biểu mẫu</h3>
                    <span style={{ fontSize: 10.5, color: "#475569" }}>
                      Tác vụ sẽ tạo văn bản theo mẫu DOCX chuẩn và điền các trường Content Control tương ứng.
                    </span>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 230px), 1fr))", gap: 10 }}>
                    {activeSchema.fields.map(renderField)}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
        {/* Modal Footer Controls */}
        <div
          style={{
            padding: "10px 16px",
            borderTop: "1px solid #e2e8f0",
            backgroundColor: "#ffffff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <div>
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((prev) => (prev - 1) as StepNumber)}
                disabled={isPolishing || isSegmenting || isInserting}
                style={{
                  height: 30,
                  padding: "0 12px",
                  fontSize: 11,
                  backgroundColor: "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: 4,
                  cursor: "pointer",
                  color: "#475569",
                }}
              >
                ← Quay lại
              </button>
            )}
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                height: 30,
                padding: "0 14px",
                fontSize: 11,
                backgroundColor: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: 4,
                cursor: "pointer",
                color: "#475569",
              }}
            >
              Đóng
            </button>

            {step === 1 && (
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={!selectedTemplate}
                style={{
                  height: 30,
                  padding: "0 16px",
                  fontSize: 11.5,
                  fontWeight: 700,
                  backgroundColor: selectedTemplate ? "#0d4f8b" : "#94a3b8",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 4,
                  cursor: selectedTemplate ? "pointer" : "not-allowed",
                }}
              >
                Tiếp tục: Nhập yêu cầu ➔
              </button>
            )}

            {step === 2 && (
              <button
                type="button"
                onClick={() => void handleProceedToStep3()}
                disabled={isSegmenting || isPolishing || !hasDraftSource}
                style={{
                  height: 30,
                  padding: "0 16px",
                  fontSize: 11.5,
                  fontWeight: 700,
                  backgroundColor: isSegmenting || isPolishing || !hasDraftSource ? "#94a3b8" : "#0d4f8b",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 4,
                  cursor: isSegmenting || isPolishing || !hasDraftSource ? "not-allowed" : "pointer",
                }}
              >
                {isSegmenting ? <span role="status">Đang chuẩn bị bước rà soát…</span> : "Tiếp tục: Xem và sửa dự thảo ➔"}
              </button>
            )}

            {step === 3 && (
              <button
                type="button"
                onClick={handleFinalInsert}
                disabled={isInserting || missingRequiredFields.length > 0}
                style={{
                  height: 32,
                  padding: "0 18px",
                  fontSize: 12,
                  fontWeight: 700,
                  backgroundColor: isInserting ? "#15803d" : "#16a34a",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 4,
                  cursor: isInserting || missingRequiredFields.length > 0 ? "not-allowed" : "pointer",
                  opacity: missingRequiredFields.length > 0 ? 0.65 : 1,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  boxShadow: "0 2px 4px rgba(22, 163, 74, 0.25)",
                }}
              >
                {isInserting ? (
                  <span role="status">Đang điền vào Word...</span>
                ) : (
                  <>
                    <CheckIcon />
                    <span>Xác nhận và điền vào Word</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
    </div>
  );

  if (isDialog) {
    return modalContent;
  }

  return (
    <div
      className="smartDraftingModalBackdrop"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.55)",
        backdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: 16,
      }}
      onClick={onClose}
    >
      {modalContent}
    </div>
  );
}
