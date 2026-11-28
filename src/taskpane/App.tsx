import React, { useEffect, useMemo, useState } from "react";
import "./styles.css";
import { readSelection, readDocumentText, replaceSelection, replaceSelectionIfMatches, insertBelowSelection, insertBelowSelectionIfMatches, replaceFirstInSelection } from "../word/selection.service";
import { inspectSelectionParagraphs, applyIssueFix, applyTextIssueFix, selectParagraphByTargetId, applyInversePatches } from "../word/formatting.service";
import { TransactionManager } from "../word/transaction.service";
import { validateParagraph } from "../rules/validator";
import { classifyDocumentComponents, type ClassifiedComponent } from "../rules/component-classifier";
import { getComponentRule, getRecipientsItemRule } from "../rules/component-rules";
import { validateComponentParagraph } from "../rules/component-validator";
import type { PageRules, ValidationIssue } from "../rules/models";
import { ACTIVE_RULE_PROFILES, getRuleProfile, resolveRuleProfileForOrganization, type RuleProfileId } from "../rules/profiles";
import { validatePageSetup } from "../rules/page-validator";
import { applyPageIssueFix, applyPageRules, supportsDesktopPageSetup } from "../word/page-formatting.service";
import { TEMPLATE_CATALOG } from "../templates/catalog";
import { distinctTemplateValues, isOfficialTemplateVerified, isTemplateSelectable, searchTemplates, selectSelectableTemplatesById, type TemplateOrganization, type TemplateRecord } from "../templates/library";
import { deleteUserTemplate, getUserTemplateData, listUserTemplates, saveUserTemplate } from "../templates/storage";
import { makeUserTemplateRecord, updateUserTemplateRecord, type UserTemplateUpdateInput } from "../templates/user-template";
import { insertTemplate } from "../word/template.service";
import { addContentControlAtSelection, addContentControlAroundFirstMatch, listTaggedContentControls, readTaggedContentControls, setContentControlText, setMultipleContentControlTexts } from "../word/content-control.service";
import { exportCurrentDocumentAsDocx } from "../word/document-export.service";
import { CONTENT_CONTROL_FIELDS } from "../content-controls/field-map";
import { requestAiPromptDirect, type AiProviderName } from "../ai/direct-client";
import { clearAiSettings, defaultModelFor, loadAiSettings, saveAiSettings, type StoredAiSettings } from "../ai/settings";
import { subscribeToAiSettings } from "../ai/settings-bridge";
import { subscribeToDocumentSettings } from "../models/document-settings-bridge";
import { chooseConfiguredModel, discoverAvailableModels, KNOWN_MODELS } from "../ai/model-discovery";
import { TVCI_TEMPLATE_TABS } from "../templates/tvci-tabs";
import { PARTY_DOCUMENT_TYPES } from "../templates/party";
import { buildTemplateFieldPrompt, parseTemplateFieldSuggestions, type TemplateFieldSuggestion } from "../ai/template-field-analysis";
import { applyTemplatePreferences, moveTemplate, setTemplateDefault, setTemplateHidden, type TemplatePreferences } from "../templates/management";
import { loadTemplatePreferences, saveTemplatePreferences } from "../templates/preferences";
import { ADDIN_BRANDING } from "../branding";
import { QUICK_GUIDANCE, searchQuickGuidance } from "../reference/quick-guidance";
import { validateAddresseeBlock } from "../rules/addressee-validator";
import { validateRecipientsBlock } from "../rules/recipients-validator";
import { validateLegalBasisBlock } from "../rules/legal-basis-validator";
import type { HorizontalRuleKind } from "../rules/horizontal-rules";
import { getPageNumberPreset, RECIPIENT_PRESETS, type OutlineKind, type PageNumberPosition } from "../drafting/presets";
import { configureHeaderFooter, configurePageNumbers, insertAddressee, insertAppendix, insertAppendixTable, insertHorizontalRule, insertOutline, insertRecipients, insertStandardList, insertStandardTable, numberSelectedTable } from "../word/drafting.service";
import { WRITING_STYLES, buildWritingPrompt, type ChatMessage, type WritingStyleId } from "../ai/writing-workspace";
import { buildTemplateFillPrompt, filterTemplateFillFieldsToControls, MIN_AUTO_FILL_CONFIDENCE, parseTemplateFillResult, selectSafeTemplateFills, type TemplateFillField } from "../ai/template-fill";
import { buildProofreadingPrompt, parseProofreadingResult, type ProofreadingIssue, type ProofreadingResult } from "../ai/proofreading";
import { QUICK_DRAFT_ACTIONS, buildDocumentContextBlock, buildQuickDraftPrompt, type AiDocumentContext, type QuickDraftActionId } from "../ai/document-context";
import { readWordAiDocumentContext } from "../word/ai-context.service";
import { createChatConversation, deleteChatConversation, loadChatConversations, renameChatConversation, saveChatConversations, updateChatConversation, upsertChatConversation, clearChatConversations, type ChatConversation } from "../ai/chat-history";
import { applyProofreadingIssueToText, applySafeProofreadingIssues, isSafeProofreadingIssue } from "../ai/proofreading-actions";
import { buildTemplateNarrativePrompt } from "../ai/template-drafting";
import { runTemplateInsertion } from "./template-insertion";
import { getTemplateFormSchema, type TemplateFormSchema, type TemplateFormValue, type TemplateFormValues } from "../templates/form-schema";
import { normalizeTemplateFormValues, validateTemplateForm } from "../templates/form-validation";
import { loadTemplateFormDraft, saveTemplateFormDraft } from "../templates/form-drafts";
import { addRecentTemplate, getFavoriteTemplateIds, getRecentTemplateIds, toggleFavoriteTemplate } from "../templates/recent-favorites";
import { applyTemplateFormToWord } from "../word/form-content-control.service";
import { buildTemplateFormPrompt, filterTemplateFormSuggestions, parseTemplateFormSuggestions, type TemplateFormAiSuggestion } from "../ai/template-form";
import { describeTemplateFormSync, mergeAcceptedTemplateFormSuggestions } from "./template-form.service";
import { TemplateWizardModal } from "./components/TemplateWizardModal";
import { evaluateDocumentRules } from "../rules/document-evaluator";
import type { DocumentEvaluationSummary } from "../rules/models";
import {
  getSuggestedQuickPrompts,
  buildAugmentedAiPrompt,
  buildContextualSelectionPrompt,
  type ContextualSelectionActionId,
} from "../ai/contextual-pipeline";
import { buildTemplateApplyPlan, type TemplateApplyAction, type TemplateApplyPlan } from "../ai/apply-plan";
import { getAllKnowledgeRecords, saveCustomKnowledgeRecord, deleteCustomKnowledgeRecord } from "../knowledge/storage";
import type { KnowledgeRecord } from "../knowledge/models";
import { processAttachmentFile, type AiAttachment } from "../ai/attachment.service";
import { AiSettingsModal } from "./components/AiSettingsModal";
import { suggestMatchingTemplates, mapDraftToFormValues, decomposeDraftIntoFormFields } from "../ai/template-matcher";
import { detectDocumentContext, type AutoDetectResult } from "../rules/auto-detect.service";
import { profileStorage } from "../profiles/profile-storage";
import { AiTaskpaneView } from "./components/AiTaskpaneView";
import { DocumentSettingsModal } from "./components/DocumentSettingsModal";
import { InspectionModal } from "./components/InspectionModal";
import { TemplateLibraryModal } from "./components/TemplateLibraryModal";
import { KnowledgeModal } from "./components/KnowledgeModal";
import { TemplateFormModal } from "./components/TemplateFormModal";
import { SmartDraftingModal } from "./components/SmartDraftingModal";
import { LearnExperienceModal } from "./components/LearnExperienceModal";
import { TaskpaneNav, type TaskpaneTabId } from "./components/TaskpaneNav";
import { TemplatesPanel, SettingsPanel } from "./components/TaskpanePanels";
import { CheckPanel, type CheckSubTab } from "./components/CheckPanel";
import { openOfficeDialog } from "../commands/dialog";
import { SmartDraftDialogBridge } from "../commands/smart-draft-bridge";
import {
  loadSavedSettings,
  saveDefaultSettings,
  saveAndApplySettings,
  applySettingsToWord,
  type DocumentSettings,
} from "../models/document-settings";
import {
  documentSettingsToFormValues,
  formValuesToDocumentSettings,
} from "../models/document-settings-bridge";
import { consumeFallbackView, closeDialogContainer } from "../commands/dialog";
import { inspectCurrentDocument } from "../rules/document-inspection";

type ActiveModalType = "none" | "document_settings" | "inspect" | "template_library" | "template_wizard" | "knowledge" | "ai_settings" | "smart_draft" | "learn_experience";

const PAGE_ISSUE_FIELDS: Record<string, keyof PageRules> = {
  "page.paperSize": "paperSize",
  "page.orientation": "orientation",
  "page.topMm": "topMm",
  "page.bottomMm": "bottomMm",
  "page.leftMm": "leftMm",
  "page.rightMm": "rightMm",
};

const SAFE_BODY_ISSUE_FIELDS = new Set([
  "fontName", "fontSize", "alignment", "spaceBefore", "spaceAfter",
  "firstLineIndentMm", "lineSpacingPt", "lineSpacingMultiple",
]);
const SAFE_COMPONENT_ISSUE_FIELDS = new Set([
  "fontName", "fontSize", "alignment", "bold", "italic", "underline",
]);

interface SafeIssueApplyResult {
  successful: number;
  failed: number;
  skipped: number;
  pageRulesUnavailable: boolean;
  firstError?: string;
}

function formatSafeFixStatus(
  label: string,
  result: SafeIssueApplyResult,
  rescanError?: string,
  explainUndoLimit = false,
): string {
  const details = [`Thành công ${result.successful} thao tác; lỗi ${result.failed} thao tác; bỏ qua ${result.skipped} thao tác.`];
  if (result.pageRulesUnavailable) details.push("Không áp dụng quy tắc trang vì Word không hỗ trợ PageSetup API.");
  if (result.firstError) details.push(`Lỗi đầu tiên: ${result.firstError}`);
  if (rescanError) details.push(`Quét lại chưa thực hiện được: ${rescanError}`);
  if (explainUndoLimit) details.push("Thao tác này không lưu patch nên không thể hoàn tác bằng nút Hoàn tác.");
  return `${label}: ${details.join(" ")}`;
}

function isSupportedAutoFixIssue(issue: ValidationIssue, pageRules?: PageRules): boolean {
  if (!issue.autoFixable || issue.ruleId.startsWith("text.")) return false;
  if (issue.targetId === "page") {
    const field = PAGE_ISSUE_FIELDS[issue.ruleId];
    return Boolean(field && pageRules?.[field] !== undefined);
  }
  if (!/^(?:doc:)?p:\d+$/.test(issue.targetId)) return false;
  if (issue.ruleId.startsWith("body.")) {
    return SAFE_BODY_ISSUE_FIELDS.has(issue.ruleId.slice("body.".length));
  }
  if (issue.ruleId.startsWith("component.")) {
    return SAFE_COMPONENT_ISSUE_FIELDS.has(issue.ruleId.slice(issue.ruleId.lastIndexOf(".") + 1));
  }
  return false;
}

const TEMPLATE_ORGANIZATIONS: Array<{ value: TemplateOrganization; label: string }> = [
  { value: "TVCI", label: "Trung tâm Thử nghiệm - Kiểm định Công nghiệp" },
  { value: "IEMM", label: "Viện Cơ khí Năng lượng và Mỏ - Vinacomin" },
  { value: "DANG", label: "Đảng" },
];

const TEMPLATE_FORM_SESSION_TAGS = new Set([
  "CO_QUAN_CHU_QUAN",
  "CO_QUAN_BAN_HANH",
  "DON_VI_BAN_HANH",
  "DIA_DANH",
  "NGAY_BAN_HANH",
  "CHUC_VU_NGUOI_KY",
  "CHUC_DANH_NGUOI_KY_PHONG",
  "NGUOI_KY",
  "HO_TEN_CHU_TRI",
  "HO_TEN_THU_KY",
]);

function sendDebug(msg: string) {
  try {
    fetch("/api/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source: "App.tsx", msg }),
    }).catch(() => {});
  } catch {}
}

function messageOf(error: unknown): string {
  console.error("Taskpane operation error:", error);
  sendDebug(`messageOf error: ${error instanceof Error ? error.stack || error.message : String(error)}`);
  if (error && typeof error === "object") {
    const errorObj = error as { message?: string; debugInfo?: { message?: string; errorLocation?: string } };
    if (errorObj.debugInfo?.message) {
      return `Lỗi Word: ${errorObj.debugInfo.message}${errorObj.debugInfo.errorLocation ? ` (${errorObj.debugInfo.errorLocation})` : ""}`;
    }
  }
  const message = error instanceof Error ? error.message : "Có lỗi xảy ra. Hãy thử lại.";
  if (/Office is not defined|Word is not defined/i.test(message)) {
    return "Không kết nối được Word. Hãy mở task pane trong Word desktop rồi thử lại.";
  }
  return message;
}

function proofreadingCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    spelling: "Chính tả",
    grammar: "Ngữ pháp",
    capitalization: "Viết hoa",
    punctuation: "Dấu câu",
    administrative_style: "Văn phong hành chính",
  };
  return labels[category] ?? category;
}

function getInitialDialogModal(): ActiveModalType {
  if (typeof window === "undefined") return "none";
  const params = new URLSearchParams(window.location.search);
  const v = params.get("view");
  if (v === "smart_draft" || v === "smart-draft" || v === "draft") return "smart_draft";
  if (v === "settings" || v === "doc_settings") return "document_settings";
  if (v === "standardize" || v === "inspect") return "inspect";
  if (v === "template" || v === "template-form" || v === "library") return "template_library";
  if (v === "builder") return "template_wizard";
  if (v === "knowledge") return "knowledge";
  if (v === "settings_modal") return "ai_settings";
  if (v === "learn_experience" || v === "learn" || v === "experience") return "learn_experience";
  const fallback = consumeFallbackView();
  if (fallback === "smart_draft") return "smart_draft";
  if (fallback === "settings" || fallback === "settings_modal") return "document_settings";
  if (fallback === "inspect") return "inspect";
  if (fallback === "template" || fallback === "template-form") return "template_library";
  if (fallback === "knowledge") return "knowledge";
  if (fallback === "learn_experience") return "learn_experience";
  return "none";
}

export default function App() {
  const isDialog = typeof window !== "undefined" && (new URLSearchParams(window.location.search).get("dialog") === "1" || window.location.pathname.endsWith("dialog.html"));
  const smartDraftDialogBridgeRef = React.useRef<SmartDraftDialogBridge | null>(null);
  const closeActiveModal = () => {
    if (isDialog) closeDialogContainer();
    else setActiveModal("none");
  };

  const [brandExpanded, setBrandExpanded] = useState(() => {
    try {
      const saved = localStorage.getItem("tvci_brand_expanded");
      return saved === null ? false : saved === "true";
    } catch {
      return false;
    }
  });
  const toggleBrand = () => {
    setBrandExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("tvci_brand_expanded", String(next));
      } catch {}
      return next;
    });
  };

  const [activeModal, setActiveModal] = useState<ActiveModalType>(() => {
    return isDialog ? getInitialDialogModal() : "none";
  });
  const [activeTaskpaneTab, setActiveTaskpaneTab] = useState<TaskpaneTabId>("ai");
  const [checkSubTab, setCheckSubTab] = useState<CheckSubTab>("format");
  const [documentSettings, setDocumentSettings] = useState<DocumentSettings>(() => loadSavedSettings());
  const [templateLibraryFilter, setTemplateLibraryFilter] = useState<"all" | "recent" | "favorite">("all");
  const [status, setStatus] = useState("");
  const [selection, setSelection] = useState("");
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [evaluationSummary, setEvaluationSummary] = useState<DocumentEvaluationSummary | null>(null);
  const [recognizedComponents, setRecognizedComponents] = useState<Array<ClassifiedComponent & { text: string }>>([]);
  const [ruleProfileId, setRuleProfileId] = useState<RuleProfileId>("NĐ30_TVCI");
  const [validationScope, setValidationScope] = useState<"selection" | "document">("document");
  const [customerName, setCustomerName] = useState("");
  const [legalBasisInputText, setLegalBasisInputText] = useState("");
  const [signerRoleInput, setSignerRoleInput] = useState("TUQ. VIỆN TRƯỞNG\nGIÁM ĐỐC TRUNG TÂM TN-KĐCN");
  const [signerNameInput, setSignerNameInput] = useState("Phạm Hồng Thái");
  const [userTemplates, setUserTemplates] = useState<TemplateRecord[]>([]);
  const [templateOrg, setTemplateOrg] = useState<TemplateOrganization>("TVCI");
  const [templateQuery, setTemplateQuery] = useState("");
  const [templateType, setTemplateType] = useState("");
  const [showHiddenTemplates, setShowHiddenTemplates] = useState(false);
  const [referenceQuery, setReferenceQuery] = useState("");
  const [templatePreferences, setTemplatePreferences] = useState<TemplatePreferences>(() => loadTemplatePreferences());
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => getFavoriteTemplateIds());
  const [recentIds, setRecentIds] = useState<string[]>(() => getRecentTemplateIds());
  const [hasDocumentContent, setHasDocumentContent] = useState(false);
  const [autoDetectResult, setAutoDetectResult] = useState<AutoDetectResult | null>(null);
  const [docStats, setDocStats] = useState<{ paragraphs: number; words: number; snippet: string }>({
    paragraphs: 0,
    words: 0,
    snippet: "",
  });
  const [builderOrg, setBuilderOrg] = useState<TemplateOrganization>("TVCI");
  const [wizardOpen, setWizardOpen] = useState(false);
  const [builderName, setBuilderName] = useState("Biểu mẫu mới");
  const [builderType, setBuilderType] = useState("Biểu mẫu");
  const [builderKeywords, setBuilderKeywords] = useState("");
  const [builderField, setBuilderField] = useState<string>("TEN_KHACH_HANG");
  const [templateFieldSuggestions, setTemplateFieldSuggestions] = useState<TemplateFieldSuggestion[]>([]);
  const [aiInstruction, setAiInstruction] = useState("");
  const [aiPreview, setAiPreview] = useState("");
  const [aiDraftAccepted, setAiDraftAccepted] = useState(false);
  const [aiTargetSelection, setAiTargetSelection] = useState("");
  const [aiWorkspaceOpen, setAiWorkspaceOpen] = useState(false);
  const [aiWorkspaceTab, setAiWorkspaceTab] = useState<"chat" | "template" | "proofread">("chat");
  const [chatInput, setChatInput] = useState("");
  const [chatAttachments, setChatAttachments] = useState<AiAttachment[]>([]);
  const [attachmentLoading, setAttachmentLoading] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const chatEndRef = React.useRef<HTMLDivElement | null>(null);
  const [fileFilterAccept, setFileFilterAccept] = useState<string>(".pdf,.docx,.doc,image/*");
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatConversations, setChatConversations] = useState<ChatConversation[]>(() => loadChatConversations());
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [documentContext, setDocumentContext] = useState<AiDocumentContext | null>(null);
  const [writingStyle, setWritingStyle] = useState<WritingStyleId>("administrative");
  const [activeTemplateName, setActiveTemplateName] = useState("");
  const [templateFillInput, setTemplateFillInput] = useState("");
  const [templateFillFields, setTemplateFillFields] = useState<TemplateFillField[]>([]);
  const [templateNarrativePreview, setTemplateNarrativePreview] = useState("");
  const [templateNarrativeAccepted, setTemplateNarrativeAccepted] = useState(false);
  const [activeFormTemplate, setActiveFormTemplate] = useState<TemplateRecord | null>(null);
  const [templateFormValues, setTemplateFormValues] = useState<TemplateFormValues>({});
  const [templateFormSessionValues, setTemplateFormSessionValues] = useState<TemplateFormValues>({});
  const [templateFormSource, setTemplateFormSource] = useState("");
  const [templateFormSuggestions, setTemplateFormSuggestions] = useState<TemplateFormAiSuggestion[]>([]);
  const [templateFormSyncMessage, setTemplateFormSyncMessage] = useState("");
  const [pendingApplyFields, setPendingApplyFields] = useState<TemplateFormValues | null>(null);
  const [pendingApplyAction, setPendingApplyAction] = useState<TemplateApplyAction>("FILL_MISSING");
  const [proofreadingInput, setProofreadingInput] = useState("");
  const [proofreadingResult, setProofreadingResult] = useState<ProofreadingResult | null>(null);
  const initialAiSettings = useMemo(() => loadAiSettings(), []);
  const [aiProvider, setAiProvider] = useState<AiProviderName>(initialAiSettings.provider);
  const [aiModel, setAiModel] = useState(initialAiSettings.model);
  const [aiApiKey, setAiApiKey] = useState(initialAiSettings.apiKey);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [recommendedModel, setRecommendedModel] = useState("");
  const [aiSettingsModalOpen, setAiSettingsModalOpen] = useState(false);
  const [matchedTemplateId, setMatchedTemplateId] = useState<string>("");
  const [attachmentMenuOpen, setAttachmentMenuOpen] = useState(false);
  const [lastDraftInput, setLastDraftInput] = useState<string>("");

  useEffect(() => subscribeToAiSettings((settings) => {
    setAiProvider(settings.provider);
    setAiModel(settings.model);
    setAiApiKey(settings.apiKey);
    setRecommendedModel("");
  }), []);

  useEffect(() => subscribeToDocumentSettings((settings) => {
    setDocumentSettings(settings);
    const newFormValues = documentSettingsToFormValues(settings);
    setTemplateFormValues((current) => ({ ...current, ...newFormValues }));
    setTemplateFormSessionValues((current) => ({ ...current, ...newFormValues }));
  }), []);

  useEffect(() => {
    if (!isDialog || typeof Office === "undefined" || !Office.context?.ui?.addHandlerAsync) return;
    const handleParentMessage = (arg: Office.DialogParentMessageReceivedEventArgs) => {
      try {
        const data = JSON.parse(arg.message) as {
          type?: string;
          ok?: boolean;
          error?: string;
          settings?: { provider?: unknown; model?: unknown; apiKey?: unknown };
        };
        const applyMessageSettings = () => {
          const messageSettings = data.settings;
          if (
            messageSettings
            && (messageSettings.provider === "gemini" || messageSettings.provider === "openai")
            && typeof messageSettings.model === "string"
            && typeof messageSettings.apiKey === "string"
          ) {
            setAiProvider(messageSettings.provider);
            setAiModel(messageSettings.model.trim());
            setAiApiKey(messageSettings.apiKey);
            return true;
          }
          const settings = loadAiSettings();
          setAiProvider(settings.provider);
          setAiModel(settings.model);
          setAiApiKey(settings.apiKey);
          return false;
        };
        if (data.type === "ai_settings_current") {
          applyMessageSettings();
          return;
        }
        if (data.type === "ai_settings_saved_result") {
          if (data.ok) {
            applyMessageSettings();
            setStatus("✓ Đã lưu cài đặt AI vào Task Pane.");
          } else {
            setStatus(`Lỗi lưu cài đặt AI: ${data.error || "Không thể lưu cấu hình."}`);
          }
        }
        if (data.type === "ai_settings_cleared_result") {
          if (data.ok) {
            applyMessageSettings();
            setStatus("✓ Đã xóa cài đặt AI và API key khỏi Task Pane.");
          } else {
            setStatus(`Lỗi xóa cài đặt AI: ${data.error || "Không thể xóa cấu hình."}`);
          }
        }
      } catch {
        setStatus("Lỗi nhận phản hồi lưu cài đặt AI.");
      }
    };
    Office.context.ui.addHandlerAsync(Office.EventType.DialogParentMessageReceived, handleParentMessage);
  }, [isDialog]);

  const recommendedTemplates = useMemo(() => {
    const textToMatch = aiPreview || chatInput;
    return suggestMatchingTemplates(textToMatch, TEMPLATE_CATALOG);
  }, [aiPreview, chatInput]);

  useEffect(() => {
    if (activeFormTemplate) {
      setMatchedTemplateId(activeFormTemplate.id);
    } else if (recommendedTemplates.length > 0 && !matchedTemplateId) {
      setMatchedTemplateId(recommendedTemplates[0].id);
    }
  }, [activeFormTemplate]);

  useEffect(() => {
    if (!matchedTemplateId && recommendedTemplates.length > 0) {
      setMatchedTemplateId(recommendedTemplates[0].id);
    }
  }, [recommendedTemplates, matchedTemplateId]);

  const selectedTemplateForMatch = useMemo(() => {
    if (matchedTemplateId) {
      const catalogMatch = TEMPLATE_CATALOG.find((t) => t.id === matchedTemplateId);
      if (catalogMatch && isTemplateSelectable(catalogMatch)) return catalogMatch;
      return activeFormTemplate && isTemplateSelectable(activeFormTemplate) ? activeFormTemplate : null;
    }
    if (activeFormTemplate && isTemplateSelectable(activeFormTemplate)) return activeFormTemplate;
    return recommendedTemplates[0] || null;
  }, [matchedTemplateId, activeFormTemplate, recommendedTemplates]);

  const selectedTemplateSchema = useMemo(() => {
    return selectedTemplateForMatch ? getTemplateFormSchema(selectedTemplateForMatch) : null;
  }, [selectedTemplateForMatch]);

  const currentFormBaseValues = useMemo(() => {
    return { ...templateFormValues, ...templateFormSessionValues };
  }, [templateFormValues, templateFormSessionValues]);

  const segmentedFields = useMemo(() => {
    if (!aiPreview || !selectedTemplateSchema) return null;
    return decomposeDraftIntoFormFields(selectedTemplateSchema, aiPreview, currentFormBaseValues);
  }, [aiPreview, selectedTemplateSchema, currentFormBaseValues]);

  useEffect(() => {
    if (chatHistory.length > 0) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatHistory, aiPreview]);

  useEffect(() => {
    const consumeTaskpaneCommand = (raw: string | null) => {
      if (!raw) return;
      try {
        const cmd = JSON.parse(raw) as {
          tab?: TaskpaneTabId;
          subTab?: string;
          contextualAction?: ContextualSelectionActionId;
          ts?: number;
        };
        if (cmd.tab && ["templates", "info", "ai", "check", "settings"].includes(cmd.tab)) {
          setActiveTaskpaneTab(cmd.tab);
        }
        if (cmd.subTab === "spelling") setCheckSubTab("spelling");
        else if (cmd.subTab === "format" || cmd.subTab === "content") setCheckSubTab("format");
        if (cmd.contextualAction) {
          void (async () => {
            try {
              const sel = (await readSelection()).trim();
              if (!sel) {
                setStatus("Hãy bôi đen đoạn văn bản trong Word trước khi thực hiện hiệu chỉnh.");
                return;
              }
              const prompt = buildContextualSelectionPrompt(cmd.contextualAction!, sel);
              await handleSendChat(prompt, undefined, undefined, sel);
            } catch (err) {
              setStatus(err instanceof Error ? err.message : String(err));
            }
          })();
        }
      } catch {}
    };
    try {
      consumeTaskpaneCommand(localStorage.getItem("tvci_taskpane_command"));
    } catch {}
    const onStorage = (event: StorageEvent) => {
      if (event.key === "tvci_taskpane_command") {
        consumeTaskpaneCommand(event.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const initialPagePreset = getPageNumberPreset(ruleProfileId);
  const [tableRows, setTableRows] = useState(3);
  const [tableColumns, setTableColumns] = useState(3);
  const [tableHeaderRow, setTableHeaderRow] = useState(true);
  const [appendixTitle, setAppendixTitle] = useState("PHỤ LỤC");
  const [appendixRows, setAppendixRows] = useState(4);
  const [appendixColumns, setAppendixColumns] = useState(3);
  const [appendixHeaderRow, setAppendixHeaderRow] = useState(true);
  const [listItems, setListItems] = useState(3);
  const [listLevel, setListLevel] = useState(0);
  const [addresseeText, setAddresseeText] = useState("");
  const [recipientsText, setRecipientsText] = useState("");
  const [recipientPresetId, setRecipientPresetId] = useState(RECIPIENT_PRESETS[0]?.id ?? "above");
  const [pageNumbersEnabled, setPageNumbersEnabled] = useState(initialPagePreset.enabled);
  const [pageNumberPosition, setPageNumberPosition] = useState<PageNumberPosition>(initialPagePreset.position);
  const [headerEnabled, setHeaderEnabled] = useState(false);
  const [footerEnabled, setFooterEnabled] = useState(false);
  const [headerText, setHeaderText] = useState("");
  const [footerText, setFooterText] = useState("");
  const [knowledgeRecords, setKnowledgeRecords] = useState<KnowledgeRecord[]>([]);
  const [busy, setBusy] = useState(false);

  const updateDocumentStatus = async () => {
    try {
      const text = await readDocumentText();
      const trimmed = (text || "").trim();
      if (trimmed.length > 0) {
        const rawParagraphs = trimmed.split(/\r?\n+/).filter(Boolean);
        const paragraphs = rawParagraphs.length;
        const words = trimmed.split(/\s+/).filter(Boolean).length;
        const snippet = trimmed.slice(0, 160).replace(/\s+/g, " ");
        setHasDocumentContent(true);
        setDocStats({ paragraphs, words, snippet });
        const detected = detectDocumentContext(rawParagraphs);
        setAutoDetectResult(detected);
        if (detected.confidence >= 0.75) {
          setRuleProfileId(detected.ruleProfileId);
        }
      } else {
        setHasDocumentContent(false);
        setDocStats({ paragraphs: 0, words: 0, snippet: "" });
        setAutoDetectResult(null);
      }
    } catch {
      // Ignore if outside Word context
    }
  };

  useEffect(() => {
    listUserTemplates().then(setUserTemplates).catch(() => undefined);
    getAllKnowledgeRecords().then(setKnowledgeRecords).catch(() => undefined);
  }, []);
  useEffect(() => {
    const preset = getPageNumberPreset(ruleProfileId);
    setPageNumberPosition(preset.position);
  }, [ruleProfileId]);
  useEffect(() => {
    if (!isDialog) {
      void updateDocumentStatus();
    }
  }, [isDialog]);

  useEffect(() => {
    if (!isDialog) return;
    const readCachedInspection = () => {
      try {
        const cachedRaw = localStorage.getItem("tvci_cached_inspection");
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          setRuleProfileId(cached.profileId || "NĐ30_TVCI");
          setEvaluationSummary(cached.summary);
          setRecognizedComponents(cached.components || []);
          setIssues(cached.summary?.isBlankDocument ? [] : (cached.summary?.issues || []));
        }
      } catch {}
    };
    readCachedInspection();
    const onStorage = (e: StorageEvent) => {
      if (e.key === "tvci_inspection_updated" || e.key === "tvci_cached_inspection") {
        readCachedInspection();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [isDialog]);

  useEffect(() => {
    if (!isDialog) {
      // In Task Pane mode: strictly keep activeModal as "none".
      // Dialogs are opened exclusively via openOfficeDialog floating window!
      return;
    }

    const handleViewParam = (v: string | null, filterParam?: string | null) => {
      if (!v) return;
      if (v === "settings" || v === "doc_settings") {
        setActiveModal("document_settings");
      } else if (v === "standardize" || v === "inspect") {
        setActiveModal("inspect");
        setValidationScope("document");
        void handleCheck("document");
      } else if (v === "template-form" || v === "template") {
        setActiveModal("template_library");
      } else if (v === "library") {
        setActiveModal("template_library");
        if (filterParam === "recent" || filterParam === "favorite") {
          setTemplateLibraryFilter(filterParam);
        }
      } else if (v === "builder") {
        setActiveModal("template_wizard");
      } else if (v === "knowledge") {
        setActiveModal("knowledge");
      } else if (v === "settings_modal") {
        setActiveModal("ai_settings");
      } else if (v === "smart_draft" || v === "smart-draft" || v === "draft") {
        setActiveModal("smart_draft");
      } else if (v === "learn_experience" || v === "learn" || v === "experience") {
        setActiveModal("learn_experience");
      }
    };

    const params = new URLSearchParams(window.location.search);
    const initialView = params.get("view");
    const filter = params.get("filter") as "recent" | "favorite" | null;
    handleViewParam(initialView, filter);
  }, [isDialog]);

  const inspectionIssues = useMemo(() => {
    const pageRules = getRuleProfile(ruleProfileId).page;
    return issues.map((issue) => ({
      ...issue,
      autoFixable: !isDialog && isSupportedAutoFixIssue(issue, pageRules),
    }));
  }, [issues, ruleProfileId, isDialog]);
  const templateFillReadyCount = useMemo(() => templateFillFields.filter((field) => Boolean(field.value?.trim())
    && (field.reviewed === true || field.confidence >= MIN_AUTO_FILL_CONFIDENCE)).length, [templateFillFields]);
  const rawTemplates = useMemo(() => [...TEMPLATE_CATALOG, ...userTemplates], [userTemplates]);
  const allTemplates = useMemo(() => applyTemplatePreferences(rawTemplates, templatePreferences), [rawTemplates, templatePreferences]);
  const filteredTemplates = useMemo(() => searchTemplates(allTemplates, {
    organization: templateOrg,
    documentType: templateType || undefined,
    query: templateQuery,
    includeHidden: showHiddenTemplates,
  }), [allTemplates, templateOrg, templateType, templateQuery, showHiddenTemplates]);
  const templateEmptyMessage = !TEMPLATE_CATALOG.some(isOfficialTemplateVerified) && !templateQuery.trim()
    ? "Hiện chưa có biểu mẫu chính thức nào được xác minh nguồn chuẩn."
    : templateQuery.trim()
      ? "Không tìm thấy biểu mẫu phù hợp với từ khóa hoặc bộ lọc."
      : "Không tìm thấy biểu mẫu phù hợp.";
  const documentTypes = useMemo(() => distinctTemplateValues(allTemplates, "documentType", templateOrg), [allTemplates, templateOrg]);
  const partyDocumentTypes = useMemo(() => [...new Set([...PARTY_DOCUMENT_TYPES, ...documentTypes])], [documentTypes]);
  const filteredGuidance = useMemo(() => searchQuickGuidance(QUICK_GUIDANCE, referenceQuery), [referenceQuery]);
  const activeFormSchema: TemplateFormSchema | null = activeFormTemplate ? getTemplateFormSchema(activeFormTemplate) : null;
  useEffect(() => {
    setPendingApplyFields(null);
  }, [activeFormTemplate?.id]);
  const pendingApplyPlan: TemplateApplyPlan | null = useMemo(() => {
    if (!pendingApplyFields || !activeFormSchema) return null;
    return buildTemplateApplyPlan(activeFormSchema, currentFormBaseValues, pendingApplyFields, pendingApplyAction);
  }, [activeFormSchema, currentFormBaseValues, pendingApplyAction, pendingApplyFields]);
  const contextualQuickPrompts = useMemo(() => getSuggestedQuickPrompts({
    activeTab: "drafting",
    template: activeFormTemplate,
    issueCount: issues.length,
    selection,
  }).slice(0, 3), [activeFormTemplate, issues.length, selection]);

  const favoriteTemplates = useMemo(() => {
    return selectSelectableTemplatesById(allTemplates, favoriteIds);
  }, [favoriteIds, allTemplates]);

  const recentTemplates = useMemo(() => {
    return selectSelectableTemplatesById(allTemplates, recentIds);
  }, [recentIds, allTemplates]);

  const relatedKnowledgeCount = useMemo(() => {
    if (!activeFormTemplate) return 0;
    return knowledgeRecords.filter(
      (r) => r.scope === activeFormTemplate.organization || r.scope === "COMMON"
    ).length;
  }, [activeFormTemplate, knowledgeRecords]);

  const handleSaveKnowledgeRecord = async (record: KnowledgeRecord) => {
    await saveCustomKnowledgeRecord(record);
    const refreshed = await getAllKnowledgeRecords();
    setKnowledgeRecords(refreshed);
  };

  const handleDeleteKnowledgeRecord = async (id: string) => {
    await deleteCustomKnowledgeRecord(id);
    const refreshed = await getAllKnowledgeRecords();
    setKnowledgeRecords(refreshed);
  };

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try { await action(); } catch (error) { setStatus(messageOf(error)); } finally { setBusy(false); }
  }

  async function copyText(text: string): Promise<void> {
    try {
      const clipboard = navigator.clipboard;
      if (!clipboard || typeof clipboard.writeText !== "function") throw new Error("Clipboard unavailable");
      await clipboard.writeText(text);
      setStatus("Đã sao chép nội dung.");
    } catch {
      setStatus("Không thể sao chép tự động. Hãy chọn nội dung và sao chép thủ công.");
    }
  }

  const refreshUserTemplates = async () => setUserTemplates(await listUserTemplates());

  const persistTemplatePreferences = (next: TemplatePreferences) => {
    saveTemplatePreferences(next);
    setTemplatePreferences(next);
  };

  const applyActivePageRules = async () => {
    const page = getRuleProfile(ruleProfileId).page;
    if (page) await applyPageRules(page);
  };

  const applySupportedSafeIssues = async (sourceIssues: ValidationIssue[], applyProfilePageRules = false) => {
    const pageRules = getRuleProfile(ruleProfileId).page;
    const pageIssues = sourceIssues.filter((issue) => issue.targetId === "page" && isSupportedAutoFixIssue(issue, pageRules));
    const formattingIssues = sourceIssues.filter((issue) => issue.targetId !== "page" && isSupportedAutoFixIssue(issue, pageRules));
    const skippedIssueCount = sourceIssues.filter((issue) =>
      issue.autoFixable && !pageIssues.includes(issue) && !formattingIssues.includes(issue),
    ).length;
    const result = {
      successful: 0,
      failed: 0,
      skipped: skippedIssueCount,
      pageRulesUnavailable: false,
      firstError: undefined as string | undefined,
    };

    if (pageRules && (applyProfilePageRules || pageIssues.length > 0)) {
      if (!supportsDesktopPageSetup()) {
        result.skipped += 1;
        result.pageRulesUnavailable = true;
      } else {
        try {
          await applyPageRules(pageRules);
          result.successful += 1;
        } catch (error) {
          result.failed += 1;
          result.firstError ??= messageOf(error);
        }
      }
    }

    for (const issue of formattingIssues) {
      try {
        await applyIssueFix(issue);
        result.successful += 1;
      } catch (error) {
        result.failed += 1;
        result.firstError ??= messageOf(error);
      }
    }
    return result;
  };

  const handleRead = () => run(async () => {
    const text = await readSelection();
    setSelection(text);
    setStatus(`Đã đọc ${text.length} ký tự từ đoạn chọn.`);
  });

  const check = async (requestedScope: "selection" | "document"): Promise<void> => {
    if (isDialog) {
      try {
        Office.context.ui.messageParent(JSON.stringify({ type: "inspect_request" }));
      } catch (e) {
        sendDebug(`messageParent inspect_request error: ${String(e)}`);
      }
      try {
        const cachedRaw = localStorage.getItem("tvci_cached_inspection");
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          setRuleProfileId(cached.profileId || "NĐ30_TVCI");
          setEvaluationSummary(cached.summary);
          setRecognizedComponents(cached.components || []);
          setIssues(cached.summary?.isBlankDocument ? [] : (cached.summary?.issues || []));
          const summary = cached.summary;
          if (summary) {
            setStatus(`Kiểm tra theo ${cached.profileId}: Đạt ${summary.passedRules}/${summary.applicableRules} tiêu chuẩn (${summary.healthScore}%). Nhận diện ${(cached.components || []).length} thành phần thể thức.`);
          }
        }
      } catch (e) {
        sendDebug(`read cached inspection error: ${String(e)}`);
      }
      return;
    }

    if (requestedScope === "document") {
      const inspection = await inspectCurrentDocument(ruleProfileId);
      const { summary, components, pageSnapshot } = inspection;
      setRuleProfileId(inspection.profileId);
      setEvaluationSummary(summary);
      setRecognizedComponents(components);
      setIssues(summary.isBlankDocument ? [] : summary.issues);
      if (summary.isBlankDocument) {
        setStatus("Tài liệu chưa có nội dung để kiểm tra.");
        return;
      }
      const profile = getRuleProfile(inspection.profileId);
      const pageNote = profile.page && !pageSnapshot ? " Word hiện tại không hỗ trợ kiểm tra lề tự động." : "";
      setStatus(`Kiểm tra theo ${profile.name}: Đạt ${summary.passedRules}/${summary.applicableRules} tiêu chuẩn (${summary.healthScore}%). Nhận diện ${components.length} thành phần thể thức.${pageNote}`);
      return;
    }

    const profile = getRuleProfile(ruleProfileId);
    const snapshots = await inspectSelectionParagraphs();
    if (snapshots.length === 0) throw new Error("Hãy chọn ít nhất một đoạn văn bản trước khi kiểm tra.");

    const summary = evaluateDocumentRules({
      profileId: ruleProfileId,
      validationScope: "selection",
      paragraphSnapshots: snapshots,
      pageSnapshot: null,
      horizontalRuleSnapshot: null,
    });

    setEvaluationSummary(summary);

    if (summary.isBlankDocument) {
      setIssues([]);
      setRecognizedComponents([]);
      setStatus("Tài liệu chưa có nội dung để kiểm tra.");
      return;
    }

    const family = ruleProfileId === "DANG_05_HD_VPTW_2026" ? "PARTY" : "ADMINISTRATIVE";
    const components = classifyDocumentComponents(snapshots.map((s) => s.text), family);
    setRecognizedComponents(components.map((component) => ({ ...component, text: snapshots[component.paragraphIndex]?.text ?? "" })));

    setIssues(summary.issues);
    const componentNote = ` Nhận diện ${components.length} thành phần thể thức.`;
    setStatus(
      `Kiểm tra theo ${profile.name}: Đạt ${summary.passedRules}/${summary.applicableRules} tiêu chuẩn (${summary.healthScore}%).${componentNote}`
    );
  };
  const handleCheck = (
    requestedScope: "selection" | "document" = validationScope,
    manageBusy = true,
  ): Promise<void> => manageBusy ? run(() => check(requestedScope)) : check(requestedScope);

  const handleFix = (issue: ValidationIssue) => run(async () => {
    if (isDialog) {
      try {
        Office.context.ui.messageParent(JSON.stringify({ type: "fix_issue", issue }));
      } catch (e) {
        sendDebug(`messageParent fix_issue error: ${String(e)}`);
      }
      setIssues((current) => current.filter((item) => item.id !== issue.id));
      setStatus("Đang gửi lệnh sửa lỗi tới Word...");
      return;
    }
    if (issue.targetId === "page") await applyPageIssueFix(issue);
    else if (issue.ruleId.startsWith("text.")) await applyTextIssueFix(issue);
    else await applyIssueFix(issue);
    setIssues((current) => current.filter((item) => item.id !== issue.id));
    setStatus("Đã sửa lỗi được chọn. Nên kiểm tra lại sau khi hoàn tất.");
  });

  const handleFixAllSafeIssues = () => run(async () => {
    if (isDialog) {
      setStatus("Chưa thể sửa an toàn trong cửa sổ dialog. Hãy chạy thao tác từ khung tác vụ để dùng đúng quy tắc và thống kê.");
      return;
    }
    const result = await applySupportedSafeIssues(issues);
    let rescanError: string | undefined;
    try {
      await handleCheck(validationScope, false);
    } catch (error) {
      rescanError = messageOf(error);
    }
    setStatus(formatSafeFixStatus("Sửa lỗi an toàn", result, rescanError));
  });

  const handle1ClickStandardize = () => run(async () => {
    if (isDialog) {
      setStatus("Chưa thể chuẩn hóa an toàn trong cửa sổ dialog. Hãy chạy thao tác từ khung tác vụ để dùng đúng quy tắc và thống kê.");
      return;
    }
    const result = await applySupportedSafeIssues(issues, true);
    let rescanError: string | undefined;
    try {
      await handleCheck(validationScope, false);
    } catch (error) {
      rescanError = messageOf(error);
    }
    setStatus(formatSafeFixStatus("Chuẩn hóa một thao tác", result, rescanError, true));
  });

  const handleRollbackLastAction = () => run(async () => {
    if (isDialog) {
      let sent = false;
      try {
        Office.context.ui.messageParent(JSON.stringify({ type: "rollback" }));
        sent = true;
      } catch (e) {
        sendDebug(`messageParent rollback error: ${String(e)}`);
      }
      setStatus(sent
        ? "Đã gửi yêu cầu kiểm tra và áp dụng patch hoàn nguyên của giao dịch gần nhất."
        : "Không thể gửi yêu cầu hoàn nguyên tới Word.");
      return;
    }
    const txManager = new TransactionManager();
    const tx = await txManager.getLatestTransaction();
    if (tx && tx.inversePatches && tx.inversePatches.length > 0) {
      await applyInversePatches(tx.inversePatches);
      await txManager.clearHistory();
      setStatus("Đã áp dụng patch hoàn nguyên của giao dịch gần nhất.");
    } else {
      setStatus("Không có patch hoàn nguyên trong lịch sử giao dịch.");
    }
  });

  const handleLocateIssue = (issue: ValidationIssue) => run(async () => {
    if (isDialog) {
      try {
        Office.context.ui.messageParent(JSON.stringify({ type: "locate_issue", targetId: issue.targetId }));
      } catch (e) {
        sendDebug(`messageParent locate_issue error: ${String(e)}`);
      }
      setStatus(`Đã chọn đoạn văn bản liên quan đến lỗi "${issue.message}".`);
      return;
    }
    const success = await selectParagraphByTargetId(issue.targetId);
    if (success) {
      setStatus(`Đã chọn đoạn văn bản liên quan đến lỗi "${issue.message}".`);
    } else {
      setStatus(`Không thể định vị trực tiếp đoạn văn bản cho mục "${issue.message}".`);
    }
  });

  const handleInsertLegalBasisBlock = () => run(async () => {
    const lines = legalBasisInputText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) throw new Error("Hãy nhập ít nhất một dòng căn cứ ban hành.");
    await Word.run(async (context) => {
      const selection = context.document.getSelection();
      for (const raw of lines) {
        let text = raw;
        if (!/^Căn cứ\b/i.test(text)) text = `Căn cứ ${text}`;
        const p = selection.insertParagraph(text, Word.InsertLocation.after);
        p.font.name = "Times New Roman";
        p.font.size = 13;
        p.font.italic = true;
        p.font.bold = false;
        p.alignment = Word.Alignment.left;
        p.firstLineIndent = 0;
        p.spaceBefore = 0;
        p.spaceAfter = 0;
      }
      await context.sync();
    });
    setStatus("Đã chèn khối Căn cứ ban hành chuẩn.");
  });

  const handleInsertSignerBlock = () => run(async () => {
    const role = signerRoleInput.trim() || "TUQ. VIỆN TRƯỞNG\nGIÁM ĐỐC TRUNG TÂM TN-KĐCN";
    const name = signerNameInput.trim() || "Phạm Hồng Thái";
    await Word.run(async (context) => {
      const selection = context.document.getSelection();
      const roleLines = role.split("\n").map((l) => l.trim()).filter(Boolean);
      let lastP: Word.Paragraph = selection.insertParagraph(roleLines[0].toUpperCase(), Word.InsertLocation.after);
      lastP.font.name = "Times New Roman";
      lastP.font.size = 13;
      lastP.font.bold = true;
      lastP.font.italic = false;
      lastP.alignment = Word.Alignment.right;
      lastP.spaceBefore = 6;
      lastP.spaceAfter = roleLines.length === 1 ? 48 : 0;

      for (let i = 1; i < roleLines.length; i++) {
        const nextP = lastP.insertParagraph(roleLines[i].toUpperCase(), Word.InsertLocation.after);
        nextP.font.name = "Times New Roman";
        nextP.font.size = 13;
        nextP.font.bold = true;
        nextP.font.italic = false;
        nextP.alignment = Word.Alignment.right;
        nextP.spaceBefore = 0;
        nextP.spaceAfter = i === roleLines.length - 1 ? 48 : 0;
        lastP = nextP;
      }

      const nameP = lastP.insertParagraph(name, Word.InsertLocation.after);
      nameP.font.name = "Times New Roman";
      nameP.font.size = 13;
      nameP.font.bold = true;
      nameP.font.italic = false;
      nameP.alignment = Word.Alignment.right;
      nameP.spaceBefore = 0;
      nameP.spaceAfter = 6;

      await context.sync();
    });
    setStatus(`Đã chèn khối chữ ký: ${role.replace(/\n/g, " - ")} - ${name}.`);
  });

  const handleAskAiAboutIssue = (issue: ValidationIssue) => {
    setAiWorkspaceOpen(true);
    setAiWorkspaceTab("chat");
    setChatInput(`Hãy giải thích nguyên nhân và hướng dẫn tôi sửa lỗi thể thức này theo quy định: "${issue.message}". Giá trị hiện tại: "${String(issue.actual)}", quy chuẩn yêu cầu: "${String(issue.expected)}".`);
  };

  const loadFormValuesForTemplate = (template: TemplateRecord): TemplateFormValues => {
    if (activeFormTemplate?.id === template.id) return templateFormValues;
    return loadTemplateFormDraft(template.id, template.organization, template.documentType)?.values ?? {};
  };

  const handleToggleFavorite = (templateId: string) => {
    toggleFavoriteTemplate(templateId);
    setFavoriteIds(getFavoriteTemplateIds());
  };

  const handleSaveDraftExplicit = () => {
    if (activeFormTemplate) {
      saveTemplateFormDraft(activeFormTemplate.id, activeFormTemplate.organization, activeFormTemplate.documentType, templateFormValues);
      setStatus(`Đã lưu bản nháp "${activeFormTemplate.name}".`);
    }
  };

  const handleOpenTemplateForm = (template: TemplateRecord, initialValues?: TemplateFormValues) => run(async () => {
    if (!isTemplateSelectable(template)) throw new Error("Biểu mẫu chưa được xác minh nguồn canonical và không thể mở form sử dụng.");
    sendDebug(`handleOpenTemplateForm: ${template.id} (${template.name})`);
    const schema = getTemplateFormSchema(template);
    if (!schema) throw new Error("Mẫu này không thuộc phạm vi form Viện, Trung tâm hoặc Văn bản Đảng.");
    addRecentTemplate(template.id);
    setRecentIds(getRecentTemplateIds());
    const draft = loadTemplateFormDraft(template.id, template.organization, template.documentType);
    const activeProfile = profileStorage.getActiveProfile();
    const profileValues: TemplateFormValues = {};
    if (activeProfile && !draft) {
      profileValues["NGUOI_KY"] = activeProfile.fullName;
      profileValues["CHUC_VU_NGUOI_KY"] = activeProfile.jobTitle;
      profileValues["DIA_DANH"] = activeProfile.defaultLocation;
      // We could map more based on the form, but these are most common.
    }
    const settingsValues = documentSettingsToFormValues(documentSettings);
    const values = { ...settingsValues, ...profileValues, ...templateFormSessionValues, ...(draft?.values ?? {}), ...(initialValues ?? {}) };
    setActiveFormTemplate(template);
    setAiWorkspaceOpen(false);
    setTemplateFormValues(values);
    setTemplateFormSource("");
    setTemplateFormSuggestions([]);
    setTemplateFormSyncMessage("");
    setStatus(draft ? `Đã mở bản nháp form "${template.name}".` : `Đã mở form "${schema.label}" cho ${template.name}. Hãy điền thông tin rồi bấm "Chèn mẫu & Điền vào Word".`);
  });

  const handleInsertTemplateBlank = (template: TemplateRecord) => run(async () => {
    if (!isTemplateSelectable(template)) throw new Error("Biểu mẫu chưa được xác minh nguồn canonical và không thể dùng như mẫu chính thức.");
    sendDebug(`handleInsertTemplateBlank: ${template.id} (${template.name})`);
    setStatus(`Đang chèn mẫu "${template.name}" vào Word...`);
    if (isDialog) {
      try {
        Office.context.ui.messageParent(JSON.stringify({ type: "insert_template", template }));
        return;
      } catch (e) {
        sendDebug(`messageParent failed, fallback to local insert: ${String(e)}`);
      }
    }
    await runTemplateInsertion(() => insertTemplate(template));
    setActiveTemplateName(template.name);
    setStatus(`Đã chèn mẫu "${template.name}" vào văn bản soạn thảo thành công!`);
    sendDebug(`handleInsertTemplateBlank succeeded: ${template.name}`);
  });

  const handleInsertTemplateAndFill = (template: TemplateRecord) => run(async () => {
    if (!isTemplateSelectable(template)) throw new Error("Biểu mẫu chưa được xác minh nguồn canonical và không thể dùng như mẫu chính thức.");
    const schema = getTemplateFormSchema(template);
    if (!schema) throw new Error("Mẫu này không thuộc phạm vi form Viện, Trung tâm hoặc Văn bản Đảng.");
    sendDebug(`handleInsertTemplateAndFill: ${template.id} (${template.name})`);
    setStatus(`Đang chèn mẫu và điền thông tin cho "${template.name}"...`);
    const values = { ...templateFormSessionValues, ...loadFormValuesForTemplate(template), ...templateFormValues };
    const normalized = normalizeTemplateFormValues(schema, values);
    const errors = validateTemplateForm(schema, values);
    setActiveFormTemplate(template);
    setTemplateFormValues(values);
    saveTemplateFormDraft(template.id, template.organization, template.documentType, values);
    if (isDialog) {
      try {
        Office.context.ui.messageParent(JSON.stringify({
          type: "insert_template_fill",
          template,
          values: normalized,
        }));
        return;
      } catch (e) {
        sendDebug(`messageParent fill failed: ${String(e)}`);
      }
    }
    await runTemplateInsertion(() => insertTemplate(template));
    const sync = await applyTemplateFormToWord(schema, normalized, template.organization);
    setActiveTemplateName(template.name);
    setTemplateFormSyncMessage(describeTemplateFormSync(sync));
    const hint = errors.length ? ` (còn ${errors.length} trường chưa nhập có thể sửa trực tiếp trên Word)` : "";
    setStatus(`Đã chèn mẫu và điền dữ liệu thành công cho "${template.name}"!${hint}`);
    sendDebug(`handleInsertTemplateAndFill succeeded: ${template.name}`);
  });

  const handleSyncFromWord = () => run(async () => {
    const wordValues = await readTaggedContentControls();
    const entries = Object.entries(wordValues).filter(([, v]) => Boolean(v?.trim()));
    if (entries.length === 0) {
      setStatus("Không tìm thấy trường Content Control có dữ liệu trong tài liệu Word.");
      return;
    }
    setTemplateFormValues((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
    setStatus(`Đã đồng bộ ${entries.length} trường từ tài liệu Word.`);
  });

  const handleApplyDraftDirectToTemplate = (template?: TemplateRecord) => run(async () => {
    if (!aiPreview.trim()) throw new Error("Chưa có nội dung dự thảo để áp dụng.");
    const target = template || selectedTemplateForMatch || activeFormTemplate;
    if (target && !isTemplateSelectable(target)) throw new Error("Biểu mẫu chưa được xác minh nguồn canonical và không thể dùng như mẫu chính thức.");
    if (!target) throw new Error("Chưa chọn biểu mẫu để áp dụng.");
    const schema = getTemplateFormSchema(target);
    if (!schema) throw new Error("Mẫu này không thuộc phạm vi điền tự động.");
    sendDebug(`handleApplyDraftDirectToTemplate: ${target.id} (${target.name})`);
    setStatus(`Đang áp dụng toàn bộ nội dung vừa soạn vào biểu mẫu "${target.name}"...`);

    const baseValues = { ...templateFormValues, ...templateFormSessionValues };
    const mappedValues = mapDraftToFormValues(schema, aiPreview, baseValues);
    const normalized = normalizeTemplateFormValues(schema, mappedValues);

    setActiveFormTemplate(target);
    setActiveTemplateName(target.name);
    setTemplateFormValues(mappedValues);
    saveTemplateFormDraft(target.id, target.organization, target.documentType, mappedValues);

    let alreadyInWord = false;
    try {
      alreadyInWord = await Word.run(async (context) => {
        const controls = context.document.contentControls;
        controls.load("items/tag");
        await context.sync();
        return controls.items.some((c) => schema.fields.some((f) => f.tag === c.tag));
      });
    } catch {
      alreadyInWord = false;
    }

    if (!alreadyInWord) {
      setStatus(`Đang chèn khung mẫu "${target.name}" và điền các trường vào Word...`);
      await runTemplateInsertion(() => insertTemplate(target));
    }

    const sync = await applyTemplateFormToWord(schema, normalized, target.organization);
    setTemplateFormSyncMessage(describeTemplateFormSync(sync));
    setStatus(`✓ Đã áp dụng thành công toàn bộ nội dung vừa soạn vào biểu mẫu "${target.name}" trên Word!`);
  });

  const handleOpenTemplateFormWithDraft = (template?: TemplateRecord) => run(async () => {
    if (!aiPreview.trim()) throw new Error("Chưa có nội dung dự thảo để đưa vào biểu mẫu.");
    const target = template || selectedTemplateForMatch || activeFormTemplate;
    if (target && !isTemplateSelectable(target)) throw new Error("Biểu mẫu chưa được xác minh nguồn canonical và không thể dùng như mẫu chính thức.");
    if (!target) throw new Error("Chưa chọn biểu mẫu.");
    const schema = getTemplateFormSchema(target);
    if (!schema) throw new Error("Mẫu này không thuộc phạm vi form.");
    const baseValues = { ...templateFormValues, ...templateFormSessionValues };
    const mappedValues = mapDraftToFormValues(schema, aiPreview, baseValues);
    await handleOpenTemplateForm(target, mappedValues);
    setStatus(`✓ Đã nạp toàn bộ nội dung soạn thảo vào form "${target.name}". Hãy rà soát thêm thông tin và bấm Chèn vào Word.`);
  });

  const handleTemplateFormChange = (tag: string, value: TemplateFormValue) => {
    const next = { ...templateFormValues, [tag]: value };
    setTemplateFormValues(next);
    if (TEMPLATE_FORM_SESSION_TAGS.has(tag)) setTemplateFormSessionValues((current) => ({ ...current, [tag]: value }));
    if (activeFormTemplate) saveTemplateFormDraft(activeFormTemplate.id, activeFormTemplate.organization, activeFormTemplate.documentType, next);
    const updatedSettings = formValuesToDocumentSettings(next, documentSettings);
    saveDefaultSettings(updatedSettings);
  };

  const handleApplyTemplateForm = () => run(async () => {
    if (!activeFormTemplate || !isTemplateSelectable(activeFormTemplate) || !activeFormSchema) {
      throw new Error("Hãy mở form từ một biểu mẫu có thể sử dụng trước.");
    }
    const normalized = normalizeTemplateFormValues(activeFormSchema, templateFormValues);
    const errors = validateTemplateForm(activeFormSchema, templateFormValues);
    saveTemplateFormDraft(activeFormTemplate.id, activeFormTemplate.organization, activeFormTemplate.documentType, templateFormValues);
    setTemplateFormSessionValues((current) => {
      const next = { ...current };
      for (const tag of TEMPLATE_FORM_SESSION_TAGS) if (normalized[tag] !== undefined) next[tag] = normalized[tag];
      return next;
    });
    if (isDialog) {
      try {
        Office.context.ui.messageParent(JSON.stringify({
          type: "apply_template_form",
          template: activeFormTemplate,
          values: normalized,
        }));
        return;
      } catch (e) {
        sendDebug(`messageParent apply failed: ${String(e)}`);
      }
    }
    const result = await applyTemplateFormToWord(activeFormSchema, normalized, activeFormTemplate.organization);
    const message = describeTemplateFormSync(result);
    setTemplateFormSyncMessage(message);
    const hint = errors.length ? ` (Còn ${errors.length} trường chưa nhập)` : "";
    setStatus(`Đã cập nhật các trường vào văn bản Word!${hint}`);
  });

  const handleConfirmPendingApply = () => run(async () => {
    if (!activeFormTemplate || !isTemplateSelectable(activeFormTemplate) || !activeFormSchema || !pendingApplyPlan) {
      throw new Error("Không còn kế hoạch áp dụng hợp lệ cho biểu mẫu đã chọn.");
    }
    const updatedValues = { ...currentFormBaseValues, ...pendingApplyPlan.values };
    const normalizedAll = normalizeTemplateFormValues(activeFormSchema, updatedValues, activeFormTemplate.organization);
    const tagsToWrite = new Set(Object.keys(pendingApplyPlan.values));
    const normalizedPlanValues = Object.fromEntries(
      [...tagsToWrite].map((tag) => [tag, normalizedAll[tag] ?? pendingApplyPlan.values[tag]])
    ) as TemplateFormValues;
    if (Object.keys(normalizedPlanValues).length === 0) throw new Error("Không có trường nào thay đổi để áp dụng.");

    if (isDialog) {
      Office.context.ui.messageParent(JSON.stringify({
        type: "apply_template_form",
        template: activeFormTemplate,
        values: normalizedPlanValues,
      }));
    } else {
      const result = await applyTemplateFormToWord(activeFormSchema, normalizedPlanValues, activeFormTemplate.organization);
      setTemplateFormSyncMessage(describeTemplateFormSync(result));
    }
    setTemplateFormValues(updatedValues);
    setTemplateFormSessionValues((current) => {
      const next = { ...current };
      for (const tag of TEMPLATE_FORM_SESSION_TAGS) if (normalizedAll[tag] !== undefined) next[tag] = normalizedAll[tag];
      return next;
    });
    saveTemplateFormDraft(activeFormTemplate.id, activeFormTemplate.organization, activeFormTemplate.documentType, updatedValues);
    const updatedCount = pendingApplyPlan.items.filter((item) => item.status === "update").length;
    const skippedCount = pendingApplyPlan.items.filter((item) => item.status === "skip").length;
    setPendingApplyFields(null);
    setStatus(`Đã áp dụng kế hoạch: cập nhật ${updatedCount} trường${skippedCount ? `, bỏ qua ${skippedCount} trường` : ""}.`);
  });

  const handlePreparePendingApply = async (fields: Record<string, string>) => {
    if (!activeFormSchema) {
      await run(async () => {
        setTemplateFormValues((prev) => ({ ...prev, ...fields }));
        const items = Object.entries(fields).map(([tag, value]) => ({ tag, value }));
        await setMultipleContentControlTexts(items);
        setStatus(`Đã cập nhật ${items.length} trường thông tin vào văn bản Word.`);
      });
      return;
    }
    setPendingApplyAction("FILL_MISSING");
    setPendingApplyFields(fields);
    setStatus("Đã tạo bản xem trước áp dụng. Hãy rà soát và xác nhận trước khi ghi vào Word.");
  };

  const handleSuggestTemplateForm = () => run(async () => {
    if (!activeFormSchema) throw new Error("Hãy mở form từ một biểu mẫu trước.");
    if (!templateFormSource.trim()) throw new Error("Hãy nhập dữ liệu nguồn cho AI.");
    const raw = await requestAiPromptDirect(
      { provider: aiProvider, model: aiModel, apiKey: aiApiKey },
      buildTemplateFormPrompt(activeFormSchema, templateFormSource),
    );
    const suggestions = filterTemplateFormSuggestions(activeFormSchema, parseTemplateFormSuggestions(raw, activeFormSchema));
    setTemplateFormSuggestions(suggestions);
    setStatus(`AI đã đề xuất ${suggestions.length} trường theo schema.`);
  });

  const handleAcceptTemplateFormAi = () => {
    if (templateFormSuggestions.some((suggestion) => suggestion.confidence < 0.8 && suggestion.reviewed !== true)) {
      setStatus("Hãy rà soát các đề xuất độ tin cậy dưới 80% trước khi chấp nhận.");
      return;
    }
    const next = mergeAcceptedTemplateFormSuggestions(templateFormValues, templateFormSuggestions);
    setTemplateFormValues(next);
    setTemplateFormSessionValues((current) => {
      const updated = { ...current };
      for (const tag of TEMPLATE_FORM_SESSION_TAGS) if (next[tag] !== undefined) updated[tag] = next[tag];
      return updated;
    });
    if (activeFormTemplate) saveTemplateFormDraft(activeFormTemplate.id, activeFormTemplate.organization, activeFormTemplate.documentType, next);
    setTemplateFormSuggestions([]);
    setStatus("Đã chấp nhận đề xuất AI vào form. Bấm 'Áp dụng vào Word' để điền.");
  };

  const handleReviewTemplateFormAi = (tag: string) => {
    setTemplateFormSuggestions((current) => current.map((suggestion) => suggestion.tag === tag ? { ...suggestion, reviewed: true } : suggestion));
  };

  const handleTemplateFormAiValueChange = (tag: string, value: string) => {
    setTemplateFormSuggestions((current) => current.map((suggestion) => suggestion.tag === tag ? { ...suggestion, value: value || null, reviewed: true } : suggestion));
  };

  const handleCloseTemplateForm = () => {
    setActiveFormTemplate(null);
    setTemplateFormValues({});
    setPendingApplyFields(null);
    setTemplateFormSuggestions([]);
    setTemplateFormSource("");
    setTemplateFormSyncMessage("");
  };

  const handleImportTemplate = (file: File | undefined) => run(async () => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".docx")) throw new Error("Chỉ hỗ trợ file .docx.");
    const record = makeUserTemplateRecord({ name: builderName, organization: builderOrg, documentType: builderType, keywords: builderKeywords });
    await saveUserTemplate(record, await file.arrayBuffer());
    await refreshUserTemplates();
    setStatus(`Đã thêm ${record.name} vào kho ${record.organization}.`);
  });

  const handleDeleteTemplate = (template: TemplateRecord) => run(async () => {
    if (template.source.kind !== "user") return;
    await deleteUserTemplate(template.source.storageId);
    await refreshUserTemplates();
    setStatus("Đã xóa biểu mẫu cục bộ.");
  });

  const handleToggleHidden = (template: TemplateRecord) => run(async () => {
    const next = setTemplateHidden(templatePreferences, template.id, !template.hidden);
    persistTemplatePreferences(next);
    setStatus(template.hidden ? "Đã hiện lại biểu mẫu." : "Đã ẩn biểu mẫu khỏi danh sách mặc định.");
  });

  const handleSetDefault = (template: TemplateRecord) => run(async () => {
    const next = setTemplateDefault(allTemplates, templatePreferences, template.id);
    persistTemplatePreferences(next);
    setStatus(`Đã đặt ${template.name} làm biểu mẫu mặc định cho ${template.documentType}.`);
  });

  const handleMoveTemplate = (template: TemplateRecord, direction: "up" | "down") => run(async () => {
    const next = moveTemplate(allTemplates, templatePreferences, template.id, direction);
    persistTemplatePreferences(next);
    setStatus(direction === "up" ? "Đã chuyển biểu mẫu lên." : "Đã chuyển biểu mẫu xuống.");
  });

  const handleSaveTemplateMetadata = async (template: TemplateRecord, input: UserTemplateUpdateInput): Promise<void> => {
    if (template.source.kind !== "user") throw new Error("Mẫu hệ thống chỉ cho phép ẩn, sắp xếp và đặt mặc định. Hãy import một bản cá nhân để sửa nội dung metadata.");
    const updated = updateUserTemplateRecord(template, input);
    const data = await getUserTemplateData(template.source.storageId);
    await saveUserTemplate(updated, data);
    await refreshUserTemplates();
    setStatus(`Đã cập nhật ${updated.name} lên version ${updated.version}.`);
  };

  const handleAddField = () => run(async () => {
    await addContentControlAtSelection(builderField, builderField.split("_").join(" "));
    setStatus(`Đã tạo Content Control ${builderField} tại vùng chọn.`);
  });

  const handleExportTemplate = () => run(async () => {
    const safeName = builderName.trim() || "TVCI-template";
    await exportCurrentDocumentAsDocx(safeName);
    setStatus("Đã xuất tài liệu hiện tại thành file DOCX template.");
  });

  const handleAnalyzeTemplate = () => run(async () => {
    const text = await readDocumentText();
    if (!text) throw new Error("Tài liệu đang trống.");
    const raw = await requestAiPromptDirect({ provider: aiProvider, model: aiModel, apiKey: aiApiKey }, buildTemplateFieldPrompt(text));
    const suggestions = parseTemplateFieldSuggestions(raw);
    setTemplateFieldSuggestions(suggestions);
    setStatus(`AI đề xuất ${suggestions.length} trường động.`);
  });

  const handleApplyTemplateSuggestion = (suggestion: TemplateFieldSuggestion) => run(async () => {
    await addContentControlAroundFirstMatch(suggestion.sourceText, suggestion.tag, suggestion.title);
    setTemplateFieldSuggestions((current) => current.filter((item) => item !== suggestion));
    setStatus(`Đã tạo Content Control ${suggestion.tag}.`);
  });

  const handleFillCustomer = () => run(async () => {
    if (!customerName.trim()) throw new Error("Nhập tên khách hàng trước khi điền biểu mẫu.");
    await setContentControlText("TEN_KHACH_HANG", customerName.trim());
    setStatus("Đã điền trường TEN_KHACH_HANG.");
  });

  const handleDiscoverModels = () => run(async () => {
    if (!aiApiKey.trim()) throw new Error("Vui lòng nhập API Key trước khi kiểm tra.");
    setStatus("Đang kết nối tới máy chủ AI để lấy danh sách mô hình...");
    const result = await discoverAvailableModels(aiProvider, aiApiKey);
    setAvailableModels(result.models);
    setRecommendedModel(result.recommended);
    const selected = chooseConfiguredModel(aiModel, result.models, result.recommended);
    setAiModel(selected);
    setStatus(`✓ Kết nối thành công! Đã lấy ${result.models.length} mô hình hợp lệ từ ${aiProvider === "gemini" ? "Google" : "OpenAI"}; đang dùng "${selected}".`);
  });

  const handleSaveAiSettings = async (): Promise<StoredAiSettings | void> => {
    setBusy(true);
    try {
      if (!aiApiKey.trim()) throw new Error("Vui lòng nhập API Key trước khi lưu.");
      const result = await discoverAvailableModels(aiProvider, aiApiKey);
      setAvailableModels(result.models);
      setRecommendedModel(result.recommended);
      const selectedModel = chooseConfiguredModel(aiModel, result.models, result.recommended);
      const settings: StoredAiSettings = { provider: aiProvider, model: selectedModel, apiKey: aiApiKey };
      setAiModel(selectedModel);
      if (!isDialog) saveAiSettings(settings);
      setStatus(`✓ Đã xác thực API và lưu cấu hình với mô hình "${selectedModel}".`);
      return settings;
    } catch (error) {
      setStatus(messageOf(error));
      return undefined;
    } finally {
      setBusy(false);
    }
  };

  const handleTemplateOrgChange = (organization: TemplateOrganization) => {
    setTemplateOrg(organization);
    setRuleProfileId(resolveRuleProfileForOrganization(organization).id);
    setTemplateType("");
  };

  const handleBuilderOrgChange = (organization: TemplateOrganization) => {
    setBuilderOrg(organization);
    if (organization === "DANG" && !PARTY_DOCUMENT_TYPES.includes(builderType as (typeof PARTY_DOCUMENT_TYPES)[number])) setBuilderType("Nghị quyết");
  };

  const handleCreateTable = () => run(async () => {
    await applyActivePageRules();
    await insertStandardTable(ruleProfileId, tableRows, tableColumns, tableHeaderRow);
    setStatus(`Đã tạo bảng ${tableRows}×${tableColumns} theo ${getRuleProfile(ruleProfileId).name}.`);
  });
  const handleInsertAppendix = () => run(async () => {
    await applyActivePageRules();
    await insertAppendix(ruleProfileId, appendixTitle);
    setStatus(`Đã thêm ${appendixTitle.trim() || "PHỤ LỤC"} ở cuối tài liệu.`);
  });
  const handleCreateAppendixTable = () => run(async () => {
    await applyActivePageRules();
    await insertAppendixTable(ruleProfileId, appendixRows, appendixColumns, appendixHeaderRow);
    setStatus(`Đã tạo bảng phụ lục ${appendixRows}×${appendixColumns}. Cột STT đã sẵn sàng.`);
  });
  const handleNumberSelectedTable = () => run(async () => {
    await numberSelectedTable();
    setStatus("Đã đánh lại STT cho bảng đang chọn.");
  });
  const handleCreateList = (kind: "BULLET" | "NUMBERED") => run(async () => {
    await applyActivePageRules();
    await insertStandardList(ruleProfileId, kind, listItems, listLevel);
    setStatus(kind === "BULLET" ? "Đã tạo danh sách gạch đầu dòng chuẩn." : "Đã tạo danh sách đánh số chuẩn.");
  });
  const handleInsertOutline = (kind: OutlineKind) => run(async () => {
    await applyActivePageRules();
    await insertOutline(ruleProfileId, kind);
    setStatus("Đã chèn đề mục theo bộ quy tắc hiện tại.");
  });
  const handleInsertAddressee = () => run(async () => {
    await applyActivePageRules();
    const recipients = addresseeText.split(/\n|;/).map((item) => item.trim()).filter(Boolean);
    await insertAddressee(ruleProfileId, recipients);
    setStatus("Đã chèn phần Kính gửi theo quy cách.");
  });
  const handleInsertRecipients = () => run(async () => {
    await applyActivePageRules();
    const recipients = recipientsText.split(/\n|;/).map((item) => item.trim()).filter(Boolean);
    await insertRecipients(ruleProfileId, recipients);
    setStatus("Đã chèn phần Nơi nhận theo quy cách.");
  });
  const handleAddRecipientPreset = () => {
    const preset = RECIPIENT_PRESETS.find((item) => item.id === recipientPresetId);
    if (!preset) return;
    setRecipientsText((current) => current.trim() ? `${current.trim()}\n${preset.value}` : preset.value);
  };
  const handleInsertRule = (kind: HorizontalRuleKind) => run(async () => {
    await applyActivePageRules();
    await insertHorizontalRule(kind);
    setStatus("Đã chèn đường kẻ theo quy cách tại vùng chọn.");
  });
  const handleApplyPageNumbers = () => run(async () => {
    await configurePageNumbers(ruleProfileId, pageNumbersEnabled, pageNumberPosition);
    setStatus(pageNumbersEnabled ? "Đã áp dụng đánh số trang." : "Đã gỡ số trang.");
  });
  const handleApplyHeaderFooter = () => run(async () => {
    await configureHeaderFooter(headerEnabled ? headerText : "", footerEnabled ? footerText : "");
    setStatus("Đã cập nhật Header/Footer.");
  });

  const persistConversation = (messages: ChatMessage[]) => {
    const now = new Date().toISOString();
    const existing = activeConversationId ? chatConversations.find((item) => item.id === activeConversationId) : undefined;
    const conversation: ChatConversation = existing
      ? updateChatConversation(existing, messages, now)
      : createChatConversation(messages, now);
    const next = upsertChatConversation(chatConversations, conversation);
    saveChatConversations(next);
    setChatConversations(next);
    setActiveConversationId(conversation.id);
  };

  const collectDocumentContext = async (): Promise<AiDocumentContext> => {
    const context = await readWordAiDocumentContext(activeTemplateName, getRuleProfile(ruleProfileId).name);
    setDocumentContext(context);
    return context;
  };

  const handleReadDocumentContext = () => run(async () => {
    const context = await collectDocumentContext();
    setAiTargetSelection(context.selectionText ?? "");
    setStatus(`Đã đọc tài liệu: ${context.documentText.length} ký tự.`);
  });
  const handleLoadSelectionForAi = () => run(async () => {
    const text = await readSelection();
    setChatInput(text);
    setProofreadingInput(text);
    setAiTargetSelection(text);
    setStatus(`Đã nạp ${text.length} ký tự từ đoạn đang chọn.`);
  });
  const handlePickAttachment = (accept: string) => {
    setFileFilterAccept(accept);
    setTimeout(() => {
      fileInputRef.current?.click();
    }, 50);
  };

  const handleFileInputChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    setAttachmentLoading(true);
    setStatus("Đang đọc tệp đính kèm...");
    try {
      const list: AiAttachment[] = [];
      for (let i = 0; i < files.length; i++) {
        const att = await processAttachmentFile(files[i]);
        list.push(att);
      }
      setChatAttachments((prev) => [...prev, ...list]);
      setStatus(`Đã đính kèm ${list.length} tài liệu nguồn.`);
    } catch (err) {
      setStatus(`Lỗi đọc tệp: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setAttachmentLoading(false);
      if (event.target) event.target.value = "";
    }
  };

  const handleRemoveAttachment = (id: string) => {
    setChatAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSendChat = (
    overridePrompt?: unknown,
    overrideAttachments?: AiAttachment[],
    overrideStyle?: WritingStyleId,
    overrideSelection?: string,
  ) => run(async () => {
    const attachments = overrideAttachments ?? chatAttachments;
    const style = overrideStyle ?? writingStyle;
    const input = (typeof overridePrompt === "string" ? overridePrompt : chatInput).trim();
    if (!input && attachments.length === 0) throw new Error("Nhập yêu cầu soạn thảo hoặc đính kèm tài liệu nguồn cho AI.");
    if (!aiApiKey || !aiApiKey.trim()) {
      setAiSettingsModalOpen(true);
      throw new Error(`Chưa có khóa API Key cho ${aiProvider === "gemini" ? "Google Gemini" : "OpenAI"}. Đã mở hộp thoại Cài đặt, vui lòng dán API Key để AI bắt đầu soạn thảo.`);
    }
    const targetSelection = overrideSelection?.trim()
      || (aiTargetSelection.trim() && aiTargetSelection.trim() === input ? aiTargetSelection : "");
    const attachmentNote = attachments.length > 0
      ? ` (Kèm ${attachments.length} tệp nguồn: ${attachments.map((a) => a.name).join(", ")})`
      : "";
    const effectiveInput = input || "Soạn thảo văn bản hành chính hoàn chỉnh dựa trên các tài liệu nguồn đính kèm.";
    const userMessage: ChatMessage = { role: "user", content: input ? `${input}${attachmentNote}` : `Soạn thảo văn bản theo tài liệu đính kèm:${attachmentNote}` };
    const augmentedInstruction = buildAugmentedAiPrompt({
      userMessage: input,
      template: activeFormTemplate,
      knowledgeRecords,
      selection: targetSelection || aiTargetSelection,
      documentSnippet: docStats.snippet,
      ruleProfileName: getRuleProfile(ruleProfileId).name,
    });
    const contextInstruction = [
      aiInstruction,
      augmentedInstruction,
      documentContext ? `Ngữ cảnh Word đang mở:\n${buildDocumentContextBlock(documentContext)}` : "",
    ].filter(Boolean).join("\n\n");
    const prompt = buildWritingPrompt({ input: effectiveInput, style, history: chatHistory, instruction: contextInstruction });
    const output = await requestAiPromptDirect(
      { provider: aiProvider, model: aiModel, apiKey: aiApiKey },
      prompt,
      fetch,
      attachments
    );
    const nextMessages = [...chatHistory, userMessage, { role: "assistant", content: output } as ChatMessage];
    persistConversation(nextMessages);
    setChatHistory(nextMessages);
    setAiPreview(output);
    setAiDraftAccepted(false);
    setAiTargetSelection(targetSelection);
    setTemplateNarrativePreview("");
    setTemplateNarrativeAccepted(false);
    setLastDraftInput(input || "Soạn thảo văn bản theo tài liệu đính kèm");
    setChatInput("");
    setStatus("✓ Soạn thảo thành công! Hãy xem nội dung đã bóc tách và chọn áp dụng vào biểu mẫu bên dưới.");
    setTimeout(() => {
      document.getElementById("ai-proposal-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  });

  const handleRefineMessage = async (msgIndex: number, instructionPrompt: string, currentText: string): Promise<string> => {
    if (!aiApiKey || !aiApiKey.trim()) {
      setAiSettingsModalOpen(true);
      throw new Error(`Chưa có khóa API Key cho ${aiProvider === "gemini" ? "Google Gemini" : "OpenAI"}. Đã mở hộp thoại Cài đặt, vui lòng cấu hình API Key.`);
    }
    setStatus("Đang tinh chỉnh nội dung theo yêu cầu...");
    const refineSystemInstruction = "Bạn là trợ lý AI chuyên gia soạn thảo văn bản hành chính theo Nghị định 30/2020/NĐ-CP và chuẩn quy định của Trung tâm Thử nghiệm - Kiểm định Công nghiệp (TVCI).\nNhiệm vụ của bạn là tinh chỉnh lại nội dung được cung cấp theo đúng yêu cầu, giữ nguyên các số liệu kỹ thuật/pháp lý nếu có, trả về nội dung hoàn chỉnh, không kèm lời chào hỏi hay giải thích rườm rà.";
    const refineUserPrompt = `${instructionPrompt}\n\nNội dung cần tinh chỉnh:\n"${currentText}"`;
    const prompt = buildWritingPrompt({
      input: refineUserPrompt,
      style: writingStyle,
      history: [],
      instruction: refineSystemInstruction,
    });
    const output = await requestAiPromptDirect(
      { provider: aiProvider, model: aiModel, apiKey: aiApiKey },
      prompt,
      fetch,
      []
    );
    // Update active assistant message in chatHistory as well so persistence reflects the active content
    setChatHistory((prev) => {
      const copy = [...prev];
      if (copy[msgIndex]) {
        copy[msgIndex] = { ...copy[msgIndex], content: output };
        persistConversation(copy);
      }
      return copy;
    });
    setAiPreview(output);
    setStatus("✓ Đã tinh chỉnh phiên bản mới thành công!");
    return output;
  };

  const handleRedraft = () => {
    const promptToUse = lastDraftInput.trim() || chatInput.trim();
    if (!promptToUse && chatAttachments.length === 0) {
      setStatus("Chưa có nội dung yêu cầu trước đó để soạn lại. Hãy nhập yêu cầu vào khung soạn thảo.");
      return;
    }
    void handleSendChat(promptToUse);
  };

  const handleEditAndRedraft = () => {
    const promptToUse = lastDraftInput.trim() || chatInput.trim();
    if (promptToUse) {
      setChatInput(promptToUse);
    }
    const textarea = document.querySelector(".aiDraftingTextarea") as HTMLTextAreaElement | null;
    textarea?.focus();
    textarea?.scrollIntoView({ behavior: "smooth", block: "center" });
    setStatus("Đã nạp lại yêu cầu vào khung soạn thảo. Bạn có thể chỉnh sửa và bấm Gửi AI soạn thảo.");
  };
  const handleQuickDraft = (action: QuickDraftActionId) => run(async () => {
    if (!aiApiKey || !aiApiKey.trim()) {
      setAiSettingsModalOpen(true);
      throw new Error(`Chưa có khóa API Key cho ${aiProvider === "gemini" ? "Google Gemini" : "OpenAI"}. Đã mở hộp thoại Cài đặt, vui lòng dán API Key.`);
    }
    const context = documentContext ?? await collectDocumentContext();
    const actionMeta = QUICK_DRAFT_ACTIONS.find((item) => item.id === action);
    const prompt = buildQuickDraftPrompt({ action, context, userInstruction: aiInstruction });
    const output = await requestAiPromptDirect({ provider: aiProvider, model: aiModel, apiKey: aiApiKey }, prompt, fetch, chatAttachments);
    const nextMessages: ChatMessage[] = [...chatHistory, { role: "user", content: `Viết nhanh: ${actionMeta?.label ?? action}` }, { role: "assistant", content: output }];
    persistConversation(nextMessages);
    setChatHistory(nextMessages);
    setAiPreview(output);
    setAiDraftAccepted(false);
    setAiTargetSelection(context.selectionText ?? "");
    setTemplateNarrativePreview("");
    setTemplateNarrativeAccepted(false);
    setStatus(`✓ Đã soạn xong phần ${actionMeta?.label ?? action}. Hãy xem đề xuất bên dưới.`);
    setTimeout(() => {
      document.getElementById("ai-proposal-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  });
  const handleApplyInputDirectToTemplate = () => {
    const input = chatInput.trim();
    if (!input) return;
    setAiPreview(input);
    setAiDraftAccepted(false);
    const target = selectedTemplateForMatch || activeFormTemplate;
    if (target) {
      void handleApplyDraftDirectToTemplate(target);
    } else {
      setStatus("✓ Đã nhận diện văn bản! Chọn biểu mẫu phù hợp bên dưới để áp dụng vào Word.");
      setTimeout(() => {
        document.getElementById("ai-proposal-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  };
  const handleNewChat = () => { setChatHistory([]); setChatAttachments([]); setAiPreview(""); setAiDraftAccepted(false); setAiTargetSelection(""); setTemplateNarrativePreview(""); setTemplateNarrativeAccepted(false); setActiveConversationId(null); setStatus("Đã mở cuộc chat mới."); };
  const handleSelectAiDraft = (content: string) => {
    setAiPreview(content);
    setAiDraftAccepted(true);
    setTemplateNarrativePreview("");
    setTemplateNarrativeAccepted(false);
    setStatus("Đã chấp nhận bản AI. Chọn vị trí chèn vào Word.");
  };
  const handleRenameConversation = (conversation: ChatConversation) => run(async () => {
    const next = renameChatConversation(chatConversations, conversation.id, conversation.title);
    if (next === chatConversations) return;
    saveChatConversations(next);
    setChatConversations(next);
    setStatus("Đã đổi tên cuộc chat.");
  });
  const handleDeleteConversation = (conversation: ChatConversation) => run(async () => {
    if (!window.confirm(`Xóa cuộc chat "${conversation.title}"?`)) return;
    const next = deleteChatConversation(chatConversations, conversation.id);
    saveChatConversations(next);
    setChatConversations(next);
    if (activeConversationId === conversation.id) {
      setActiveConversationId(null);
      setChatHistory([]);
      setAiPreview("");
      setAiDraftAccepted(false);
      setAiTargetSelection("");
      setTemplateNarrativePreview("");
      setTemplateNarrativeAccepted(false);
    }
    setStatus("Đã xóa cuộc chat.");
  });
  const handleOpenConversation = (conversation: ChatConversation) => {
    setActiveConversationId(conversation.id);
    setChatHistory(conversation.messages);
    const lastAssistant = [...conversation.messages].reverse().find((item) => item.role === "assistant");
    setAiPreview(lastAssistant?.content ?? "");
    setAiDraftAccepted(false);
    setAiTargetSelection("");
    setTemplateNarrativePreview("");
    setTemplateNarrativeAccepted(false);
    setStatus(`Đã mở lại: ${conversation.title}`);
  };
  const handleClearStoredChats = () => run(async () => {
    if (!window.confirm("Xóa toàn bộ lịch sử chat cục bộ?")) return;
    clearChatConversations();
    setChatConversations([]);
    setActiveConversationId(null);
    setChatHistory([]);
    setAiPreview("");
    setAiDraftAccepted(false);
    setAiTargetSelection("");
    setTemplateNarrativePreview("");
    setTemplateNarrativeAccepted(false);
    setStatus("Đã xóa lịch sử chat cục bộ.");
  });
  const handleAnalyzeTemplateFill = () => run(async () => {
    const controls = await listTaggedContentControls();
    const prompt = buildTemplateFillPrompt(controls, templateFillInput);
    const raw = await requestAiPromptDirect({ provider: aiProvider, model: aiModel, apiKey: aiApiKey }, prompt);
    const fields = filterTemplateFillFieldsToControls(controls, parseTemplateFillResult(raw));
    setTemplateFillFields(fields);
    setStatus(`AI đã phân tích ${fields.length} trường.`);
  });
  const handleApplyTemplateFill = () => run(async () => {
    if (!activeFormTemplate || !isTemplateSelectable(activeFormTemplate)) {
      throw new Error("Không thể điền biểu mẫu chưa được xác minh nguồn canonical.");
    }
    const controls = await listTaggedContentControls();
    const safeValues = selectSafeTemplateFills(controls, templateFillFields);
    if (!safeValues.length) throw new Error("Chưa có trường đủ tin cậy để điền. Hãy rà soát hoặc chỉnh giá trị cần dùng.");
    const updated = await setMultipleContentControlTexts(safeValues);
    setStatus(`Đã điền ${updated} Content Control vào biểu mẫu.`);
  });
  const handleDraftTemplateNarrative = () => run(async () => {
    const controls = await listTaggedContentControls();
    const documentText = await readDocumentText();
    const prompt = buildTemplateNarrativePrompt({ templateName: activeTemplateName, controls, fields: templateFillFields, sourceText: templateFillInput, documentText });
    const output = await requestAiPromptDirect({ provider: aiProvider, model: aiModel, apiKey: aiApiKey }, prompt);
    setTemplateNarrativePreview(output);
    setTemplateNarrativeAccepted(false);
    setAiPreview(output);
    setAiDraftAccepted(false);
    setStatus("AI đã soạn phần nội dung tự do còn thiếu.");
  });
  const handleAcceptTemplateNarrative = () => {
    if (!templateNarrativePreview.trim()) {
      setStatus("Chưa có nội dung AI để chấp nhận.");
      return;
    }
    setTemplateNarrativeAccepted(true);
    setStatus("Đã chấp nhận nội dung AI. Chọn thao tác để điền vào Word.");
  };
  const handleInsertTemplateNarrative = () => run(async () => {
    if (!templateNarrativePreview) throw new Error("Chưa có nội dung AI để chèn.");
    if (!templateNarrativeAccepted) throw new Error("Hãy chấp nhận nội dung AI trước khi điền vào Word.");
    await applyActivePageRules();
    await insertBelowSelection(templateNarrativePreview);
    setTemplateNarrativePreview("");
    setTemplateNarrativeAccepted(false);
    setStatus("Đã chèn nội dung AI bên dưới vùng chọn.");
  });
  const handleProofread = () => run(async () => {
    const source = proofreadingInput.trim();
    if (!source) throw new Error("Nhập nội dung hoặc lấy đoạn đang chọn để kiểm tra.");
    const raw = await requestAiPromptDirect({ provider: aiProvider, model: aiModel, apiKey: aiApiKey }, buildProofreadingPrompt(source));
    const result = parseProofreadingResult(raw, source);
    setProofreadingResult(result);
    setAiPreview(result.revisedText);
    setAiDraftAccepted(false);
    setTemplateNarrativePreview("");
    setTemplateNarrativeAccepted(false);
    setStatus(`Đã kiểm tra: phát hiện ${result.issues.length} vấn đề cần xem xét.`);
  });
  const handleApplyProofreadingIssue = (issue: ProofreadingIssue) => run(async () => {
    await replaceFirstInSelection(issue.original, issue.suggestion);
    setProofreadingInput((current) => applyProofreadingIssueToText(current, issue));
    setProofreadingResult((current) => current ? { ...current, issues: current.issues.filter((item) => item !== issue) } : current);
    setStatus("Đã sửa lỗi được chọn trong vùng Word hiện tại.");
  });
  const handleIgnoreProofreadingIssue = (issue: ProofreadingIssue) => {
    setProofreadingResult((current) => current ? { ...current, issues: current.issues.filter((item) => item !== issue) } : current);
    setStatus("Đã bỏ qua lỗi được chọn; tài liệu Word chưa thay đổi.");
  };
  const handleApplySafeProofreading = () => run(async () => {
    if (!proofreadingResult) throw new Error("Chưa có kết quả kiểm tra.");
    const safeText = applySafeProofreadingIssues(proofreadingInput, proofreadingResult.issues);
    await replaceSelectionIfMatches(proofreadingInput, safeText);
    setProofreadingInput(safeText);
    setProofreadingResult({ ...proofreadingResult, revisedText: safeText, issues: proofreadingResult.issues.filter((issue) => !isSafeProofreadingIssue(issue)) });
    setAiPreview(safeText);
    setAiDraftAccepted(false);
    setStatus("Đã áp dụng các lỗi an toàn; lỗi văn phong vẫn giữ để người dùng duyệt.");
  });
  const handleLoadSelectionForTemplateFill = () => run(async () => {
    const text = await readSelection();
    setTemplateFillInput(text);
    setStatus(`Đã nạp ${text.length} ký tự làm dữ liệu điền biểu mẫu.`);
  });
  const handleLoadSelectionForProofread = () => run(async () => {
    const text = await readSelection();
    setProofreadingInput(text);
    setStatus(`Đã nạp ${text.length} ký tự để kiểm tra.`);
  });
  const handleApplyProofreadReplace = () => run(async () => {
    if (!proofreadingResult?.revisedText) throw new Error("Chưa có bản hiệu chỉnh.");
    await replaceSelectionIfMatches(proofreadingInput, proofreadingResult.revisedText);
    setStatus("Đã thay đoạn chọn bằng bản đã hiệu chỉnh.");
  });

  const handleClearAiSettings = () => run(async () => {
    clearAiSettings();
    setAiProvider("gemini");
    setAiModel(defaultModelFor("gemini"));
    setAiApiKey("");
    setAvailableModels([]);
    setRecommendedModel("");
    if (isDialog) {
      if (typeof Office === "undefined" || !Office.context?.ui?.messageParent) {
        throw new Error("Không thể thông báo xóa cài đặt AI tới Task Pane.");
      }
      Office.context.ui.messageParent(JSON.stringify({ type: "ai_settings_cleared" }));
    }
    setStatus("✓ Đã xóa cài đặt AI và API key khỏi máy này.");
  });
  const handleProviderChange = (provider: AiProviderName) => {
    setAiProvider(provider);
    setAiModel(defaultModelFor(provider));
    setAvailableModels([]);
    setRecommendedModel("");
  };
  const handleApplyReplace = () => run(async () => {
    if (!aiPreview) throw new Error("Chưa có nội dung AI để áp dụng.");
    if (!aiDraftAccepted) throw new Error("Hãy chấp nhận bản AI trước khi áp dụng vào Word.");
    await applyActivePageRules();
    if (aiTargetSelection.trim()) await replaceSelectionIfMatches(aiTargetSelection, aiPreview);
    else await replaceSelection(aiPreview);
    setAiDraftAccepted(false);
    setAiTargetSelection("");
    setStatus("Đã điền nội dung AI vào Word bằng cách thay đoạn đang chọn.");
  });
  const handleApplyBelow = () => run(async () => {
    if (!aiPreview) throw new Error("Chưa có nội dung AI để áp dụng.");
    if (!aiDraftAccepted) throw new Error("Hãy chấp nhận bản AI trước khi áp dụng vào Word.");
    await applyActivePageRules();
    if (aiTargetSelection.trim()) await insertBelowSelectionIfMatches(aiTargetSelection, aiPreview);
    else await insertBelowSelection(aiPreview);
    setAiDraftAccepted(false);
    setAiTargetSelection("");
    setStatus("Đã điền nội dung AI vào Word bên dưới đoạn đang chọn.");
  });

  if (isDialog) {
    return (
      <div className="dialogRootWindow">
        {/* MODAL 1: Thiết lập Văn bản */}
        <DocumentSettingsModal
          isOpen={activeModal === "document_settings"}
          onClose={closeActiveModal}
          onApply={async (s) => {
            if (isDialog) {
              try {
                Office.context.ui.messageParent(JSON.stringify({ type: "apply_settings", settings: s }));
                setDocumentSettings(s);
                return;
              } catch (e) {
                sendDebug(`messageParent apply_settings error: ${String(e)}`);
              }
            }
            await applySettingsToWord(s);
            setDocumentSettings(s);
            closeDialogContainer();
          }}
          onSaveDefault={(s) => {
            if (isDialog) {
              try {
                Office.context.ui.messageParent(JSON.stringify({ type: "save_settings_default", settings: s }));
                setDocumentSettings(s);
                return;
              } catch (e) {
                sendDebug(`messageParent save_settings_default error: ${String(e)}`);
              }
            }
            saveDefaultSettings(s);
            setDocumentSettings(s);
            closeDialogContainer();
          }}
          onSaveAndApply={async (s) => {
            if (isDialog) {
              try {
                Office.context.ui.messageParent(JSON.stringify({ type: "apply_settings", settings: s, persistDefault: true }));
                setDocumentSettings(s);
                return;
              } catch (e) {
                sendDebug(`messageParent apply_settings error: ${String(e)}`);
              }
            }
            await saveAndApplySettings(s);
            setDocumentSettings(s);
            closeDialogContainer();
          }}
        />

        {/* MODAL 2: Kiểm tra Thể thức Văn bản */}
        <InspectionModal
          isOpen={activeModal === "inspect"}
          onClose={closeActiveModal}
          onCheck={handleCheck}
          summary={evaluationSummary}
          issues={inspectionIssues}
          onLocateIssue={handleLocateIssue}
          onFixIssue={handleFix}
          onFixAllSafe={handleFixAllSafeIssues}
          on1ClickStandardize={isDialog ? undefined : handle1ClickStandardize}
          onRollback={handleRollbackLastAction}
          busy={busy}
        />

        {/* MODAL 3: Kho Biểu Mẫu */}
        <TemplateLibraryModal
          isOpen={activeModal === "template_library"}
          onClose={closeActiveModal}
          templates={allTemplates}
          initialFilter={templateLibraryFilter}
          onOpenForm={(tmpl) => {
            void handleOpenTemplateForm(tmpl);
          }}
          onDirectInsert={(tmpl) => {
            void handleInsertTemplateBlank(tmpl);
          }}
          onOpenWizard={() => setActiveModal("template_wizard")}
          onSaveTemplateMetadata={handleSaveTemplateMetadata}
        />

        {/* MODAL 4: Tạo Biểu Mẫu (Wizard) */}
        <TemplateWizardModal
          isOpen={activeModal === "template_wizard" || wizardOpen}
          onClose={() => {
            closeActiveModal();
            setWizardOpen(false);
          }}
          onSaved={(newTemplate) => {
            void refreshUserTemplates();
            setWizardOpen(false);
            void handleOpenTemplateForm(newTemplate);
          }}
          onError={(msg) => console.error(msg)}
        />

        {/* MODAL 5: Kho Kiến Thức */}
        <KnowledgeModal
          isOpen={activeModal === "knowledge"}
          onClose={closeActiveModal}
          records={knowledgeRecords}
          onSaveRecord={handleSaveKnowledgeRecord}
          onDeleteRecord={handleDeleteKnowledgeRecord}
          onNotify={setStatus}
        />

        {/* MODAL 6: Cài Đặt AI */}
        <AiSettingsModal
          isOpen={activeModal === "ai_settings" || aiSettingsModalOpen}
          onClose={() => {
            closeActiveModal();
            setAiSettingsModalOpen(false);
          }}
          aiProvider={aiProvider}
          onProviderChange={handleProviderChange}
          aiModel={aiModel}
          onModelChange={setAiModel}
          aiApiKey={aiApiKey}
          onApiKeyChange={setAiApiKey}
          availableModels={availableModels}
          recommendedModel={recommendedModel}
          onDiscoverModels={handleDiscoverModels}
          onSaveAiSettings={handleSaveAiSettings}
          onClearAiSettings={handleClearAiSettings}
          status={status}
          busy={busy}
        />

        {/* MODAL 7: Điền Biểu Mẫu */}
        {Boolean(activeFormTemplate && activeFormSchema) && (
          <TemplateFormModal
            isOpen={true}
            template={activeFormTemplate!}
            schema={activeFormSchema!}
            values={templateFormValues}
            sourceText={templateFormSource}
            suggestions={templateFormSuggestions}
            busy={busy}
            syncMessage={templateFormSyncMessage}
            relatedKnowledgeCount={relatedKnowledgeCount}
            onOpenRelatedKnowledge={() => setActiveModal("knowledge")}
            onOpenLearnExperience={() => setActiveModal("learn_experience")}
            onChange={handleTemplateFormChange}
            onClose={handleCloseTemplateForm}
            onInsertBlank={() => handleInsertTemplateBlank(activeFormTemplate!)}
            onInsertAndFill={() => handleInsertTemplateAndFill(activeFormTemplate!)}
            onApplyToWord={handleApplyTemplateForm}
            onSaveDraft={handleSaveDraftExplicit}
            onChangeTemplate={handleCloseTemplateForm}
            onSourceTextChange={setTemplateFormSource}
            onSuggestAi={handleSuggestTemplateForm}
            onAcceptAi={handleAcceptTemplateFormAi}
            onReviewAi={handleReviewTemplateFormAi}
            onAiValueChange={handleTemplateFormAiValueChange}
          />
        )}

        {/* MODAL 8: Soạn Thảo AI (3 bước chuẩn thể thức) */}
        <SmartDraftingModal
          isOpen={activeModal === "smart_draft"}
          onClose={closeActiveModal}
          templates={allTemplates}
          initialTemplate={activeFormTemplate}
          aiSettings={{ provider: aiProvider, model: aiModel, apiKey: aiApiKey }}
          onOpenAiSettings={() => {
            setActiveModal("ai_settings");
          }}
          onCompleteAndFill={async (template, values) => {
            if (isDialog) {
              if (!smartDraftDialogBridgeRef.current) {
                if (typeof Office === "undefined" || !Office.context?.ui) {
                  throw new Error("Không kết nối được cửa sổ Word để điền biểu mẫu.");
                }
                const ui = Office.context.ui;
                smartDraftDialogBridgeRef.current = new SmartDraftDialogBridge({
                  registerParentMessageHandler: (handler, callback) => {
                    ui.addHandlerAsync(
                      Office.EventType.DialogParentMessageReceived,
                      (event) => handler({ message: event.message }),
                      (result) => callback({ status: result.status, error: { message: result.error?.message } }),
                    );
                  },
                  messageParent: (message) => ui.messageParent(message),
                }, Office.AsyncResultStatus.Succeeded);
              }

              const requestId = `smart-draft-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
              await smartDraftDialogBridgeRef.current.complete({
                type: "smart_draft_complete",
                requestId,
                template,
                values,
              });
              return;
            }

            await run(async () => {
              const schema = getTemplateFormSchema(template);
              setActiveFormTemplate(template);
              setActiveTemplateName(template.name);
              setTemplateFormValues(values);
              saveTemplateFormDraft(template.id, template.organization, template.documentType, values);

              await runTemplateInsertion(() => insertTemplate(template));
              if (schema) {
                await applyTemplateFormToWord(schema, values, template.organization);
              } else {
                const items = Object.entries(values).map(([tag, value]) => ({
                  tag,
                  value: Array.isArray(value) ? value.join("\n") : String(value || ""),
                }));
                await setMultipleContentControlTexts(items);
              }
              closeActiveModal();
            });
          }}
        />

        {/* MODAL 9: Đúc Kết Tri Thức & Nhận Kinh Nghiệm */}
        <LearnExperienceModal
          isOpen={activeModal === "learn_experience"}
          onClose={closeActiveModal}
          existingRecords={knowledgeRecords}
          onSaveRecord={handleSaveKnowledgeRecord}
          onDeleteRecord={handleDeleteKnowledgeRecord}
          onNotify={setStatus}
          aiSettings={{ provider: aiProvider, model: aiModel, apiKey: aiApiKey }}
        />
      </div>
    );
  }

  return (
    <main className="aiTaskpaneContainer" role="main" aria-label="Văn bản và Thể chế">
      <TaskpaneNav
        activeTab={activeTaskpaneTab}
        onSelectTab={setActiveTaskpaneTab}
        issueCount={issues.length}
      />
      {status && (
        <div className="appStatusBanner" role="status" aria-live="polite">
          <span className="appStatusText">{status}</span>
          <button
            type="button"
            className="appStatusCloseBtn"
            onClick={() => setStatus("")}
            aria-label="Đóng thông báo"
          >
            ✕
          </button>
        </div>
      )}
      {activeTaskpaneTab === "templates" && (
        <TemplatesPanel
          templates={allTemplates}
          activeTemplateId={activeFormTemplate?.id}
          busy={busy}
          onCreateFromTemplate={(tpl) => {
            void handleInsertTemplateBlank(tpl);
          }}
          onOpenFormForTemplate={(tpl) => {
            handleOpenTemplateForm(tpl);
            setActiveTaskpaneTab("info");
          }}
          onGoToConvert={() => {
            setCheckSubTab("convert");
            setActiveTaskpaneTab("check");
          }}
        />
      )}

      {activeTaskpaneTab === "info" && (
        <section className="taskpanePanel" aria-label="Thông tin văn bản">
          <div className="tpSectionHeader">
            <div>
              <h2 className="tpTitle">Thông tin văn bản</h2>
              <p className="tpSubtitle">
                {activeFormTemplate
                  ? `Đang dùng mẫu: ${activeFormTemplate.name}`
                  : "Chọn biểu mẫu để nhập và đồng bộ trường thông tin với Word."}
              </p>
            </div>
          </div>
          {!activeFormTemplate ? (
            <div className="tpCard">
              <div className="tpCardMeta">Chưa chọn biểu mẫu nào cho tài liệu hiện tại.</div>
              <div className="tpCardActions">
                <button
                  type="button"
                  className="tpBtn tpBtnPrimary"
                  onClick={() => setActiveTaskpaneTab("templates")}
                >
                  Chọn biểu mẫu
                </button>
              </div>
            </div>
          ) : (
            <div className="tpCard">
              <div className="tpCardMeta">
                Biểu mẫu: <strong>{activeFormTemplate.name}</strong> ({activeFormTemplate.organization === "DANG" ? "Đảng" : activeFormTemplate.organization})
              </div>
              <div className="tpCardActions">
                <button
                  type="button"
                  className="tpBtn tpBtnPrimary"
                  onClick={() => handleOpenTemplateForm(activeFormTemplate)}
                >
                  Mở biểu mẫu nhập liệu
                </button>
                <button
                  type="button"
                  className="tpBtn tpBtnSecondary"
                  onClick={handleSyncFromWord}
                  disabled={busy}
                >
                  Đọc từ Word
                </button>
                <button
                  type="button"
                  className="tpBtn tpBtnSecondary"
                  onClick={() => setActiveTaskpaneTab("templates")}
                >
                  Đổi biểu mẫu
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {activeTaskpaneTab === "check" && (
        <CheckPanel
          subTab={checkSubTab}
          onSubTabChange={setCheckSubTab}
          busy={busy}
          issues={issues}
          evaluationSummary={evaluationSummary}
          templates={allTemplates}
          onCheckFormat={() => { void handleCheck(); }}
          onLocateIssue={handleLocateIssue}
          onFixIssue={handleFix}
          onFixAllSafe={handleFixAllSafeIssues}
          on1ClickStandardize={handle1ClickStandardize}
          onRollback={handleRollbackLastAction}
          onApplyConversion={async (targetTemplate, fieldValues) => {
            await handleInsertTemplateBlank(targetTemplate);
            const schema = getTemplateFormSchema(targetTemplate);
            if (schema) {
              await applyTemplateFormToWord(schema, fieldValues, targetTemplate.organization);
            } else {
              const items = Object.entries(fieldValues)
                .filter(([, value]) => Boolean(value?.trim()))
                .map(([tag, value]) => ({ tag, value }));
              if (items.length > 0) await setMultipleContentControlTexts(items);
            }
          }}
          onNotify={setStatus}
        />
      )}

      {activeTaskpaneTab === "settings" && (
        <SettingsPanel
          ruleProfileId={ruleProfileId}
          onRuleProfileChange={setRuleProfileId}
          documentSettings={documentSettings}
          aiProvider={aiProvider}
          aiModel={aiModel}
          aiApiKey={aiApiKey}
          onOpenAiSettings={() => {
            void openOfficeDialog("settings_modal");
          }}
          onOpenDocSettings={() => {
            void openOfficeDialog("settings");
          }}
          onOpenWebApp={(url) => {
            if (typeof Office !== "undefined" && typeof (Office.context?.ui as any)?.openBrowserWindow === "function") {
              (Office.context.ui as any).openBrowserWindow(url);
            } else {
              window.open(url, "_blank", "noopener,noreferrer");
            }
          }}
          onExportDocx={() => {
            void handleExportTemplate();
          }}
          onNotify={setStatus}
          busy={busy}
        />
      )}

      {activeTaskpaneTab === "ai" && (
      <AiTaskpaneView
        documentSettings={documentSettings}
        activeTemplate={activeFormTemplate}
        onOpenAiSettings={() => {
          void openOfficeDialog("settings_modal");
        }}
        onOpenSmartDraft={() => {
          void openOfficeDialog("smart_draft");
        }}
        messages={chatHistory}
        busy={busy}
        onSendMessage={async (text, style, att) => {
          setChatAttachments(att ? [att] : []);
          setWritingStyle(style);
          await handleSendChat(text, att ? [att] : [], style);
          setChatAttachments([]);
        }}
        onRefineMessage={handleRefineMessage}
        onVersionChange={(text) => setAiPreview(text)}
        onQuickDraft={handleQuickDraft}
        contextualSuggestions={contextualQuickPrompts}
        onContextualSuggestion={(prompt) => handleSendChat(prompt, undefined, undefined, selection)}
        onNewConversation={handleNewChat}
        conversations={chatConversations}
        activeConversationId={activeConversationId}
        onSelectConversation={(id) => {
          setActiveConversationId(id);
          const found = chatConversations.find((c) => c.id === id);
          if (found) setChatHistory(found.messages);
        }}
        onRenameConversation={(conversation) => handleRenameConversation(conversation)}
        onApplyText={async (text) => {
          await run(async () => {
            await applyActivePageRules();
            if (selection.trim()) {
              await replaceSelection(text);
            } else {
              await insertBelowSelection(text);
            }
            setStatus("Đã áp dụng nội dung AI vào văn bản.");
          });
        }}
        onReplaceSelection={async (text) => {
          await run(async () => {
            await applyActivePageRules();
            await replaceSelection(text);
            setStatus("Đã thay thế đoạn đang chọn bằng văn bản AI.");
          });
        }}
        onInsertBelow={async (text) => {
          await run(async () => {
            await applyActivePageRules();
            await insertBelowSelection(text);
            setStatus("Đã chèn nội dung AI bên dưới vùng chọn.");
          });
        }}
        onCopyText={copyText}
        onSaveToKnowledge={async (text) => {
          try {
            const rec: KnowledgeRecord = {
              id: `k-custom-${Date.now()}`,
              category: "experience",
              scope: (documentSettings.agency.agencyAbbr as any) || "TVCI",
              title: `Kinh nghiệm AI: ${text.slice(0, 40)}...`,
              content: text,
              tags: ["ai", "kinh-nghiem"],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
            await handleSaveKnowledgeRecord(rec);
            setStatus("Đã lưu nội dung vào Kho Kiến thức nghiệp vụ.");
          } catch (err) {
            setStatus(`Lỗi lưu kiến thức: ${err instanceof Error ? err.message : String(err)}`);
          }
        }}
        onRollback={handleRollbackLastAction}
        onApplyFieldsToForm={handlePreparePendingApply}
        applyPlan={pendingApplyPlan}
        onApplyPlanActionChange={(action) => setPendingApplyAction(action)}
        onConfirmApplyPlan={handleConfirmPendingApply}
        onCancelApplyPlan={() => {
          setPendingApplyFields(null);
          setStatus("Đã hủy bản xem trước áp dụng.");
        }}
        hasSelection={Boolean(selection.trim())}
        selectionWordCount={selection.trim() ? selection.trim().split(/\s+/).length : 0}
      />
      )}

      <TemplateFormModal
        isOpen={Boolean(activeFormTemplate && activeFormSchema)}
        template={activeFormTemplate!}
        schema={activeFormSchema!}
        values={templateFormValues}
        sourceText={templateFormSource}
        suggestions={templateFormSuggestions}
        busy={busy}
        syncMessage={templateFormSyncMessage}
        relatedKnowledgeCount={relatedKnowledgeCount}
        onOpenRelatedKnowledge={() => {
          void openOfficeDialog("knowledge");
        }}
        onOpenLearnExperience={() => {
          void openOfficeDialog("learn_experience");
        }}
        onChange={handleTemplateFormChange}
        onClose={handleCloseTemplateForm}
        onInsertBlank={() => handleInsertTemplateBlank(activeFormTemplate!)}
        onInsertAndFill={() => handleInsertTemplateAndFill(activeFormTemplate!)}
        onApplyToWord={handleApplyTemplateForm}
        onSaveDraft={handleSaveDraftExplicit}
        onChangeTemplate={handleCloseTemplateForm}
        onSourceTextChange={setTemplateFormSource}
        onSuggestAi={handleSuggestTemplateForm}
        onAcceptAi={handleAcceptTemplateFormAi}
        onReviewAi={handleReviewTemplateFormAi}
        onAiValueChange={handleTemplateFormAiValueChange}
      />

      <LearnExperienceModal
        isOpen={activeModal === "learn_experience"}
        onClose={closeActiveModal}
        existingRecords={knowledgeRecords}
        onSaveRecord={handleSaveKnowledgeRecord}
        onDeleteRecord={handleDeleteKnowledgeRecord}
        onNotify={setStatus}
        aiSettings={{ provider: aiProvider, model: aiModel, apiKey: aiApiKey }}
      />
    </main>
  );
}
