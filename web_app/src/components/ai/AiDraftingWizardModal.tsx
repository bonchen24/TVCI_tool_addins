'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  ExternalLink,
  History,
  LoaderCircle,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { VietnameseDatePicker } from '@/components/ui/VietnameseDatePicker';
import { getCatalogOptionsForField } from '@/templates/administrative-catalogs';
import {
  getTemplateById,
  isOfficialTemplateVerified,
  searchTemplates,
} from '@/templates/catalog';
import { getFormSchema } from '@/templates/form-schema';
import type { TemplateCategory, TemplateField, TemplateFormValues, TemplateOrganization } from '@/templates/types';
import {
  AI_DRAFTING_STYLES,
  AI_PROVIDER_MODELS,
  buildDraftingWizardRequest,
  createInitialDraftFields,
  getDefaultModelForProvider,
  type AiDraftingStyle,
  type AiModelOption,
  type RealAiProviderName,
} from '@/ai/drafting-wizard';

export interface DraftingWizardResult {
  templateId: string;
  fields: TemplateFormValues;
  body: string;
}

interface WizardState {
  step: 1 | 2 | 3 | 4 | 5;
  templateId: string;
  fieldsTemplateId: string;
  fields: Record<string, string>;
  sourceText: string;
  style: AiDraftingStyle;
  customStyle: string;
  provider: RealAiProviderName;
  model: string;
  apiKey: string;
  body: string;
  candidate: string;
  history: string[];
  instruction: string;
  loading: boolean;
  error: string | null;
  usedAiForInitial: boolean;
}

const SESSION_STORAGE_KEY = 'tvci_ai_drafting_wizard_session';

const EMPTY_STATE: WizardState = {
  step: 1,
  templateId: '',
  fieldsTemplateId: '',
  fields: {},
  sourceText: '',
  style: 'formal',
  customStyle: '',
  provider: 'openai',
  model: 'gpt-4o-mini',
  apiKey: '',
  body: '',
  candidate: '',
  history: [],
  instruction: '',
  loading: false,
  error: null,
  usedAiForInitial: false,
};

const STEP_TITLES = [
  'Chọn biểu mẫu',
  'Nhập nội dung',
  'AI soạn thảo',
  'Hiệu chỉnh',
  'Xác nhận A4',
];

const ORG_FILTERS: Array<{ id: TemplateOrganization | 'all'; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'TVCI', label: 'TVCI' },
  { id: 'IEMM', label: 'Viện IEMM' },
  { id: 'TKV', label: 'Tập đoàn TKV' },
  { id: 'DANG', label: 'Đảng' },
];

const CATEGORY_FILTERS: Array<{ id: TemplateCategory | 'all'; label: string }> = [
  { id: 'all', label: 'Tất cả loại văn bản' },
  { id: 'cong_van', label: 'Công văn' },
  { id: 'quyet_dinh', label: 'Quyết định' },
  { id: 'to_trinh', label: 'Tờ trình' },
  { id: 'thong_bao', label: 'Thông báo' },
  { id: 'bieu_mau_noi_bo', label: 'Báo cáo / Biên bản / Kế hoạch' },
];

export function AiDraftingWizardModal({
  onClose,
  onApply,
  returnFocusRef,
}: {
  onClose: () => void;
  onApply: (result: DraftingWizardResult) => boolean;
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
}) {
  const [state, setState] = useState<WizardState>(() => loadInitialState());
  const [orgFilter, setOrgFilter] = useState<TemplateOrganization | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<TemplateCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileCompareTab, setMobileCompareTab] = useState<'source' | 'draft'>('draft');
  const [selectedRange, setSelectedRange] = useState<{ start: number; end: number } | null>(null);
  const [showApiKeyGuide, setShowApiKeyGuide] = useState(false);
  const [discoveredModels, setDiscoveredModels] = useState<Partial<Record<RealAiProviderName, { models: string[]; recommended: string }>>>({});
  const [discoveringModels, setDiscoveringModels] = useState(false);
  const [discoveryFeedback, setDiscoveryFeedback] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const draftTextareaRef = useRef<HTMLTextAreaElement>(null);
  const latestRequestCloseRef = useRef<() => void>(() => undefined);

  const selectedTemplate = state.templateId ? getTemplateById(state.templateId) : undefined;
  const selectedTemplateIsVerified = Boolean(selectedTemplate && isOfficialTemplateVerified(selectedTemplate));
  const schema = selectedTemplate ? getFormSchema(selectedTemplate.schemaId) : undefined;
  const fields = schema?.fields ?? [];
  const hasRealKey = isUsableApiKey(state.apiKey);

  const providerKeyInfo = useMemo(() => {
    if (state.provider === 'gemini') {
      return {
        name: 'Google Gemini',
        shortName: 'Gemini',
        url: 'https://aistudio.google.com/app/apikey',
        freeBadge: 'Miễn phí',
        steps: [
          'Nhấn "Mở trang lấy API key" bên dưới để truy cập Google AI Studio.',
          'Đăng nhập tài khoản Google và nhấn "Create API key".',
          'Sao chép chuỗi khóa và dán vào ô "Khóa API" bên dưới.',
        ],
      };
    }
    return {
      name: 'OpenAI',
      shortName: 'OpenAI',
      url: 'https://platform.openai.com/api-keys',
      freeBadge: '',
      steps: [
        'Nhấn "Mở trang lấy API key" bên dưới để truy cập OpenAI Platform.',
        'Đăng nhập tài khoản OpenAI và mở mục "API keys".',
        'Nhấn "Create new secret key", sao chép chuỗi khóa và dán vào ô "Khóa API" bên dưới.',
      ],
    };
  }, [state.provider]);

  const currentModels: AiModelOption[] = useMemo(() => {
    const discovered = discoveredModels[state.provider];
    if (discovered && discovered.models.length > 0) {
      const known = AI_PROVIDER_MODELS[state.provider] || [];
      const knownMap = new Map(known.map((m) => [m.id, m]));
      return discovered.models.map((id) => {
        const existing = knownMap.get(id);
        if (existing) {
          return {
            ...existing,
            isRecommended: id === discovered.recommended,
          };
        }
        return {
          id,
          name: id,
          description: id === discovered.recommended ? 'Mô hình tối ưu được đề xuất từ API' : 'Mô hình khả dụng từ tài khoản API của bạn',
          isRecommended: id === discovered.recommended,
        };
      });
    }
    return AI_PROVIDER_MODELS[state.provider] || [];
  }, [state.provider, discoveredModels]);
  const isKnownModel = currentModels.some((m) => m.id === state.model);

  const handleDiscoverModels = async () => {
    if (!hasRealKey) {
      updateState({ error: 'Vui lòng nhập khóa API trước khi kiểm tra danh sách mô hình.' });
      return;
    }
    setDiscoveringModels(true);
    setDiscoveryFeedback(null);
    updateState({ error: null });

    try {
      const response = await fetch('/api/ai/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: state.provider,
          apiKey: state.apiKey,
        }),
      });
      const data = await response.json() as { models?: string[]; recommended?: string; error?: string };
      if (!response.ok) {
        throw new Error(data.error || 'Không thể lấy danh sách mô hình từ API.');
      }
      if (!data.models || !data.models.length) {
        throw new Error('Không tìm thấy mô hình tương thích nào cho API key này.');
      }

      setDiscoveredModels((prev) => ({
        ...prev,
        [state.provider]: { models: data.models!, recommended: data.recommended || data.models![0] },
      }));

      const nextModel = data.recommended || (data.models.includes(state.model) ? state.model : data.models[0]);
      updateState({ model: nextModel });
      try {
        localStorage.setItem(`tvci_ai_model_${state.provider}`, nextModel);
      } catch {
        // ignore
      }

      setDiscoveryFeedback(`✓ Đã làm mới ${data.models.length} mô hình khả dụng từ API.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Kiểm tra mô hình thất bại.';
      updateState({ error: msg });
    } finally {
      setDiscoveringModels(false);
    }
  };

  const filteredTemplates = useMemo(
    () => searchTemplates(searchQuery, { organization: orgFilter, category: categoryFilter }),
    [searchQuery, orgFilter, categoryFilter]
  );

  const updateState = (patch: Partial<WizardState>) => {
    setState((current) => ({ ...current, ...patch }));
  };

  useEffect(() => {
    try {
      const payload = {
        step: state.step,
        templateId: state.templateId,
        fieldsTemplateId: state.fieldsTemplateId,
        fields: state.fields,
        sourceText: state.sourceText,
        style: state.style,
        customStyle: state.customStyle,
        provider: state.provider,
        model: state.model,
        body: state.body,
        history: state.history,
        usedAiForInitial: state.usedAiForInitial,
      };
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // sessionStorage unavailable
    }
  }, [
    state.step,
    state.templateId,
    state.fieldsTemplateId,
    state.fields,
    state.sourceText,
    state.style,
    state.customStyle,
    state.provider,
    state.model,
    state.body,
    state.history,
    state.usedAiForInitial,
  ]);

  const clearSavedSession = () => {
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const requestClose = () => {
    const hasWork = Boolean(state.templateId || state.sourceText.trim() || state.body.trim() || state.candidate.trim());
    if (hasWork && !window.confirm('Bản nháp chưa được áp dụng vào A4. Bạn muốn đóng và hủy bản nháp này?')) return;
    clearSavedSession();
    onClose();
  };
  latestRequestCloseRef.current = requestClose;

  useEffect(() => {
    const initialFocus = dialogRef.current?.querySelector<HTMLElement>('[data-initial-focus="true"]');
    initialFocus?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        latestRequestCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      ));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const returnFocusEl = returnFocusRef?.current;
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      returnFocusEl?.focus();
    };
  }, [returnFocusRef]);

  useEffect(() => {
    if (state.step === 1) return;
    document.getElementById(`wizard-step-${state.step}`)?.focus();
  }, [state.step]);

  const ensureFieldsInitialized = (templateId: string, sourceText: string) => {
    const shouldCreate = state.fieldsTemplateId !== templateId || Object.keys(state.fields).length === 0;
    if (!shouldCreate) return state.fields;
    return createInitialDraftFields(templateId, sourceText);
  };

  const handleContinue = () => {
    if (state.step === 1) {
      if (!selectedTemplateIsVerified) {
        updateState({ error: 'Vui lòng chọn một biểu mẫu chính thức đã kiểm chứng.' });
        return;
      }
      updateState({ step: 2, error: null });
      return;
    }

    if (state.step === 2) {
      if (!state.sourceText.trim()) {
        updateState({ error: 'Vui lòng nhập hoặc dán nội dung nguồn trước khi tiếp tục.' });
        return;
      }
      try {
        const nextFields = ensureFieldsInitialized(state.templateId, state.sourceText);
        updateState({
          step: 3,
          fields: nextFields,
          fieldsTemplateId: state.templateId,
          body: state.body.trim() ? state.body : state.sourceText.trim(),
          usedAiForInitial: false,
          error: null,
        });
      } catch (error) {
        updateState({ error: error instanceof Error ? error.message : 'Không thể khởi tạo trường biểu mẫu.' });
      }
      return;
    }

    if (state.step === 3) {
      if (!state.body.trim()) {
        updateState({ error: 'Chưa có nội dung bản thảo. Hãy quay lại hoặc tạo bản nháp trước.' });
        return;
      }
      updateState({ step: 4, error: null });
      return;
    }

    if (state.step === 4) {
      if (!state.body.trim()) {
        updateState({ error: 'Hãy nhập hoặc tạo nội dung dự thảo trước khi tiếp tục.' });
        return;
      }
      try {
        const nextFields = ensureFieldsInitialized(state.templateId, state.sourceText);
        updateState({
          step: 5,
          fields: nextFields,
          fieldsTemplateId: state.templateId,
          error: null,
        });
      } catch (error) {
        updateState({ error: error instanceof Error ? error.message : 'Không thể trích xuất trường biểu mẫu.' });
      }
    }
  };

  const runDraftRequest = async (mode: 'initial' | 'refine' | 'selection') => {
    if (!selectedTemplateIsVerified || !isUsableApiKey(state.apiKey)) return;
    const isInitial = mode === 'initial';

    if (isInitial && !state.sourceText.trim()) {
      updateState({ error: 'Vui lòng nhập nội dung nguồn trước khi gọi AI.' });
      return;
    }

    const selectionText = mode === 'selection' && selectedRange
      ? state.body.slice(selectedRange.start, selectedRange.end).trim()
      : '';

    if (mode === 'selection' && !selectionText) {
      updateState({ error: 'Vui lòng bôi đen một đoạn văn bản trong bản thảo để viết lại.' });
      return;
    }

    updateState({ loading: true, error: null });
    try {
      const request = buildDraftingWizardRequest({
        templateId: state.templateId,
        sourceText: state.sourceText,
        currentDraft: isInitial ? '' : state.body,
        style: state.style,
        customStyle: state.customStyle,
        instruction: isInitial ? '' : state.instruction,
        provider: state.provider,
        model: state.model,
        apiKey: state.apiKey,
        selectedText: selectionText || undefined,
      });

      const response = await fetch('/api/ai/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      const result = await response.json() as { content?: unknown; error?: string; model?: string };
      if (!response.ok) throw new Error(result.error || 'Không thể tạo bản nháp AI.');
      if (typeof result.model === 'string' && /^mock(?:-|$)/iu.test(result.model.trim())) {
        throw new Error('Dịch vụ đang trả kết quả mô phỏng. Hãy cấu hình khóa API thật hoặc tiếp tục soạn thủ công.');
      }
      if (typeof result.content !== 'string' || !result.content.trim()) {
        throw new Error('Dịch vụ AI không trả về nội dung dự thảo. Bạn có thể tiếp tục soạn thủ công.');
      }

      try {
        localStorage.setItem('tvci_ai_provider', state.provider);
      } catch {
        // Provider selection is optional convenience
      }

      if (isInitial) {
        const nextFields = ensureFieldsInitialized(state.templateId, state.sourceText);
        updateState({
          step: 3,
          fields: nextFields,
          fieldsTemplateId: state.templateId,
          body: result.content,
          candidate: '',
          history: [],
          loading: false,
          error: null,
          usedAiForInitial: true,
        });
      } else {
        updateState({
          candidate: result.content,
          loading: false,
          error: null,
        });
      }
    } catch (error) {
      updateState({
        loading: false,
        error: error instanceof Error ? error.message : 'Lỗi kết nối dịch vụ AI. Bạn có thể tiếp tục soạn thủ công.',
      });
    }
  };

  const handleAcceptCandidate = () => {
    if (!state.candidate.trim()) return;
    updateState({
      history: [...state.history, state.body],
      body: state.candidate,
      candidate: '',
      instruction: '',
      error: null,
    });
    setSelectedRange(null);
  };

  const handleRestoreVersion = (versionIndex: number) => {
    const target = state.history[versionIndex];
    if (typeof target !== 'string') return;
    updateState({
      history: [...state.history, state.body],
      body: target,
      candidate: '',
      error: null,
    });
  };

  const handleResetDraftSession = () => {
    if (!window.confirm('Xóa toàn bộ nội dung đang soạn thảo để bắt đầu lại từ đầu?')) return;
    clearSavedSession();
    const resetProvider = loadSavedProvider();
    setState({ ...EMPTY_STATE, provider: resetProvider, model: loadSavedModel(resetProvider) });
    setSearchQuery('');
    setOrgFilter('all');
    setCategoryFilter('all');
    setSelectedRange(null);
  };

  const handleApply = () => {
    if (!selectedTemplateIsVerified || !state.body.trim()) return;
    const applied = onApply({
      templateId: state.templateId,
      fields: state.fields,
      body: state.body,
    });
    if (applied) {
      clearSavedSession();
      onClose();
    }
  };

  const setFieldValue = (fieldId: string, value: string) => {
    updateState({ fields: { ...state.fields, [fieldId]: value }, error: null });
  };

  const handleTextareaSelect = () => {
    const el = draftTextareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    if (end > start) {
      setSelectedRange({ start, end });
    } else {
      setSelectedRange(null);
    }
  };

  const wordCount = state.body.trim() ? state.body.trim().split(/\s+/u).length : 0;
  const charCount = state.body.length;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-slate-950/50 p-0 sm:items-center sm:p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-drafting-wizard-title"
        className="flex h-[100dvh] w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:max-w-5xl sm:rounded-xl sm:border sm:border-slate-200"
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-2.5 sm:px-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary-600" aria-hidden="true" />
              <h2 id="ai-drafting-wizard-title" className="text-base font-semibold text-slate-900">
                Soạn thảo văn bản bằng AI
              </h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                Bước {state.step}/5
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Nội dung chỉ được đưa vào biểu mẫu A4 sau khi bạn kiểm tra và xác nhận ở bước cuối.
            </p>
          </div>
          <div className="flex items-center gap-1">
            {(state.templateId || state.sourceText.trim() || state.body.trim()) && (
              <button
                type="button"
                onClick={handleResetDraftSession}
                title="Làm mới từ đầu"
                className="inline-flex h-9 items-center gap-1 rounded-md px-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Làm mới</span>
              </button>
            )}
            <button
              type="button"
              onClick={requestClose}
              aria-label="Đóng trình soạn thảo AI"
              title="Đóng"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Progress Bar */}
        <nav aria-label="Các bước soạn thảo" className="border-b border-slate-200 bg-slate-50 px-3 py-1.5 sm:px-5">
          <ol className="grid grid-cols-5 gap-1 sm:gap-1.5">
            {STEP_TITLES.map((title, index) => {
              const stepNumber = (index + 1) as WizardState['step'];
              const current = state.step === stepNumber;
              const completed = state.step > stepNumber;
              return (
                <li
                  key={title}
                  aria-current={current ? 'step' : undefined}
                  className={`min-w-0 rounded-md px-1.5 py-1 text-center text-[10px] font-medium leading-tight sm:px-2 sm:text-xs ${
                    current
                      ? 'bg-primary-100 text-primary-900 ring-1 ring-primary-300'
                      : completed
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'text-slate-500'
                  }`}
                >
                  <span className="mr-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-white align-middle text-[10px] font-bold shadow-sm">
                    {completed ? <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" /> : stepNumber}
                  </span>
                  <span className="hidden align-middle sm:inline">{title}</span>
                  <span className="align-middle sm:hidden">{stepNumber}</span>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Main Content */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-5 sm:py-3.5">
          {/* STEP 1: CHỌN BIỂU MẪU */}
          {state.step === 1 && (
            <section aria-labelledby="wizard-step-1" className="space-y-4">
              <div>
                <h3 id="wizard-step-1" tabIndex={-1} className="text-base font-semibold text-slate-900 focus:outline-none">
                  Bước 1 · Chọn biểu mẫu chính thức
                </h3>
                <p className="mt-0.5 text-sm text-slate-600">
                  Chọn biểu mẫu DOCX/A4 chuẩn đã được xác minh. Hệ thống sẽ tự động căn chỉnh thể thức khi xuất bản.
                </p>
              </div>

              {/* Filters & Search */}
              <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lọc theo đơn vị">
                  {ORG_FILTERS.map((org) => (
                    <button
                      key={org.id}
                      type="button"
                      onClick={() => setOrgFilter(org.id)}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        orgFilter === org.id
                          ? 'bg-primary-600 text-white shadow-sm'
                          : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {org.label}
                    </button>
                  ))}
                </div>

                <div className="grid gap-2.5 sm:grid-cols-[1fr_14rem]">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                    <input
                      ref={(node) => { if (node) node.dataset.initialFocus = 'true'; }}
                      type="search"
                      aria-label="Tìm kiếm biểu mẫu"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm kiếm tiếng Việt có dấu hoặc không dấu (vd: cong van, to trinh, quyet dinh...)"
                      className="h-10 w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    />
                  </div>
                  <select
                    aria-label="Lọc theo loại văn bản"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value as TemplateCategory | 'all')}
                    className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  >
                    {CATEGORY_FILTERS.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.label}</option>
                    ))}
                  </select>
                </div>

                {/* Combobox for direct selection & accessibility */}
                <div className="pt-1">
                  <label htmlFor="wizard-template-select" className="mb-1 block text-xs font-medium text-slate-700">
                    Chọn nhanh từ danh sách
                  </label>
                  <select
                    id="wizard-template-select"
                    aria-label="Mẫu văn bản chính thức"
                    value={state.templateId}
                    onChange={(e) => updateState({ templateId: e.target.value, fieldsTemplateId: '', fields: {}, error: null })}
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  >
                    <option value="">-- Chọn mẫu văn bản đã kiểm chứng --</option>
                    {filteredTemplates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} · {t.organization} ({t.vietnameseCategory})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Template Grid */}
              {filteredTemplates.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-600">
                  Không tìm thấy biểu mẫu phù hợp với từ khóa hoặc bộ lọc hiện tại.
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredTemplates.map((template) => {
                    const isSelected = state.templateId === template.id;
                    return (
                      <button
                        key={template.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => updateState({ templateId: template.id, fieldsTemplateId: '', fields: {}, error: null })}
                        className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                          isSelected
                            ? 'border-primary-600 bg-primary-50/60 ring-1 ring-primary-600'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="mb-1.5 flex w-full items-center justify-between gap-2">
                          <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            template.organization === 'IEMM'
                              ? 'bg-blue-100 text-blue-800'
                              : template.organization === 'DANG'
                                ? 'bg-rose-100 text-rose-800'
                                : template.organization === 'TKV'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {template.organization}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500">{template.vietnameseCategory}</span>
                        </div>
                        <div className="flex w-full items-start justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900">{template.name}</span>
                          {isSelected && <Check className="h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />}
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                          {template.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* STEP 2: NHẬP NỘI DUNG TỰ DO & CHỌN PHONG CÁCH */}
          {state.step === 2 && (
            <section aria-labelledby="wizard-step-2" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs">
                <div>
                  <span className="font-medium text-blue-800">Biểu mẫu đang chọn: </span>
                  <strong className="text-blue-950">{selectedTemplate?.name}</strong>
                  <span className="ml-1.5 text-blue-700">({selectedTemplate?.organization})</span>
                </div>
                <button
                  type="button"
                  onClick={() => updateState({ step: 1, error: null })}
                  className="rounded border border-blue-300 bg-white px-2.5 py-1 font-medium text-blue-800 hover:bg-blue-100"
                >
                  Đổi biểu mẫu
                </button>
              </div>

              <div>
                <h3 id="wizard-step-2" tabIndex={-1} className="text-base font-semibold text-slate-900 focus:outline-none">
                  Bước 2 · Nhập nội dung tự do &amp; chọn phong cách
                </h3>
                <p className="mt-0.5 text-sm text-slate-600">
                  Dán công văn thô, ý tưởng hoặc thông tin rời rạc. Không bắt buộc điền các trường thể thức ở bước này.
                </p>
              </div>

              <div>
                <label htmlFor="wizard-source" className="mb-1.5 block text-sm font-medium text-slate-800">
                  Nội dung, dữ kiện cần soạn thảo
                </label>
                <textarea
                  id="wizard-source"
                  aria-label="Nội dung nguồn"
                  value={state.sourceText}
                  onChange={(event) => updateState({ sourceText: event.target.value, error: null })}
                  rows={9}
                  className="min-h-48 w-full resize-y rounded-md border border-slate-300 p-3 text-sm leading-6 text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  placeholder="Dán nội dung công văn sơ bộ, ý tưởng, nơi nhận (Kính gửi: ...), số liệu, ngày tháng, model thiết bị..."
                />
                <p className="mt-1 text-xs text-slate-600">
                  Mẹo: Các dòng hoặc danh sách sau “Kính gửi:” sẽ được tự động nhận diện vào trường Nơi nhận. Ngày tiếp nhận hồ sơ sẽ không bị nhầm với ngày ban hành.
                </p>
              </div>

              {/* Writing Style Selection */}
              <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <label htmlFor="wizard-style" className="block text-sm font-medium text-slate-800">
                  Phong cách viết
                </label>
                <select
                  id="wizard-style"
                  aria-label="Phong cách viết"
                  value={state.style}
                  onChange={(event) => updateState({ style: event.target.value as AiDraftingStyle, error: null })}
                  className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  {AI_DRAFTING_STYLES.map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
                <p className="text-xs text-slate-600">
                  {AI_DRAFTING_STYLES.find((s) => s.id === state.style)?.description}
                </p>
                {state.style === 'custom' && (
                  <div className="pt-1">
                    <label htmlFor="wizard-custom-style" className="mb-1 block text-xs font-medium text-slate-700">
                      Mô tả phong cách tùy chỉnh
                    </label>
                    <input
                      id="wizard-custom-style"
                      type="text"
                      value={state.customStyle}
                      onChange={(e) => updateState({ customStyle: e.target.value })}
                      placeholder="Ví dụ: Lịch sự, nhấn mạnh tính khẩn trương nhưng vẫn giữ sự hợp tác..."
                      className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    />
                  </div>
                )}
              </div>

              {/* AI Provider Configuration */}
              <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="wizard-provider" className="mb-1 block text-sm font-medium text-slate-800">
                      Nhà cung cấp AI
                    </label>
                    <select
                      id="wizard-provider"
                      aria-label="Nhà cung cấp AI"
                      value={state.provider}
                      onChange={(event) => {
                        const newProvider = event.target.value as RealAiProviderName;
                        const newModel = loadSavedModel(newProvider);
                        updateState({ provider: newProvider, model: newModel, error: null });
                        try {
                          localStorage.setItem('tvci_ai_provider', newProvider);
                        } catch {
                          // ignore
                        }
                      }}
                      className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                      <option value="openai">OpenAI</option>
                      <option value="gemini">Google Gemini</option>
                    </select>
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5">
                        <label htmlFor="wizard-model" className="text-sm font-medium text-slate-800">
                          Mô hình (Model)
                        </label>
                        {currentModels.find((m) => m.id === state.model)?.isRecommended && (
                          <span className="text-[11px] font-medium text-primary-600">
                            ★ Khuyên dùng
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={handleDiscoverModels}
                        disabled={discoveringModels || !hasRealKey}
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:text-primary-700 hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
                        title={hasRealKey ? 'Kiểm tra các mô hình API thực tế hỗ trợ và làm mới danh sách' : 'Vui lòng nhập khóa API để kiểm tra danh sách'}
                        aria-label="Kiểm tra và làm mới danh sách mô hình"
                      >
                        {discoveringModels ? (
                          <LoaderCircle className="h-3 w-3 animate-spin" aria-hidden="true" />
                        ) : (
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{discoveringModels ? 'Đang kiểm tra…' : 'Làm mới'}</span>
                      </button>
                    </div>
                    <select
                      id="wizard-model"
                      aria-label="Mô hình AI"
                      value={isKnownModel ? state.model : '__custom__'}
                      onChange={(event) => {
                        const val = event.target.value;
                        if (val === '__custom__') {
                          updateState({ model: '', error: null });
                        } else {
                          updateState({ model: val, error: null });
                          try {
                            localStorage.setItem(`tvci_ai_model_${state.provider}`, val);
                          } catch {
                            // ignore
                          }
                        }
                      }}
                      className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                      {currentModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} {m.isRecommended ? '★ (Khuyên dùng)' : ''}
                        </option>
                      ))}
                      <option value="__custom__">-- Tùy chỉnh (nhập model ID khác)... --</option>
                    </select>
                    {!isKnownModel && (
                      <input
                        type="text"
                        id="wizard-custom-model"
                        aria-label="Mã model tùy chỉnh"
                        value={state.model}
                        onChange={(e) => updateState({ model: e.target.value, error: null })}
                        placeholder="Nhập mã model ID (ví dụ: gpt-4o-2024-11-20)"
                        className="mt-2 h-9 w-full rounded-md border border-slate-300 px-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                      />
                    )}
                    {discoveryFeedback ? (
                      <p className="mt-1 text-[11px] leading-4 font-medium text-emerald-700">
                        {discoveryFeedback}
                      </p>
                    ) : (
                      <p className="mt-1 text-[11px] leading-4 text-slate-500">
                        {isKnownModel
                          ? currentModels.find((m) => m.id === state.model)?.description
                          : 'Nhập chính xác mã định danh model được nhà cung cấp hỗ trợ.'}
                      </p>
                    )}
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <label htmlFor="wizard-api-key" className="text-sm font-medium text-slate-800">
                        Khóa API
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowApiKeyGuide((prev) => !prev)}
                        className="inline-flex items-center text-slate-400 hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded"
                        title="Hướng dẫn nhanh cách lấy API key"
                        aria-label="Hướng dẫn nhanh cách lấy API key"
                      >
                        <CircleHelp className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <a
                      href={providerKeyInfo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:text-primary-700 hover:underline"
                      title={`Mở trang tạo API key của ${providerKeyInfo.name}`}
                    >
                      <span>Lấy API key {providerKeyInfo.shortName}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                  <input
                    id="wizard-api-key"
                    aria-label="Khóa API"
                    type="password"
                    autoComplete="off"
                    value={state.apiKey}
                    onChange={(event) => updateState({ apiKey: event.target.value, error: null })}
                    className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    placeholder="Nhập API key để gọi AI thực..."
                  />
                </div>
                {showApiKeyGuide && (
                  <div className="rounded-md border border-primary-200 bg-primary-50/60 p-3 text-xs text-slate-700">
                    <div className="mb-1.5 flex items-center justify-between font-medium text-primary-950">
                      <span>
                        Hướng dẫn lấy API key {providerKeyInfo.name}
                        {providerKeyInfo.freeBadge ? ` (${providerKeyInfo.freeBadge})` : ''}:
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowApiKeyGuide(false)}
                        className="rounded p-0.5 text-slate-400 hover:text-slate-600"
                        aria-label="Đóng hướng dẫn"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <ol className="list-decimal space-y-1 pl-4 text-slate-600">
                      {providerKeyInfo.steps.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ol>
                    <div className="mt-2.5 flex items-center justify-end border-t border-primary-200/60 pt-2">
                      <a
                        href={providerKeyInfo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-primary-700 hover:underline"
                      >
                        <span>Mở trang lấy API key {providerKeyInfo.shortName}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                )}
                <p className="text-xs text-slate-600">
                  Khóa API chỉ được dùng cho phiên hiện tại và không lưu trữ. Nếu chưa có khóa API, bạn vẫn có thể tiếp tục soạn thủ công.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    type="button"
                    variant="action"
                    onClick={() => { void runDraftRequest('initial'); }}
                    disabled={!hasRealKey || state.loading || !state.sourceText.trim()}
                  >
                    {state.loading ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />}
                    {state.loading ? 'AI đang soạn thảo…' : 'Tạo bản nháp bằng AI'}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleContinue}
                    disabled={state.loading || !state.sourceText.trim()}
                  >
                    Tiếp tục soạn thủ công
                  </Button>
                </div>
              </div>
            </section>
          )}

          {/* STEP 3: AI HỖ TRỢ SOẠN THẢO (SO SÁNH BẢN GỐC & BẢN ĐỀ XUẤT) */}
          {state.step === 3 && (
            <section aria-labelledby="wizard-step-3" className="space-y-4">
              <div>
                <h3 id="wizard-step-3" tabIndex={-1} className="text-base font-semibold text-slate-900 focus:outline-none">
                  Bước 3 · Đối chiếu bản gốc và bản đề xuất
                </h3>
                <p className="mt-0.5 text-sm text-slate-600">
                  {state.usedAiForInitial
                    ? 'Kiểm tra bản AI đề xuất so với nội dung gốc để đảm bảo không sai lệch tên riêng, số liệu hay mã model.'
                    : 'Đang dùng chế độ soạn thủ công. Bạn có thể chuyển sang Bước 4 để biên tập trực tiếp.'}
                </p>
              </div>

              {/* Mobile Compare Tabs */}
              <div className="flex gap-1 rounded-lg bg-slate-100 p-1 sm:hidden">
                <button
                  type="button"
                  onClick={() => setMobileCompareTab('source')}
                  className={`flex-1 rounded-md py-1.5 text-xs font-medium ${
                    mobileCompareTab === 'source' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Nội dung gốc
                </button>
                <button
                  type="button"
                  onClick={() => setMobileCompareTab('draft')}
                  className={`flex-1 rounded-md py-1.5 text-xs font-medium ${
                    mobileCompareTab === 'draft' ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {state.usedAiForInitial ? 'Bản AI đề xuất' : 'Bản thảo hiện tại'}
                </button>
              </div>

              {/* Side-by-side comparison */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className={`space-y-1.5 ${mobileCompareTab === 'source' ? 'block' : 'hidden sm:block'}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">Nội dung gốc đã nhập</span>
                  </div>
                  <pre className="h-72 overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm leading-6 text-slate-700">
                    {state.sourceText}
                  </pre>
                </div>

                <div className={`space-y-1.5 ${mobileCompareTab === 'draft' ? 'block' : 'hidden sm:block'}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-primary-700">
                      {state.usedAiForInitial ? 'Bản AI đề xuất' : 'Bản thảo hiện tại'}
                    </span>
                    {state.usedAiForInitial && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                        Đã tối ưu văn phong
                      </span>
                    )}
                  </div>
                  <pre className="h-72 overflow-y-auto whitespace-pre-wrap rounded-lg border border-primary-200 bg-white p-3 text-sm leading-6 text-slate-900">
                    {state.body}
                  </pre>
                </div>
              </div>

              <div className="rounded-md bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
                Kiểm tra kỹ các dữ kiện thực tế (tên đơn vị nhận, ngày tháng, mã model kỹ thuật) trước khi sang Bước 4 để chỉnh sửa chi tiết.
              </div>
            </section>
          )}

          {/* STEP 4: HIỆU CHỈNH NHIỀU VÒNG VỚI AI */}
          {state.step === 4 && (
            <section aria-labelledby="wizard-step-4" className="space-y-4">
              <div>
                <h3 id="wizard-step-4" tabIndex={-1} className="text-base font-semibold text-slate-900 focus:outline-none">
                  Bước 4 · Hiệu chỉnh nhiều vòng với AI
                </h3>
                <p className="mt-0.5 text-sm text-slate-600">
                  Sửa trực tiếp bản thảo hoặc yêu cầu AI viết lại từ bản đang sửa. Mỗi lần viết lại đều giữ nguyên các chỉnh sửa trước đó của bạn.
                </p>
              </div>

              <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
                {/* Left Region: Editable Draft */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="wizard-draft-body" className="text-sm font-medium text-slate-800">
                      Bản nháp đang chỉnh sửa
                    </label>
                    <span className="text-xs text-slate-500">
                      {wordCount} từ · {charCount} ký tự
                    </span>
                  </div>
                  <textarea
                    ref={draftTextareaRef}
                    id="wizard-draft-body"
                    aria-label="Bản nháp nội dung"
                    value={state.body}
                    onSelect={handleTextareaSelect}
                    onKeyUp={handleTextareaSelect}
                    onMouseUp={handleTextareaSelect}
                    onChange={(event) => updateState({ body: event.target.value, error: null })}
                    rows={12}
                    className="min-h-64 w-full resize-y rounded-md border border-slate-300 p-3 text-sm leading-6 text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    placeholder="Nhập hoặc chỉnh sửa trực tiếp nội dung văn bản..."
                  />
                  {selectedRange && (
                    <p className="text-xs text-primary-700">
                      Đã chọn {selectedRange.end - selectedRange.start} ký tự. Bạn có thể yêu cầu AI chỉ viết lại đoạn đang chọn.
                    </p>
                  )}
                </div>

                {/* Right Region: AI Refinement & History */}
                <div className="space-y-3">
                  <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label htmlFor="wizard-refine-style" className="block text-xs font-semibold text-slate-700">
                          Phong cách cho lần viết lại
                        </label>
                        <span className="text-[10px] text-slate-500">
                          Model: <strong className="font-mono text-slate-700">{state.model || getDefaultModelForProvider(state.provider)}</strong>
                        </span>
                      </div>
                      <select
                        id="wizard-refine-style"
                        aria-label="Văn phong lần chỉnh sửa"
                        value={state.style}
                        onChange={(event) => updateState({ style: event.target.value as AiDraftingStyle })}
                        className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                      >
                        {AI_DRAFTING_STYLES.map((s) => (
                          <option key={s.id} value={s.id}>{s.label}</option>
                        ))}
                      </select>
                      {state.style === 'custom' && (
                        <input
                          type="text"
                          aria-label="Phong cách tùy chỉnh"
                          value={state.customStyle}
                          onChange={(e) => updateState({ customStyle: e.target.value })}
                          placeholder="Nhập phong cách mong muốn..."
                          className="mt-1.5 h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs"
                        />
                      )}
                    </div>

                    <div>
                      <label htmlFor="wizard-refine-instruction" className="mb-1 block text-xs font-semibold text-slate-700">
                        Yêu cầu chỉnh sửa bổ sung
                      </label>
                      <textarea
                        id="wizard-refine-instruction"
                        aria-label="Yêu cầu chỉnh sửa"
                        value={state.instruction}
                        onChange={(event) => updateState({ instruction: event.target.value })}
                        rows={3}
                        className="w-full resize-y rounded-md border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                        placeholder="Ví dụ: rút gọn đoạn 2, làm rõ nguyên nhân dịch Covid-19, giữ nguyên mã model..."
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => { void runDraftRequest('refine'); }}
                        disabled={!hasRealKey || !state.body.trim() || Boolean(state.candidate) || state.loading}
                      >
                        {state.loading ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
                        Viết lại toàn văn
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => { void runDraftRequest('selection'); }}
                        disabled={!hasRealKey || !selectedRange || Boolean(state.candidate) || state.loading}
                      >
                        Viết lại đoạn đã chọn
                      </Button>
                    </div>

                    {!hasRealKey && (
                      <p className="text-[11px] text-slate-600">
                        Chưa nhập khóa API ở Bước 2. Bạn vẫn có thể sửa trực tiếp ở khung bên trái.
                      </p>
                    )}
                  </div>

                  {/* AI Candidate Box */}
                  {state.candidate && (
                    <div className="space-y-2 rounded-lg border border-indigo-200 bg-indigo-50 p-3">
                      <div className="flex items-center justify-between">
                        <label htmlFor="wizard-ai-candidate" className="text-xs font-semibold text-indigo-950">
                          Bản AI đề xuất mới
                        </label>
                        <span className="text-[11px] text-indigo-700">Chưa áp dụng vào bản chính</span>
                      </div>
                      <textarea
                        id="wizard-ai-candidate"
                        aria-label="Bản AI đề xuất"
                        readOnly
                        value={state.candidate}
                        rows={6}
                        className="w-full rounded-md border border-indigo-200 bg-white p-2.5 text-xs leading-5 text-slate-900"
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="primary" size="sm" onClick={handleAcceptCandidate}>
                          Chấp nhận đề xuất
                        </Button>
                        <Button type="button" variant="secondary" size="sm" onClick={() => updateState({ candidate: '', error: null })}>
                          Từ chối, giữ bản đang sửa
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Revision History */}
                  {state.history.length > 0 && (
                    <details open className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                      <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <History className="h-3.5 w-3.5" />
                        Lịch sử phiên bản ({state.history.length})
                      </summary>
                      <ul className="mt-2 max-h-44 space-y-2 overflow-y-auto">
                        {state.history.map((version, index) => (
                          <li key={`${index}-${version.length}`} className="rounded border border-slate-100 bg-slate-50 p-2">
                            <div className="mb-1 flex items-center justify-between">
                              <span className="text-[10px] font-semibold text-slate-500">Phiên bản #{index + 1}</span>
                              <button
                                type="button"
                                onClick={() => handleRestoreVersion(index)}
                                className="inline-flex items-center gap-1 text-[10px] font-medium text-primary-700 hover:underline"
                              >
                                <RotateCcw className="h-3 w-3" />
                                Khôi phục bản này
                              </button>
                            </div>
                            <pre className="max-h-20 overflow-hidden text-ellipsis whitespace-pre-wrap text-[11px] leading-4 text-slate-700">
                              {version}
                            </pre>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* STEP 5: XÁC NHẬN TRƯỜNG VÀ ĐƯA VÀO BIỂU MẪU A4 */}
          {state.step === 5 && (
            <section aria-labelledby="wizard-step-5" className="space-y-3">
              <div>
                <h3 id="wizard-step-5" tabIndex={-1} className="text-sm font-semibold text-slate-900 focus:outline-none sm:text-base">
                  Bước 5 · Xác nhận trường và đưa vào biểu mẫu A4
                </h3>
                <p className="mt-0.5 text-xs text-slate-600">
                  Kiểm tra các trường dữ liệu đã nhận diện cho mẫu <strong>{selectedTemplate?.name}</strong>. Các trường chưa có dữ kiện được để trống theo quy định.
                </p>
              </div>

              <div className="grid gap-3 lg:grid-cols-[1.15fr_0.85fr]">
                {/* Left: Schema Fields */}
                <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/80 p-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700">Trường thông tin biểu mẫu</h4>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {fields
                      .filter((field) => field.id !== 'NOI_DUNG' && field.id !== 'NOI_DUNG_DE_XUAT' && field.id !== 'KET_QUA')
                      .map((field) =>
                        renderReviewField(
                          field,
                          state.fields?.[field.id] || '',
                          setFieldValue,
                          state.fields?.DIA_DANH || state.fields?.place || selectedTemplate?.headerSetup.defaultLocation || 'Hà Nội'
                        )
                      )}
                  </div>
                </div>

                {/* Right: Body Preview */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700">Xem trước nội dung thân văn bản</h4>
                  <pre className="max-h-[26rem] overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-3 text-xs leading-5 text-slate-800 sm:text-sm sm:leading-6">
                    {state.body}
                  </pre>
                  <p className="rounded-md bg-amber-50 px-2.5 py-1.5 text-[11px] leading-4 text-amber-950">
                    Lưu ý: Không tự điền số công văn hoặc ngày ban hành nếu chưa có thông tin thực tế. Sau khi đưa vào A4, bạn có thể tiếp tục hoàn thiện và xuất DOCX.
                  </p>
                </div>
              </div>
            </section>
          )}

          {state.error && (
            <p role="alert" className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
              {state.error}
            </p>
          )}
        </div>

        {/* Footer Navigation */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div>
            {state.step > 1 && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => updateState({ step: (state.step - 1) as WizardState['step'], error: null })}
                disabled={state.loading}
              >
                <ArrowLeft className="h-4 w-4" />
                Quay lại
              </Button>
            )}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            {state.step !== 5 && (
              <Button
                type="button"
                variant="primary"
                onClick={handleContinue}
                disabled={state.loading}
              >
                Tiếp theo
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
            {state.step === 5 && (
              <Button
                type="button"
                variant="action"
                onClick={handleApply}
                disabled={!selectedTemplateIsVerified || !state.body.trim()}
              >
                <Check className="h-4 w-4" />
                Xác nhận và tạo văn bản
              </Button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}

function renderReviewField(
  field: TemplateField,
  value: string,
  onChange: (fieldId: string, value: string) => void,
  place = 'Hà Nội'
) {
  const id = `wizard-field-${field.id}`;
  const helper = field.id === 'NGAY_BAN_HANH'
    ? 'Ngày ban hành thực tế; không dùng ngày nhận hồ sơ.'
    : field.id === 'SO_KY_HIEU'
      ? 'Để trống nếu văn thư chưa cấp số.'
      : field.helpText;
  const fieldMeta = field as TemplateField & { tag?: string; allowCustomValue?: boolean };
  const catalogOptions = getCatalogOptionsForField(field.id, fieldMeta.tag, field.options);
  const isDateField = field.type === 'date' || field.id === 'NGAY_BAN_HANH' || field.id === 'NGAY_THANG';
  const isTextarea = field.type === 'textarea' || field.type === 'repeatable' || (field.id === 'KINH_GUI' && value.includes('\n'));
  const isCombobox = !isDateField && !isTextarea && (field.type === 'select' || Boolean(catalogOptions));
  const isFullWidth =
    isTextarea ||
    field.id === 'CO_QUAN_BAN_HANH' ||
    field.id === 'agencyName' ||
    field.id === 'CO_QUAN_CHU_QUAN' ||
    field.id === 'parentAgencyName' ||
    field.id === 'TRICH_YEU' ||
    field.id === 'KINH_GUI' ||
    field.id === 'NOI_NHAN';
  const className = 'h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500';

  return (
    <div key={field.id} className={`min-w-0 ${isFullWidth ? 'sm:col-span-2' : ''}`}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-[11px] font-semibold text-slate-700">{field.label}</label>
        {value && !isCombobox && (
          <button
            type="button"
            onClick={() => onChange(field.id, '')}
            className="text-[11px] text-slate-500 hover:text-rose-600"
          >
            Xóa giá trị
          </button>
        )}
      </div>
      {isDateField ? (
        <VietnameseDatePicker
          id={id}
          value={value}
          onChange={(newVal) => onChange(field.id, newVal)}
          place={place}
          placeholder={field.placeholder || 'dd/mm/yyyy'}
        />
      ) : isTextarea ? (
        <textarea
          id={id}
          aria-label={field.label}
          value={value}
          onChange={(event) => onChange(field.id, event.target.value)}
          rows={2}
          className="w-full resize-y rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          placeholder={field.placeholder || 'Để trống nếu chưa có dữ kiện'}
        />
      ) : isCombobox ? (
        <SearchableSelect
          id={id}
          value={value}
          onChange={(selected) => onChange(field.id, selected)}
          options={catalogOptions || (Array.isArray(field.options) ? field.options : [])}
          allowCustomValue={fieldMeta.allowCustomValue ?? field.type !== 'select'}
          placeholder={field.placeholder || `Chọn hoặc nhập ${field.label.toLowerCase()}...`}
          clearable={true}
        />
      ) : (
        <input
          id={id}
          aria-label={field.label}
          type="text"
          value={value}
          onChange={(event) => onChange(field.id, event.target.value)}
          className={className}
          placeholder={field.placeholder || 'Để trống nếu chưa có dữ kiện'}
        />
      )}
      {helper && <p className="mt-0.5 text-[11px] leading-tight text-slate-500">{helper}</p>}
    </div>
  );
}

function loadSavedProvider(): RealAiProviderName {
  try {
    const value = localStorage.getItem('tvci_ai_provider');
    return value === 'gemini' ? 'gemini' : 'openai';
  } catch {
    return 'openai';
  }
}

function loadSavedModel(provider: RealAiProviderName): string {
  try {
    const value = localStorage.getItem(`tvci_ai_model_${provider}`);
    if (value && value.trim()) return value.trim();
  } catch {
    // ignore
  }
  return getDefaultModelForProvider(provider);
}

function loadInitialState(): WizardState {
  const provider = loadSavedProvider();
  const base: WizardState = {
    ...EMPTY_STATE,
    provider,
    model: loadSavedModel(provider),
  };
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<WizardState>;
    if (!parsed || typeof parsed !== 'object') return base;
    const activeProvider = parsed.provider === 'gemini' ? 'gemini' : base.provider;
    return {
      ...base,
      step: parsed.step && parsed.step >= 1 && parsed.step <= 5 ? parsed.step : 1,
      templateId: typeof parsed.templateId === 'string' ? parsed.templateId : '',
      fieldsTemplateId: typeof parsed.fieldsTemplateId === 'string' ? parsed.fieldsTemplateId : '',
      fields: parsed.fields && typeof parsed.fields === 'object' ? parsed.fields : {},
      sourceText: typeof parsed.sourceText === 'string' ? parsed.sourceText : '',
      style: typeof parsed.style === 'string' ? (parsed.style as AiDraftingStyle) : 'formal',
      customStyle: typeof parsed.customStyle === 'string' ? parsed.customStyle : '',
      provider: activeProvider,
      model: typeof parsed.model === 'string' && parsed.model.trim() ? parsed.model.trim() : loadSavedModel(activeProvider),
      body: typeof parsed.body === 'string' ? parsed.body : '',
      history: Array.isArray(parsed.history) ? parsed.history : [],
      usedAiForInitial: Boolean(parsed.usedAiForInitial),
    };
  } catch {
    return base;
  }
}

function isUsableApiKey(apiKey: string): boolean {
  const key = apiKey.trim().toLowerCase();
  return Boolean(key) && key !== 'mock' && !key.startsWith('sk-mock') && !key.startsWith('aizasymock');
}
