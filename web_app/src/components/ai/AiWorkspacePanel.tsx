'use client';

import React, { useState, useEffect } from 'react';
import type { Editor } from '@tiptap/core';
import {
  Sparkles,
  FileText,
  SpellCheck,
  FormInput,
  Key,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Loader2,
  Check,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  AiProviderName,
  AiClientConfig,
  AdministrativeDocType,
  AdministrativeSection,
  ProofreadingResult,
  TemplateFillResult,
  DiffAnalysisResult,
  generateAiDiff,
  getEditorSelectedText,
  getEditorFullText,
  applyAiDiffToSelection,
} from '@/ai';
import {
  ALL_SCHEMAS,
  ADMINISTRATIVE_TEMPLATES,
  isOfficialTemplateVerified,
  requireVerifiedTemplate,
  renderTemplateToTiptapDoc,
  fillTemplateFieldsInDoc,
} from '@/templates';
import { DiffPreviewModal } from './DiffPreviewModal';
import { combineSelectedContext } from '@/ai/context';
import {
  getAiRuntimeConfig,
  setAiRuntimeApiKey,
  setAiRuntimeProvider,
  useAiRuntimeConfig,
} from '@/ai/runtime-config-store';
import type { ResourceEntry } from '@/memory/types';
import type { TemplateFormValues } from '@/templates/types';

export interface AiWorkspacePanelProps {
  editor?: Editor | null;
  onApplyTemplate?: (templateId: string, values: TemplateFormValues, mode: 'insert' | 'fill') => void;
  selectedContext?: string;
  selectedContextItems?: ResourceEntry[];
  onRemoveSelectedContextItem?: (fileId: string) => void;
  onSelectedContextConsumed?: () => void;
}

type AiSubsystemTab = 'drafting' | 'proofreading' | 'template_fill';
const AI_SUBSYSTEM_TABS: AiSubsystemTab[] = ['drafting', 'proofreading', 'template_fill'];
const AI_PROVIDER_LABELS: Record<AiProviderName, string> = {
  mock: 'Chế độ minh họa',
  openai: 'OpenAI',
  gemini: 'Google Gemini',
};

export const AI_DRAFT_PROMPT_PILLS = [
  { label: 'Chuẩn NĐ30', text: 'Chuẩn hóa cách trình bày và thuật ngữ hành chính theo Nghị định 30/2020/NĐ-CP; không tự thêm căn cứ pháp luật hoặc dữ kiện.' },
  { label: 'Trang trọng hơn', text: 'Hãy viết lại câu từ thật trang trọng, uy nghiêm, đúng chuẩn văn phong công vụ nhà nước.' },
  { label: 'Soát lỗi chính tả', text: 'Hãy kiểm tra và soát toàn bộ lỗi chính tả, ngữ pháp, dấu câu và thể thức văn bản.' },
  { label: 'Rút gọn súc tích', text: 'Hãy rút gọn, cô đọng nội dung nhưng giữ nguyên đầy đủ ý chính, số liệu và lập luận.' },
  { label: 'Làm rõ ý', text: 'Hãy diễn đạt rõ hơn dựa hoàn toàn trên dữ kiện đã có; không thêm căn cứ hay số liệu chưa có.' },
];

type DraftDetailKey = 'purpose' | 'audience' | 'requirements' | 'deadline' | 'evidence';
type DraftGuidance = Record<DraftDetailKey, string>;

const DRAFT_DOC_TYPE_LABELS: Record<AdministrativeDocType, string> = {
  cong_van: 'Công văn hành chính',
  quyet_dinh: 'Quyết định ban hành',
  to_trinh: 'Tờ trình phê duyệt',
  thong_bao: 'Thông báo điều hành',
  bao_cao: 'Báo cáo',
  bien_ban: 'Biên bản cuộc họp',
  ke_hoach: 'Kế hoạch công tác',
  hop_dong: 'Hợp đồng',
  thu_moi: 'Thư mời',
  don_nghi_phep: 'Đơn xin nghỉ phép',
};

const DRAFTING_GUIDANCE: Record<AdministrativeDocType, DraftGuidance> = {
  cong_van: {
    purpose: 'Công văn cần đề nghị, phản hồi hay thông báo việc gì?',
    audience: 'Đơn vị hoặc người nhận là ai?',
    requirements: 'Người nhận cần thực hiện nội dung nào?',
    deadline: 'Thời hạn phản hồi hoặc hoàn thành là khi nào?',
    evidence: 'Bạn có số liệu hoặc căn cứ đã xác nhận nào cần nêu?',
  },
  quyet_dinh: {
    purpose: 'Quyết định cần ban hành hoặc xác lập việc gì?',
    audience: 'Đơn vị hoặc cá nhân chịu trách nhiệm là ai?',
    requirements: 'Các điều khoản hoặc nhiệm vụ cần thực hiện là gì?',
    deadline: 'Thời điểm hiệu lực hoặc thời hạn thực hiện là khi nào?',
    evidence: 'Bạn có số liệu hoặc căn cứ đã xác nhận nào cần nêu?',
  },
  to_trinh: {
    purpose: 'Bạn đề nghị xem xét hoặc phê duyệt nội dung gì?',
    audience: 'Cấp hoặc đơn vị nào xem xét tờ trình?',
    requirements: 'Nội dung cần xin ý kiến hoặc phê duyệt là gì?',
    deadline: 'Khi nào cần có ý kiến hoặc quyết định?',
    evidence: 'Bạn có số liệu hoặc căn cứ đã xác nhận nào cần nêu?',
  },
  thong_bao: {
    purpose: 'Cần thông báo sự việc hoặc quyết định nào?',
    audience: 'Đơn vị hoặc người nhận thông báo là ai?',
    requirements: 'Người nhận cần biết hoặc thực hiện việc gì?',
    deadline: 'Mốc thời gian cần lưu ý là khi nào?',
    evidence: 'Bạn có số liệu hoặc căn cứ đã xác nhận nào cần nêu?',
  },
  bao_cao: {
    purpose: 'Cần báo cáo kết quả hoặc vấn đề gì?',
    audience: 'Báo cáo gửi đơn vị hoặc người nào?',
    requirements: 'Nội dung, đánh giá hoặc kiến nghị cần có là gì?',
    deadline: 'Kỳ báo cáo hoặc hạn gửi là khi nào?',
    evidence: 'Bạn có số liệu hoặc căn cứ đã xác nhận nào cần nêu?',
  },
  bien_ban: {
    purpose: 'Cuộc họp hoặc sự việc nào cần ghi nhận?',
    audience: 'Ai tham dự hoặc có trách nhiệm xác nhận?',
    requirements: 'Diễn biến, ý kiến hoặc kết luận cần ghi nhận là gì?',
    deadline: 'Thời điểm lập hoặc hạn thực hiện kết luận là khi nào?',
    evidence: 'Bạn có số liệu hoặc căn cứ đã xác nhận nào cần nêu?',
  },
  ke_hoach: {
    purpose: 'Kế hoạch hướng đến kết quả nào?',
    audience: 'Đơn vị hoặc người thực hiện là ai?',
    requirements: 'Nhiệm vụ, phối hợp hoặc sản phẩm cần hoàn thành là gì?',
    deadline: 'Tiến độ và mốc hoàn thành nào cần áp dụng?',
    evidence: 'Bạn có số liệu hoặc căn cứ đã xác nhận nào cần nêu?',
  },
  hop_dong: {
    purpose: 'Hợp đồng cần ghi nhận việc hợp tác hoặc giao dịch nào?',
    audience: 'Các bên tham gia là ai?',
    requirements: 'Quyền, nghĩa vụ hoặc sản phẩm cần ghi rõ là gì?',
    deadline: 'Thời hạn thực hiện hoặc hiệu lực là khi nào?',
    evidence: 'Bạn có số liệu hoặc căn cứ đã xác nhận nào cần nêu?',
  },
  thu_moi: {
    purpose: 'Thư mời tham dự hoạt động nào?',
    audience: 'Bạn muốn mời đơn vị hoặc người nào?',
    requirements: 'Người được mời cần chuẩn bị hoặc phản hồi điều gì?',
    deadline: 'Thời gian tổ chức hoặc hạn phản hồi là khi nào?',
    evidence: 'Bạn có số liệu hoặc căn cứ đã xác nhận nào cần nêu?',
  },
  don_nghi_phep: {
    purpose: 'Bạn xin nghỉ vì lý do nào?',
    audience: 'Đơn gửi người hoặc đơn vị nào?',
    requirements: 'Bạn cần bàn giao hoặc đề xuất việc gì?',
    deadline: 'Thời gian xin nghỉ từ ngày nào đến ngày nào?',
    evidence: 'Bạn có thông tin đã xác nhận nào cần nêu?',
  },
};

const DRAFT_DETAIL_FIELDS: Array<{ key: DraftDetailKey; label: string; testId: string }> = [
  { key: 'purpose', label: 'Mục đích', testId: 'draft-detail-purpose' },
  { key: 'audience', label: 'Đối tượng', testId: 'draft-detail-audience' },
  { key: 'requirements', label: 'Yêu cầu thực hiện', testId: 'draft-detail-requirements' },
  { key: 'deadline', label: 'Thời hạn', testId: 'draft-detail-deadline' },
  { key: 'evidence', label: 'Số liệu/căn cứ do bạn cung cấp', testId: 'draft-detail-evidence' },
];

export function AiWorkspacePanel({ editor, onApplyTemplate, selectedContext, selectedContextItems = [], onRemoveSelectedContextItem, onSelectedContextConsumed }: AiWorkspacePanelProps) {
  // Active Subsystem Tab
  const [subTab, setSubTab] = useState<AiSubsystemTab>('drafting');
  const handleSubTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, tab: AiSubsystemTab) => {
    let nextIndex = AI_SUBSYSTEM_TABS.indexOf(tab);

    if (event.key === 'ArrowRight') nextIndex = (nextIndex + 1) % AI_SUBSYSTEM_TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (nextIndex - 1 + AI_SUBSYSTEM_TABS.length) % AI_SUBSYSTEM_TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = AI_SUBSYSTEM_TABS.length - 1;
    else return;

    event.preventDefault();
    const nextTab = AI_SUBSYSTEM_TABS[nextIndex];
    setSubTab(nextTab);
    setErrorMessage(null);
    document.getElementById(`ai-tab-${nextTab}`)?.focus();
  };

  // Settings State (shares real provider & in-memory API key with drafting wizard)
  const runtimeConfig = useAiRuntimeConfig();
  const [provider, setProvider] = useState<AiProviderName>('mock');
  const apiKey = provider === 'mock' ? '' : runtimeConfig.apiKey;
  const setApiKey = (nextKey: string) => {
    setAiRuntimeApiKey(nextKey);
  };
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const normalizedApiKey = apiKey.trim();
  const hasConfiguredRealProvider = provider !== 'mock'
    && normalizedApiKey !== ''
    && normalizedApiKey !== 'mock'
    && !normalizedApiKey.startsWith('sk-mock')
    && !normalizedApiKey.startsWith('AIzaSyMock');
  const canRunAi = provider === 'mock' || hasConfiguredRealProvider;

  // Common UI State
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [templateFillSuccessMsg, setTemplateFillSuccessMsg] = useState<string | null>(null);

  // Diff Modal State
  const [activeDiff, setActiveDiff] = useState<DiffAnalysisResult | null>(null);
  const [isDiffModalOpen, setIsDiffModalOpen] = useState<boolean>(false);
  const [diffTitle, setDiffTitle] = useState<string>('Xem trước khác biệt');
  const [diffContext, setDiffContext] = useState<{
    source: 'drafting' | 'proofreading';
    isFullDocument: boolean;
    range?: { from: number; to: number } | null;
  }>({ source: 'drafting', isFullDocument: false });

  // --- 1. DRAFTING STATE ---
  const [docType, setDocType] = useState<AdministrativeDocType>('cong_van');
  const [section, setSection] = useState<AdministrativeSection>('noi_dung');
  const [draftPrompt, setDraftPrompt] = useState<string>('');
  const [draftContext, setDraftContext] = useState<string>('');
  const [draftDetails, setDraftDetails] = useState<Record<DraftDetailKey, string>>({
    purpose: '',
    audience: '',
    requirements: '',
    deadline: '',
    evidence: '',
  });

  // --- 2. PROOFREADING STATE ---
  const [proofreadText, setProofreadText] = useState<string>('');
  const [proofreadResult, setProofreadResult] = useState<ProofreadingResult | null>(null);
  const [proofreadResultProvider, setProofreadResultProvider] = useState<AiProviderName | null>(null);
  const [proofreadRange, setProofreadRange] = useState<{ from: number; to: number } | null>(null);

  // --- 3. TEMPLATE FILL STATE ---
  const [selectedSchemaId, setSelectedSchemaId] = useState<string>('cong_van');
  const [templateOrgFilter, setTemplateOrgFilter] = useState<'all' | 'TVCI' | 'IEMM' | 'TKV' | 'DANG'>('all');
  const canApplySelectedTemplate = ADMINISTRATIVE_TEMPLATES.some(
    (template) => template.schemaId === selectedSchemaId && isOfficialTemplateVerified(template)
  );
  const filteredSchemas = ALL_SCHEMAS.filter((schema) => {
    if (templateOrgFilter === 'all') return true;
    const matchingTemplate = ADMINISTRATIVE_TEMPLATES.find((t) => t.schemaId === schema.id);
    return matchingTemplate?.organization === templateOrgFilter;
  });
  const [userNotes, setUserNotes] = useState<string>('');
  const [templateFillResult, setTemplateFillResult] = useState<TemplateFillResult | null>(null);
  const [templateFillResultProvider, setTemplateFillResultProvider] = useState<AiProviderName | null>(null);

  // Load the saved provider and remove any legacy API key without restoring it.
  useEffect(() => {
    try {
      localStorage.removeItem('tvci_ai_key');
    } catch {
      // LocalStorage not available
    }
    try {
      const savedProvider = localStorage.getItem('tvci_ai_provider') as AiProviderName;
      if (savedProvider) {
        setProvider(savedProvider);
        if (savedProvider === 'openai' || savedProvider === 'gemini') {
          setAiRuntimeProvider(savedProvider);
        }
      }
    } catch {
      // LocalStorage not available
    }
  }, []);

  const handleSaveSettings = () => {
    try {
      localStorage.setItem('tvci_ai_provider', provider);
    } catch {
      // Ignore
    }
    if (provider === 'openai' || provider === 'gemini') {
      setAiRuntimeProvider(provider);
    }
    setShowSettings(false);
  };

  const getClientConfig = (): AiClientConfig => ({
    provider,
    apiKey: apiKey.trim() || 'mock',
    ...(provider !== 'mock' && getAiRuntimeConfig().model ? { model: getAiRuntimeConfig().model } : {}),
  });

  // --- DRAFTING SUBMISSION ---
  const handleRunDrafting = async () => {
    setErrorMessage(null);
    if (!draftPrompt.trim()) {
      setErrorMessage('Vui lòng nhập yêu cầu nội dung cần soạn thảo.');
      return;
    }

    // Capture current editor selection before async request so cursor movement cannot shift diff target
    const capturedSelectedText = editor ? getEditorSelectedText(editor) : '';
    const capturedSelection = editor?.state?.selection
      ? { from: editor.state.selection.from, to: editor.state.selection.to }
      : { from: 0, to: 0 };
    const hasSelection = capturedSelection.from !== capturedSelection.to;

    setLoading(true);
    try {
      const labeledDraftDetails = DRAFT_DETAIL_FIELDS
        .map(({ key, label }) => `${label}: ${draftDetails[key].trim() || 'Chưa cung cấp'}`)
        .join('\n');
      const userDraftContext = [
        `Thông tin bổ sung cho ${DRAFT_DOC_TYPE_LABELS[docType]}:`,
        labeledDraftDetails,
        'Chỉ dùng căn cứ, số liệu và tên riêng do người dùng cung cấp hoặc có trong tài liệu đã chọn. Không tự tạo căn cứ, số liệu hoặc tên riêng; nếu thiếu, ghi rõ cần bổ sung.',
        capturedSelectedText.trim() ? `Đoạn văn bản đang chọn trong tài liệu:\n${capturedSelectedText.trim()}` : '',
        draftContext.trim() ? `Bối cảnh bổ sung do người dùng cung cấp:\n${draftContext.trim()}` : '',
      ].filter(Boolean).join('\n\n');
      const res = await fetch('/api/ai/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          docType,
          section,
          userPrompt: draftPrompt,
          context: combineSelectedContext(userDraftContext, selectedContext),
          config: getClientConfig(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Soạn thảo thất bại');
      }

      if (selectedContext) onSelectedContextConsumed?.();

      const diff = generateAiDiff(capturedSelectedText, data.content);
      setActiveDiff(diff);
      setDiffContext({
        source: 'drafting',
        isFullDocument: false,
        range: hasSelection ? capturedSelection : null,
      });
      setDiffTitle(`${provider === 'mock' ? 'Chế độ minh họa · ' : ''}Xem trước soạn thảo: ${DRAFT_DOC_TYPE_LABELS[docType]}`);
      setIsDiffModalOpen(true);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Lỗi kết nối dịch vụ AI');
    } finally {
      setLoading(false);
    }
  };

  // --- PROOFREADING SUBMISSION ---
  const handleGrabEditorSelection = () => {
    if (!editor) return;
    const selected = getEditorSelectedText(editor);
    if (selected) {
      setProofreadText(selected);
      const { from, to } = editor.state?.selection || { from: 0, to: 0 };
      setProofreadRange({ from, to });
    } else {
      const full = getEditorFullText(editor);
      setProofreadText(full);
      setProofreadRange(null);
    }
  };

  const handleRunProofreading = async () => {
    setErrorMessage(null);
    if (!proofreadText.trim()) {
      setErrorMessage('Vui lòng nhập hoặc lấy văn bản cần soát lỗi.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/ai/proofread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: proofreadText,
          context: selectedContext,
          config: getClientConfig(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Soát lỗi thất bại');
      }

      if (selectedContext) onSelectedContextConsumed?.();
      setProofreadResult(data);
      setProofreadResultProvider(provider);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Lỗi kết nối dịch vụ soát lỗi AI');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenProofreadDiff = () => {
    if (!proofreadResult) return;
    const diff = generateAiDiff(proofreadText, proofreadResult.revisedText);
    setActiveDiff(diff);
    setDiffContext({
      source: 'proofreading',
      isFullDocument: !proofreadRange,
      range: proofreadRange,
    });
    setDiffTitle(`${proofreadResultProvider === 'mock' ? 'Chế độ minh họa · ' : ''}Xem trước chuẩn hóa & Soát lỗi câu từ`);
    setIsDiffModalOpen(true);
  };

  // --- TEMPLATE FILL SUBMISSION ---
  const handleRunTemplateFill = async () => {
    setErrorMessage(null);
    setTemplateFillSuccessMsg(null);
    if (!userNotes.trim()) {
      setErrorMessage('Vui lòng nhập ghi chú hoặc nội dung thô để trích xuất.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/ai/template-fill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schemaId: selectedSchemaId,
          userNotes: combineSelectedContext(userNotes, selectedContext) || userNotes,
          config: getClientConfig(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Trích xuất biểu mẫu thất bại');
      }

      if (selectedContext) onSelectedContextConsumed?.();
      setTemplateFillResult(data);
      setTemplateFillResultProvider(provider);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Lỗi kết nối dịch vụ trích xuất mẫu AI');
    } finally {
      setLoading(false);
    }
  };

  // Callback when user accepts diff in modal
  const handleApplyDiffToEditor = (acceptedText: string) => {
    if (editor) {
      applyAiDiffToSelection(editor, acceptedText, {
        isFullDocument: diffContext.isFullDocument,
        range: diffContext.range || undefined,
      });
    }
  };

  // Action: Apply extracted template fields to editor
  const handleApplyTemplateFill = () => {
    if (!editor || !templateFillResult) {
      if (!editor) setErrorMessage('Không tìm thấy trình soạn thảo văn bản.');
      return;
    }
    setErrorMessage(null);
    setTemplateFillSuccessMsg(null);

    try {
      requireVerifiedTemplate(selectedSchemaId);
      const { doc, report } = fillTemplateFieldsInDoc(editor.getJSON(), templateFillResult.fields);
      if (report.replacedPlaceholders > 0 || report.updatedFields.length > 0) {
        editor.commands?.setContent(doc, { emitUpdate: false });
        setTemplateFillSuccessMsg(`Đã cập nhật ${report.updatedFields.length} trường vào tài liệu!`);
      } else {
        setErrorMessage('Không tìm thấy trường phù hợp trong tài liệu hiện tại. Nội dung không bị thay đổi. Nếu muốn thay toàn bộ văn bản, hãy chọn “Chèn mới toàn bộ biểu mẫu”.');
        return;
      }
      if (onApplyTemplate) {
        onApplyTemplate(selectedSchemaId, templateFillResult.fields, 'fill');
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Lỗi áp dụng biểu mẫu vào tài liệu');
    }
  };

  // Action: Insert full newly rendered template doc
  const handleInsertFullTemplateDoc = () => {
    if (!editor || !templateFillResult) {
      if (!editor) setErrorMessage('Không tìm thấy trình soạn thảo văn bản.');
      return;
    }

    try {
      requireVerifiedTemplate(selectedSchemaId);
      if (
        typeof editor.getText === 'function'
        && editor.getText().trim()
        && !window.confirm('Tài liệu hiện tại có nội dung. Chèn mới toàn bộ biểu mẫu sẽ thay thế toàn bộ nội dung hiện có, bao gồm nội dung chưa lưu. Bạn có muốn tiếp tục không?')
      ) {
        return;
      }

      setErrorMessage(null);
      setTemplateFillSuccessMsg(null);
      const fullDoc = renderTemplateToTiptapDoc(selectedSchemaId, templateFillResult.fields);
      if (editor.commands?.setContent) {
        editor.commands.setContent(fullDoc, { emitUpdate: true });
        setTemplateFillSuccessMsg('Đã chèn toàn bộ biểu mẫu mới vào tài liệu!');
      }
      if (onApplyTemplate) {
        onApplyTemplate(selectedSchemaId, templateFillResult.fields, 'insert');
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Lỗi chèn biểu mẫu vào tài liệu');
    }
  };

  const missingDraftDetailLabels = DRAFT_DETAIL_FIELDS
    .filter(({ key }) => !draftDetails[key].trim())
    .map(({ label }) => label);

  return (
    <div className="min-w-0 space-y-4 break-words text-xs" data-testid="ai-workspace-panel">
      {/* Header with Title and Settings Trigger */}
      <div className="flex min-w-0 items-start justify-between gap-2">
        <div className="min-w-0 flex-1 break-words font-semibold text-slate-700 uppercase tracking-wider flex items-start gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-primary-600" />
          AI Trợ lý văn phòng
        </div>
        <button
          onClick={() => setShowSettings(!showSettings)}
          aria-label="Cấu hình AI"
          aria-expanded={showSettings}
          aria-controls={showSettings ? 'ai-settings-panel' : undefined}
          className="p-1 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-100 flex items-center gap-1 text-[11px]"
          title="Cấu hình nhà cung cấp AI"
        >
          <Key className="w-3 h-3 text-slate-400" />
          <span>{AI_PROVIDER_LABELS[provider]}</span>
          {showSettings ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      </div>

      <div
        role="status"
        aria-live="polite"
        data-testid="ai-provider-status"
        className={`rounded-md border px-2.5 py-2 text-[10px] leading-relaxed ${
          provider === 'mock'
            ? 'border-amber-200 bg-amber-50 text-amber-900'
            : hasConfiguredRealProvider
              ? 'border-slate-200 bg-slate-50 text-slate-700'
              : 'border-rose-200 bg-rose-50 text-rose-900'
        }`}
      >
        {provider === 'mock' ? (
          <><strong>Chế độ minh họa (không gọi AI thực).</strong> Kết quả được mô phỏng, không xác nhận độ chính xác.</>
        ) : hasConfiguredRealProvider ? (
          <><strong>{AI_PROVIDER_LABELS[provider]} đã cấu hình.</strong> Yêu cầu AI được gửi qua máy chủ ứng dụng.</>
        ) : (
          <><strong>{AI_PROVIDER_LABELS[provider]} · Chưa cấu hình.</strong> Nhập khóa API để bật các chức năng AI.</>
        )}
      </div>

      {selectedContextItems.length > 0 && <section aria-label="Ngữ cảnh AI đã chọn" data-testid="selected-ai-context" className="space-y-2 rounded-lg border border-indigo-200 bg-indigo-50/70 p-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 break-words text-[11px] font-semibold text-indigo-950">Ngữ cảnh AI đã chọn ({selectedContextItems.length})</p>
          <span className="shrink-0 text-[10px] text-indigo-700">Chỉ gửi trong yêu cầu AI</span>
        </div>
        <ul className="space-y-1">
          {selectedContextItems.map((item) => <li key={item.fileId} className="flex min-w-0 items-center justify-between gap-2 rounded border border-indigo-100 bg-white px-2 py-1.5">
            <span className="min-w-0 break-words text-[11px] text-slate-800">{item.category === 'references' ? 'Tham khảo' : 'Tri thức'}: {item.title}</span>
            <button type="button" aria-label={`Bỏ ${item.title} khỏi ngữ cảnh AI`} onClick={() => onRemoveSelectedContextItem?.(item.fileId)} className="shrink-0 rounded px-1.5 py-1 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">Bỏ chọn</button>
          </li>)}
        </ul>
      </section>}

      {/* Settings Drawer */}
      {showSettings && (
        <div id="ai-settings-panel" className="min-w-0 break-words p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2.5 animate-in fade-in-50">
          <div className="font-medium text-slate-700">Cấu hình kết nối AI</div>
          <div className="space-y-1">
            <label htmlFor="ai-provider-select" className="text-[11px] text-slate-500">Nhà cung cấp AI:</label>
            <select
              id="ai-provider-select"
              value={provider}
              onChange={(e) => {
                const next = e.target.value as AiProviderName;
                setProvider(next);
                if (next === 'openai' || next === 'gemini') {
                  setAiRuntimeProvider(next);
                }
              }}
              className="w-full px-2 py-1 text-xs rounded border border-slate-300 bg-white"
            >
              <option value="mock">Chế độ minh họa (không gọi AI thực)</option>
              <option value="openai">OpenAI (AI thực)</option>
              <option value="gemini">Google Gemini (AI thực)</option>
            </select>
          </div>

          {provider !== 'mock' && (
            <div className="space-y-1">
              <label htmlFor="ai-api-key" className="text-[11px] text-slate-500">API key:</label>
              <input
                id="ai-api-key"
                type="password"
                placeholder={provider === 'openai' ? 'sk-...' : 'AIzaSy...'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full px-2 py-1 text-xs rounded border border-slate-300 bg-white"
              />
              <p className="text-[10px] leading-relaxed text-slate-500">
                Khóa chỉ được giữ trong bộ nhớ React khi panel/trang đang mở và không lưu lâu dài trên trình duyệt hay trong cơ sở dữ liệu máy chủ. Mỗi yêu cầu AI được gửi qua máy chủ ứng dụng từ endpoint web hiện có; khóa được chuyển tạm tới nhà cung cấp AI để xử lý. Ô nhập che khóa.
              </p>
            </div>
          )}

          <Button size="sm" variant="primary" onClick={handleSaveSettings} className="w-full py-1 h-7">
            Lưu cấu hình
          </Button>
        </div>
      )}

      {/* 3 Subsystem Tabs */}
      <div role="tablist" aria-label="Chức năng AI" className="grid min-w-0 grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg">
        <button
          id="ai-tab-drafting"
          type="button"
          role="tab"
          aria-selected={subTab === 'drafting'}
          aria-controls="ai-workspace-tabpanel"
          tabIndex={subTab === 'drafting' ? 0 : -1}
          onKeyDown={(event) => handleSubTabKeyDown(event, 'drafting')}
          onClick={() => {
            setSubTab('drafting');
            setErrorMessage(null);
          }}
          className={`min-w-0 px-1 py-1.5 rounded text-[10px] leading-tight font-medium flex items-center justify-center gap-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
            subTab === 'drafting'
              ? 'bg-white text-primary-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
          data-testid="tab-ai-drafting"
        >
          <FileText className="w-3.5 h-3.5" />
          Soạn thảo
        </button>
        <button
          id="ai-tab-proofreading"
          type="button"
          role="tab"
          aria-selected={subTab === 'proofreading'}
          aria-controls="ai-workspace-tabpanel"
          tabIndex={subTab === 'proofreading' ? 0 : -1}
          onKeyDown={(event) => handleSubTabKeyDown(event, 'proofreading')}
          onClick={() => {
            setSubTab('proofreading');
            setErrorMessage(null);
          }}
          className={`min-w-0 px-1 py-1.5 rounded text-[10px] leading-tight font-medium flex items-center justify-center gap-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
            subTab === 'proofreading'
              ? 'bg-white text-primary-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
          data-testid="tab-ai-proofreading"
        >
          <SpellCheck className="w-3.5 h-3.5" />
          Soát lỗi
        </button>
        <button
          id="ai-tab-template_fill"
          type="button"
          role="tab"
          aria-selected={subTab === 'template_fill'}
          aria-controls="ai-workspace-tabpanel"
          tabIndex={subTab === 'template_fill' ? 0 : -1}
          onKeyDown={(event) => handleSubTabKeyDown(event, 'template_fill')}
          onClick={() => {
            setSubTab('template_fill');
            setErrorMessage(null);
          }}
          className={`min-w-0 px-1 py-1.5 rounded text-[10px] leading-tight font-medium flex items-center justify-center gap-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
            subTab === 'template_fill'
              ? 'bg-white text-primary-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
          data-testid="tab-ai-template-fill"
        >
          <FormInput className="w-3.5 h-3.5" />
          Điền mẫu
        </button>
      </div>

      <div
        id="ai-workspace-tabpanel"
        role="tabpanel"
        aria-labelledby={`ai-tab-${subTab}`}
        tabIndex={0}
        className="min-w-0 break-words focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      >
      {/* Error Banner */}
      {errorMessage && (
        <div className="min-w-0 break-words p-2.5 rounded bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <div className="min-w-0 break-words leading-tight">{errorMessage}</div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 1. DRAFTING TAB                                                     */}
      {/* =================================================================== */}
      {subTab === 'drafting' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label htmlFor="ai-draft-doc-type" className="text-[11px] font-medium text-slate-600">Loại văn bản</label>
              <select
                id="ai-draft-doc-type"
                value={docType}
                onChange={(e) => setDocType(e.target.value as AdministrativeDocType)}
                className="h-8 w-full truncate px-2 rounded border border-slate-300 bg-white text-xs"
              >
                <option value="cong_van">Công văn hành chính</option>
                <option value="quyet_dinh">Quyết định ban hành</option>
                <option value="to_trinh">Tờ trình phê duyệt</option>
                <option value="thong_bao">Thông báo điều hành</option>
                <option value="bao_cao">Báo cáo định kỳ / chuyên đề</option>
                <option value="bien_ban">Biên bản cuộc họp</option>
                <option value="ke_hoach">Kế hoạch công tác</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="ai-draft-section" className="text-[11px] font-medium text-slate-600">Phần cần soạn</label>
              <select
                id="ai-draft-section"
                value={section}
                onChange={(e) => setSection(e.target.value as AdministrativeSection)}
                className="h-8 w-full truncate px-2 rounded border border-slate-300 bg-white text-xs"
              >
                <option value="noi_dung">Nội dung chính</option>
                <option value="mo_dau">Mở đầu / Kính gửi</option>
                <option value="can_cu">Căn cứ ban hành</option>
                <option value="dieu_khoan">Điều khoản quyết định</option>
                <option value="ket_luan">Kết luận / Kiến nghị</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="ai-draft-prompt" className="text-[11px] font-medium text-slate-600">
              Yêu cầu soạn thảo:
            </label>
            <textarea
              id="ai-draft-prompt"
              rows={3}
              placeholder="Ví dụ: Viết lại đoạn đang chọn cho súc tích, đúng văn phong công văn..."
              value={draftPrompt}
              onChange={(e) => setDraftPrompt(e.target.value)}
              className="w-full px-2.5 py-2 rounded border border-slate-300 text-xs focus:ring-1 focus:ring-primary-500 focus:outline-none"
              data-testid="input-draft-prompt"
            />
            <div className="flex flex-wrap gap-1 pt-0.5" data-testid="draft-prompt-pills">
              {AI_DRAFT_PROMPT_PILLS.map((pill) => (
                <button
                  key={pill.label}
                  type="button"
                  onClick={() => setDraftPrompt((prev) => (prev.trim() ? `${prev.trim()}\n${pill.text}` : pill.text))}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700 hover:bg-slate-100 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary-500 transition-colors cursor-pointer"
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          <Button
            size="sm"
            variant="primary"
            onClick={handleRunDrafting}
            disabled={loading || !canRunAi}
            className="w-full py-2 gap-1.5 font-semibold"
            data-testid="btn-run-drafting"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Đang soạn thảo...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                Soạn thảo &amp; Xem khác biệt
              </>
            )}
          </Button>

          <details className="min-w-0 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <summary className="flex cursor-pointer items-center justify-between gap-2 text-[11px] font-semibold text-slate-700 select-none">
              <span id="draft-details-heading">Gợi ý bổ sung theo loại văn bản (tùy chọn)</span>
              <span className="text-[11px] font-normal text-slate-500">
                {DRAFT_DETAIL_FIELDS.length - missingDraftDetailLabels.length}/{DRAFT_DETAIL_FIELDS.length}
              </span>
            </summary>

            <div className="mt-2.5 min-w-0 space-y-2 border-t border-slate-200/80 pt-2">
              <p className="text-[11px] text-slate-500">{DRAFT_DOC_TYPE_LABELS[docType]}</p>
              {DRAFT_DETAIL_FIELDS.map(({ key, label, testId }) => {
                const inputId = `draft-detail-${key}`;
                const statusId = `${inputId}-status`;
                const questionId = `${inputId}-question`;
                const hasValue = Boolean(draftDetails[key].trim());

                return (
                  <div key={key} className="min-w-0 space-y-1">
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <label htmlFor={inputId} className="min-w-0 break-words text-[11px] font-medium text-slate-700">
                        {label}
                      </label>
                      <span id={statusId} className={`shrink-0 text-[11px] ${hasValue ? 'text-emerald-700' : 'text-slate-500'}`}>
                        {hasValue ? 'Đã bổ sung' : 'Chưa cung cấp'}
                      </span>
                    </div>
                    <p id={questionId} className="break-words text-[11px] leading-snug text-slate-500">
                      {DRAFTING_GUIDANCE[docType][key]}
                    </p>
                    <textarea
                      id={inputId}
                      rows={key === 'evidence' ? 2 : 1}
                      value={draftDetails[key]}
                      onChange={(event) => setDraftDetails((current) => ({ ...current, [key]: event.target.value }))}
                      aria-describedby={`${questionId} ${statusId}`}
                      placeholder="Nhập nếu đã có thông tin"
                      className="w-full min-w-0 rounded border border-slate-300 bg-white px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary-500"
                      data-testid={testId}
                    />
                  </div>
                );
              })}

              <p aria-live="polite" className="break-words text-[11px] text-slate-500">
                {missingDraftDetailLabels.length > 0
                  ? `Chưa có dữ liệu (tùy chọn): ${missingDraftDetailLabels.join(', ')}`
                  : 'Đã nhập các đầu mục gợi ý; các trường này vẫn không bắt buộc.'}
              </p>

              <div className="space-y-1 pt-1">
                <label htmlFor="ai-draft-context" className="text-[11px] font-medium text-slate-600">
                  Thông tin khác (tùy chọn):
                </label>
                <textarea
                  id="ai-draft-context"
                  rows={2}
                  placeholder="Thông tin liên quan khác do bạn cung cấp..."
                  value={draftContext}
                  onChange={(e) => setDraftContext(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs focus:ring-1 focus:ring-primary-500 focus:outline-none"
                />
              </div>
            </div>
          </details>
        </div>
      )}

      {/* =================================================================== */}
      {/* 2. PROOFREADING TAB                                                 */}
      {/* =================================================================== */}
      {subTab === 'proofreading' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label htmlFor="ai-proofread-text" className="text-[11px] font-medium text-slate-600">
              Văn bản cần kiểm tra:
            </label>
            <button
              type="button"
              onClick={handleGrabEditorSelection}
              className="text-[11px] text-primary-600 hover:text-primary-800 font-semibold cursor-pointer"
            >
              Lấy từ tài liệu
            </button>
          </div>

          <textarea
            id="ai-proofread-text"
            rows={4}
            placeholder="Dán đoạn văn bản cần soát chính tả, ngữ pháp hoặc văn phong hành chính..."
            value={proofreadText}
            onChange={(e) => setProofreadText(e.target.value)}
            className="w-full px-2.5 py-2 rounded border border-slate-300 text-xs focus:ring-1 focus:ring-primary-500 focus:outline-none"
            data-testid="input-proofread-text"
          />

          <Button
            size="sm"
            variant="primary"
            onClick={handleRunProofreading}
            disabled={loading || !canRunAi}
            className="w-full py-2 gap-1.5 font-semibold"
            data-testid="btn-run-proofread"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Đang soát lỗi...
              </>
            ) : (
              <>
                <SpellCheck className="w-3.5 h-3.5" />
                Soát lỗi văn bản
              </>
            )}
          </Button>

          {/* Proofread Results Section */}
          {proofreadResult && (
            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700 text-xs">
                  Phát hiện ({proofreadResult.issues.length} lỗi)
                </span>
                {proofreadResult.issues.length > 0 && (
                  <Button
                    size="sm"
                    variant="action"
                    onClick={handleOpenProofreadDiff}
                    className="h-7 px-2 text-xs gap-1"
                  >
                    So sánh &amp; Áp dụng
                  </Button>
                )}
              </div>

              {proofreadResult.issues.length === 0 ? (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>{proofreadResultProvider === 'mock'
                    ? 'Kết quả mô phỏng: không có đề xuất lỗi; chưa thể kết luận văn bản chuẩn xác.'
                    : 'Không có đề xuất lỗi trong lượt soát này. Bạn vẫn nên tự kiểm tra nội dung.'}</span>
                </div>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {proofreadResult.issues.map((issue, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded border border-slate-200 bg-slate-50/70 space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase bg-primary-100 text-primary-800">
                          {issue.category}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {issue.position !== undefined ? `vị trí ${issue.position}` : ''}
                        </span>
                      </div>
                      <div className="text-xs">
                        <span className="text-rose-700 line-through mr-1.5">{issue.original}</span>
                        <ArrowRight className="w-3 h-3 inline text-slate-400 mr-1.5" />
                        <span className="text-emerald-700 font-semibold">{issue.replacement}</span>
                      </div>
                      {issue.explanation && (
                        <p className="text-[11px] text-slate-500 italic">{issue.explanation}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* 3. TEMPLATE FILL TAB                                                */}
      {/* =================================================================== */}
      {subTab === 'template_fill' && (
        <div className="space-y-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-1">
              <label htmlFor="ai-template-schema" className="text-[11px] font-medium text-slate-600">
                Biểu mẫu đích:
              </label>
              <div className="flex items-center gap-1 text-[11px]">
                {(['all', 'TVCI', 'IEMM', 'TKV', 'DANG'] as const).map((org) => (
                  <button
                    key={org}
                    type="button"
                    onClick={() => setTemplateOrgFilter(org)}
                    className={`px-1.5 py-0.5 rounded font-semibold transition-colors cursor-pointer ${
                      templateOrgFilter === org
                        ? 'bg-primary-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {org === 'all' ? 'Tất cả' : org === 'DANG' ? 'Đảng' : org}
                  </button>
                ))}
              </div>
            </div>
            <select
              id="ai-template-schema"
              value={selectedSchemaId}
              onChange={(e) => setSelectedSchemaId(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs"
              data-testid="select-template-schema"
            >
              {filteredSchemas.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="ai-template-notes" className="text-[11px] font-medium text-slate-600">
              Ghi chú thô / Dữ liệu cần trích:
            </label>
            <textarea
              id="ai-template-notes"
              rows={4}
              placeholder="Dán nội dung yêu cầu, email trao đổi hoặc tóm tắt công việc..."
              value={userNotes}
              onChange={(e) => setUserNotes(e.target.value)}
              className="w-full px-2.5 py-2 rounded border border-slate-300 text-xs focus:ring-1 focus:ring-primary-500 focus:outline-none"
              data-testid="input-template-notes"
            />
          </div>

          <Button
            size="sm"
            variant="primary"
            onClick={handleRunTemplateFill}
            disabled={loading || !canRunAi}
            className="w-full py-2 gap-1.5 font-semibold"
            data-testid="btn-run-template-fill"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Đang trích xuất dữ liệu...
              </>
            ) : (
              <>
                <FormInput className="w-3.5 h-3.5" />
                Trích xuất &amp; Điền mẫu
              </>
            )}
          </Button>

          {/* Template Fill Results */}
          {templateFillResult && (
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-700 text-xs">
                  Kết quả trích xuất ({Object.keys(templateFillResult.fields).length} trường)
                </span>
                <span className="px-1.5 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                  {templateFillResultProvider === 'mock' ? 'Minh họa · Cần kiểm tra' : 'Cần kiểm tra lại'}
                </span>
              </div>

              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {Object.entries(templateFillResult.fields).map(([tag, val]) => (
                  <div key={tag} className="p-2 rounded border border-slate-200 bg-slate-50/70">
                    <span className="text-[11px] font-semibold text-slate-500">{tag}:</span>
                    <div className="text-xs text-slate-800 font-medium">
                      {Array.isArray(val) ? val.join(', ') : String(val)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Action Buttons to Inject/Apply Fields into Editor */}
              <div className="pt-2 flex flex-col gap-2">
                {!canApplySelectedTemplate && (
                  <p role="status" data-testid="unverified-template-apply-blocked" className="text-[11px] text-amber-800">
                    Chưa có biểu mẫu chuẩn được xác minh cho loại văn bản này; thao tác áp dụng đang khóa.
                  </p>
                )}
                <Button
                  size="sm"
                  variant="primary"
                  onClick={handleApplyTemplateFill}
                  disabled={!canApplySelectedTemplate}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 font-medium shadow-sm"
                  data-testid="btn-apply-template-fill"
                >
                  <Check className="w-3.5 h-3.5" />
                  Áp dụng vào tài liệu
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleInsertFullTemplateDoc}
                  disabled={!canApplySelectedTemplate}
                  className="w-full py-1.5 text-xs text-slate-700 hover:bg-slate-50 gap-1.5 border-slate-300"
                  data-testid="btn-insert-full-template"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  Chèn mới toàn bộ biểu mẫu
                </Button>
              </div>

              {templateFillSuccessMsg && (
                <div className="p-2 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] flex items-center gap-1.5" data-testid="template-fill-success-msg">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{templateFillSuccessMsg}</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
      </div>

      {/* Visual Diff Preview Modal */}
      <DiffPreviewModal
        isOpen={isDiffModalOpen}
        diff={activeDiff}
        title={diffTitle}
        onClose={() => setIsDiffModalOpen(false)}
        onApply={handleApplyDiffToEditor}
      />
    </div>
  );
}
