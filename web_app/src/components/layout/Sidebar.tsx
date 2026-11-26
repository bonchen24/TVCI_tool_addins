'use client';

import React, { useEffect, useState, useCallback } from 'react';
import type { Editor } from '@tiptap/core';
import {
  ShieldCheck,
  LayoutTemplate,
  Sparkles,
  ChevronLeft,
  AlertTriangle,
  AlertCircle,
  Info,
  Wrench,
  BookOpen,
  CheckCircle2,
  Search,
  X,
  ArrowLeft,
  Plus,
  Trash2,
  Calendar,
  FolderOpen,
  Languages,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import type { ValidationIssue } from '@/rules/models';
import {
  isOfficialTemplateVerified,
  searchTemplates,
  getFormSchema,
  formatAdministrativeDate,
  renderTemplateToTiptapDoc,
  applyTemplateFieldsToEditor,
  type AdministrativeTemplate,
  type TemplateCategory,
  type TemplateOrganization,
  type TemplateFormValues,
  type TemplateFormValue,
} from '@/templates';
import { migrateFormValuesAcrossTemplates } from '@/templates/form-draft-store';
import {
  getSemanticFieldKey,
  getTemplateFormFieldValue,
  SEMANTIC_FIELD_SYNONYMS,
} from '@/templates/form-field-semantics';
import { normalizeTemplateFormValues } from '@/templates/form-validation';
import { AiWorkspacePanel } from '@/components/ai/AiWorkspacePanel';
import { PersonalLibraryPanel } from '@/components/memory/PersonalLibraryPanel';
import type { ResourceEntry } from '@/memory/types';
import { SpellcheckPanel } from '@/components/editor/SpellcheckPanel';
import type { SpellcheckIssue } from '@/spellcheck/types';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { VietnameseDatePicker } from '@/components/ui/VietnameseDatePicker';
import { getCatalogOptionsForField } from '@/templates/administrative-catalogs';

export type SidebarTab = 'audit' | 'spellcheck' | 'templates' | 'ai' | 'personal';

export interface SidebarProps {
  isOpen: boolean;
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  onClose: () => void;
  width?: number;
  isGuest?: boolean;
  issueCount?: number;
  healthScore?: number;
  lastEvaluatedAt?: Date | null;
  issues?: ValidationIssue[];
  onApplySafeFix?: () => void;
  onFixIssue?: (issue: ValidationIssue) => void;
  editor?: Editor | null;
  onApplyTemplate?: (templateId: string, values: TemplateFormValues, mode: 'insert' | 'fill') => void;
  currentDocument?: { title: string; content: unknown };
  onOpenDriveDocument?: (document: ResourceEntry) => void;
  onApplyPersonalTemplate?: (template: ResourceEntry) => void;
  onOpenCommonTemplates?: () => void;
  onClearGuestData?: () => Promise<void> | void;
  useKnowledgeInAi?: boolean;
  onToggleKnowledgeInAi?: (enabled: boolean) => void;
  selectedContextItems?: ResourceEntry[];
  onSelectedContextItemsChange?: (items: ResourceEntry[]) => void;
  selectedContext?: string;
  onRemoveSelectedContextItem?: (fileId: string) => void;
  onSelectedContextConsumed?: () => void;
  spellcheckIssues?: SpellcheckIssue[];
  selectedSpellcheckIssueId?: string | null;
  userDictionaryWords?: string[];
  spellcheckLoading?: boolean;
  spellcheckError?: string | null;
  onSelectSpellcheckIssue?: (issue: SpellcheckIssue) => void;
  onApplySpellcheckSuggestion?: (issue: SpellcheckIssue, suggestion: string) => void;
  onIgnoreSpellcheckIssue?: (issue: SpellcheckIssue) => void;
  onAddSpellcheckTerm?: (issue: SpellcheckIssue) => void;
  onRemoveSpellcheckTerm?: (term: string) => void;
  selectedTemplate?: AdministrativeTemplate | null;
  onSelectTemplate?: (template: AdministrativeTemplate | null) => void;
  formValues?: TemplateFormValues;
  onFormValuesChange?: (values: TemplateFormValues | ((prev: TemplateFormValues) => TemplateFormValues)) => void;
  draftsByTemplate?: Record<string, TemplateFormValues>;
  onDraftsByTemplateChange?: (drafts: Record<string, TemplateFormValues>) => void;
}

export function resolveElementType(issue: ValidationIssue): string {
  const comp = (issue.componentType || '').toUpperCase();
  const ruleId = (issue.ruleId || '').toUpperCase();
  const msg = issue.message || '';

  if (comp === 'NATIONAL_EMBLEM' || ruleId.includes('NATIONAL_EMBLEM') || msg.includes('Quốc hiệu')) return 'Quốc hiệu';
  if (comp === 'MOTTO' || ruleId.includes('MOTTO') || msg.includes('Tiêu ngữ')) return 'Tiêu ngữ';
  if (comp === 'NUMBER_SYMBOL' || ruleId.includes('NUMBER_SYMBOL') || msg.includes('Số, ký hiệu') || msg.includes('Số ký hiệu')) return 'Số ký hiệu';
  if (comp === 'PLACE_DATE' || ruleId.includes('PLACE_DATE') || msg.includes('Địa danh')) return 'Địa danh & Ngày tháng';
  if (comp === 'DOCUMENT_TYPE' || ruleId.includes('DOCUMENT_TYPE') || msg.includes('Tên loại')) return 'Tên loại văn bản';
  if (comp === 'ABSTRACT' || ruleId.includes('ABSTRACT') || msg.includes('Trích yếu')) return 'Trích yếu';
  if (comp === 'LEGAL_BASIS' || ruleId.includes('LEGAL_BASIS') || msg.includes('Căn cứ')) return 'Căn cứ ban hành';
  if (comp === 'ADDRESSEE' || ruleId.includes('ADDRESSEE') || msg.includes('Kính gửi')) return 'Kính gửi';
  if (comp === 'RECIPIENTS' || ruleId.includes('RECIPIENTS') || msg.includes('Nơi nhận')) return 'Nơi nhận';
  if (comp === 'SIGNER_ROLE' || comp === 'SIGNER' || ruleId.includes('SIGNER') || msg.includes('người ký') || msg.includes('Chức vụ')) return 'Người ký';
  if (comp === 'PAGE' || ruleId.startsWith('PAGE.') || msg.includes('khổ giấy') || msg.includes('lề')) return 'Khổ giấy & Căn lề';
  if (comp === 'BODY' || ruleId.startsWith('BODY.') || msg.includes('nội dung')) return 'Thân bài';
  return 'Thể thức khác';
}

function getOrgBadgeClass(org: TemplateOrganization | string): string {
  switch (org) {
    case 'TVCI':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'IEMM':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'TKV':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'DANG':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function Sidebar({
  isOpen,
  activeTab,
  onTabChange,
  onClose,
  width,
  isGuest = false,
  issueCount = 0,
  healthScore,
  lastEvaluatedAt = null,
  issues = [],
  onApplySafeFix,
  onFixIssue,
  editor,
  onApplyTemplate,
  currentDocument,
  onOpenDriveDocument,
  onApplyPersonalTemplate,
  onOpenCommonTemplates,
  onClearGuestData,
  useKnowledgeInAi,
  onToggleKnowledgeInAi,
  selectedContextItems = [],
  onSelectedContextItemsChange,
  selectedContext,
  onRemoveSelectedContextItem,
  onSelectedContextConsumed,
  spellcheckIssues = [],
  selectedSpellcheckIssueId,
  userDictionaryWords = [],
  spellcheckLoading = false,
  spellcheckError,
  onSelectSpellcheckIssue,
  onApplySpellcheckSuggestion,
  onIgnoreSpellcheckIssue,
  onAddSpellcheckTerm,
  onRemoveSpellcheckTerm,
  selectedTemplate: selectedTemplateProp,
  onSelectTemplate: onSelectTemplateProp,
  formValues: formValuesProp,
  onFormValuesChange: onFormValuesChangeProp,
  draftsByTemplate: draftsByTemplateProp,
  onDraftsByTemplateChange: onDraftsByTemplateChangeProp,
}: SidebarProps) {
  // Template tab internal state
  const [templateSearch, setTemplateSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedOrg, setSelectedOrg] = useState<string>('all');

  // Internal fallback state for isolated testing
  const [internalSelectedTemplate, setInternalSelectedTemplate] = useState<AdministrativeTemplate | null>(null);
  const [internalFormValues, setInternalFormValues] = useState<TemplateFormValues>({});
  const [internalDrafts, setInternalDrafts] = useState<Record<string, TemplateFormValues>>({});

  const selectedTemplate = selectedTemplateProp !== undefined ? selectedTemplateProp : internalSelectedTemplate;
  const formValues = formValuesProp !== undefined ? formValuesProp : internalFormValues;
  const draftsByTemplate = draftsByTemplateProp !== undefined ? draftsByTemplateProp : internalDrafts;

  const setSelectedTemplate = useCallback((template: AdministrativeTemplate | null) => {
    if (onSelectTemplateProp) onSelectTemplateProp(template);
    if (selectedTemplateProp === undefined) setInternalSelectedTemplate(template);
  }, [onSelectTemplateProp, selectedTemplateProp]);

  const setFormValues = useCallback((updater: TemplateFormValues | ((prev: TemplateFormValues) => TemplateFormValues)) => {
    if (onFormValuesChangeProp) {
      if (typeof updater === 'function') {
        onFormValuesChangeProp(updater(formValues));
      } else {
        onFormValuesChangeProp(updater);
      }
    }
    if (formValuesProp === undefined) {
      setInternalFormValues(updater);
    }
  }, [formValues, formValuesProp, onFormValuesChangeProp]);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isAiFillOpen, setIsAiFillOpen] = useState(false);
  const [aiFillNotes, setAiFillNotes] = useState('');
  const [isExtractingAi, setIsExtractingAi] = useState(false);

  const handleRunAiFillForTemplate = async () => {
    if (!selectedTemplate || !aiFillNotes.trim()) return;
    setIsExtractingAi(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/ai/template-fill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schemaId: selectedTemplate.schemaId,
          userNotes: aiFillNotes.trim(),
          config: { provider: 'mock', apiKey: 'mock' },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Trích xuất dữ liệu thất bại');
      const extractedCount = Object.keys(data.fields || {}).length;
      if (extractedCount > 0) {
        setFormValues((prev) => ({ ...prev, ...data.fields }));
        setFeedback({
          type: 'success',
          message: `AI đã tự động trích xuất ${extractedCount} trường. Hãy kiểm tra các trường bên dưới trước khi tạo hoặc chèn vào văn bản.`,
        });
        setIsAiFillOpen(false);
      } else {
        setFeedback({
          type: 'error',
          message: 'Không tìm thấy dữ liệu phù hợp từ ghi chú để điền vào các trường của mẫu này.',
        });
      }
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Lỗi kết nối dịch vụ AI trích xuất mẫu',
      });
    } finally {
      setIsExtractingAi(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;

      const target = event.target;
      if (
        target instanceof Element &&
        target.closest('input, textarea, select, [contenteditable="true"], [role="dialog"], [aria-modal="true"]')
      ) {
        return;
      }

      if (window.matchMedia?.('(min-width: 1280px)').matches) return;
      onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const effectiveIssueCount = issues.length > 0 ? issues.length : issueCount;
  const hasValidHealthScore =
    typeof healthScore === 'number' && Number.isFinite(healthScore) && healthScore >= 0 && healthScore <= 100;
  const hasCompletedAudit = Boolean(lastEvaluatedAt) || hasValidHealthScore;
  const displayedHealthScore = hasValidHealthScore
    ? `${healthScore}%`
    : lastEvaluatedAt
      ? 'Chưa đủ dữ liệu'
      : 'Chưa đánh giá';
  const canApplySafeFix = issues.some((issue) => issue.autoFixable) && Boolean(onApplySafeFix);

  // Filter templates list
  const filteredTemplates = searchTemplates(templateSearch, {
    category: selectedCategory === 'all' ? undefined : (selectedCategory as TemplateCategory),
    organization: selectedOrg === 'all' ? undefined : (selectedOrg as TemplateOrganization),
  });

  const handleSelectTemplate = (template: AdministrativeTemplate) => {
    if (!isOfficialTemplateVerified(template)) return;

    // 1. Save current template draft if active
    if (selectedTemplate) {
      const updatedDrafts = { ...draftsByTemplate, [selectedTemplate.id]: formValues };
      if (onDraftsByTemplateChangeProp) onDraftsByTemplateChangeProp(updatedDrafts);
      else setInternalDrafts(updatedDrafts);
    }

    // 2. Migrate form values from previous template to next template
    const nextValues = migrateFormValuesAcrossTemplates(
      formValues,
      template,
      draftsByTemplate[template.id]
    );

    setSelectedTemplate(template);
    setFormValues(nextValues);
    setFeedback(null);
  };

  const handleFieldChange = (fieldId: string, value: TemplateFormValue) => {
    setFormValues((prev) => {
      const semanticKey = getSemanticFieldKey(fieldId);
      if (semanticKey === 'place' || semanticKey === 'NGAY_BAN_HANH') {
        const next = { ...prev };
        for (const alias of SEMANTIC_FIELD_SYNONYMS[semanticKey]) delete next[alias];
        next[semanticKey] = value;
        return next;
      }
      return { ...prev, [fieldId]: value };
    });
  };

  const handleRepeatableChange = (fieldId: string, index: number, value: string) => {
    setFormValues((prev) => {
      const currentList: string[] = Array.isArray(prev[fieldId]) ? [...prev[fieldId]] : [];
      currentList[index] = value;
      return {
        ...prev,
        [fieldId]: currentList,
      };
    });
  };

  const handleAddRepeatableRow = (fieldId: string) => {
    setFormValues((prev) => {
      const currentList: string[] = Array.isArray(prev[fieldId]) ? [...prev[fieldId]] : [];
      currentList.push('');
      return {
        ...prev,
        [fieldId]: currentList,
      };
    });
  };

  const handleRemoveRepeatableRow = (fieldId: string, index: number) => {
    setFormValues((prev) => {
      const currentList: string[] = Array.isArray(prev[fieldId]) ? [...prev[fieldId]] : [];
      currentList.splice(index, 1);
      return {
        ...prev,
        [fieldId]: currentList,
      };
    });
  };

  // Tier 1: Insert full document template
  const handleInsertFullTemplate = () => {
    if (!selectedTemplate || !isOfficialTemplateVerified(selectedTemplate)) return;

    try {
      if (
        editor?.commands?.setContent &&
        !editor.isEmpty &&
        !window.confirm(
          'Thay thế toàn bộ nội dung? Tài liệu hiện tại có nội dung và thao tác này có thể làm mất phần chưa lưu. Bạn có muốn tiếp tục không?',
        )
      ) {
        return;
      }

      const schema = getFormSchema(selectedTemplate.schemaId);
      const templateValues = schema
        ? normalizeTemplateFormValues(schema, formValues)
        : formValues;
      const doc = renderTemplateToTiptapDoc(selectedTemplate, templateValues);

      if (editor?.commands?.setContent) {
        editor.commands.setContent(doc, { emitUpdate: true });
      }

      if (onApplyTemplate) {
        onApplyTemplate(selectedTemplate.id, templateValues, 'insert');
      }

      setFeedback({
        type: 'success',
        message: `Đã chèn toàn bộ biểu mẫu "${selectedTemplate.name}" thành công!`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: `Lỗi chèn biểu mẫu: ${err instanceof Error ? err.message : 'Không rõ nguyên nhân'}`,
      });
    }
  };

  // Tier 2: Dynamic field fill
  const handleFillFieldsOnly = () => {
    if (!selectedTemplate || !isOfficialTemplateVerified(selectedTemplate)) return;

    try {
      const schema = getFormSchema(selectedTemplate.schemaId);
      const templateValues = schema
        ? normalizeTemplateFormValues(schema, formValues)
        : formValues;
      if (editor) {
        applyTemplateFieldsToEditor(editor, templateValues);
      }

      if (onApplyTemplate) {
        onApplyTemplate(selectedTemplate.id, templateValues, 'fill');
      }

      setFeedback({
        type: 'success',
        message: 'Đã cập nhật các trường vào tài liệu hiện tại!',
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: `Lỗi cập nhật trường: ${err instanceof Error ? err.message : 'Không rõ nguyên nhân'}`,
      });
    }
  };

  const currentSchema = selectedTemplate ? getFormSchema(selectedTemplate.schemaId) : undefined;

  const tabOrder: SidebarTab[] = ['audit', 'spellcheck', 'personal', 'templates', 'ai'];
  const tabDetails: Record<SidebarTab, {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    issueCount?: number;
  }> = {
    audit: { label: 'Chuẩn hóa', icon: ShieldCheck, issueCount: effectiveIssueCount },
    spellcheck: { label: 'Chính tả', icon: Languages, issueCount: spellcheckIssues.length },
    personal: { label: 'Thư viện', icon: FolderOpen },
    templates: { label: 'Biểu mẫu', icon: LayoutTemplate },
    ai: { label: 'AI Trợ lý', icon: Sparkles },
  };
  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, tab: SidebarTab) => {
    let nextIndex = tabOrder.indexOf(tab);

    if (event.key === 'ArrowRight') nextIndex = (nextIndex + 1) % tabOrder.length;
    else if (event.key === 'ArrowLeft') nextIndex = (nextIndex - 1 + tabOrder.length) % tabOrder.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = tabOrder.length - 1;
    else return;

    event.preventDefault();
    const nextTab = tabOrder[nextIndex];
    onTabChange(nextTab);
    document.getElementById(`workspace-tab-${nextTab}`)?.focus();
  };

  return (
    <>
      <button
        type="button"
        data-testid="sidebar-backdrop"
        aria-hidden="true"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 z-30 bg-slate-950/35 backdrop-blur-[1px] xl:hidden"
      />
      <aside
        id="workspace-sidebar"
        aria-label="Bảng công cụ"
        style={width && width !== 336 ? ({ '--sidebar-width': `${width}px` } as React.CSSProperties) : undefined}
        className={cn(
          'fixed top-[5.5rem] bottom-0 left-0 z-40 flex h-[calc(100dvh-5.5rem)] min-h-0 w-[min(88vw,360px)] min-w-0 shrink-0 flex-col overflow-x-hidden border-r border-slate-200 bg-white shadow-xl transition-transform duration-200 xl:static xl:inset-auto xl:z-auto xl:h-full xl:w-[336px] xl:shadow-none',
          width && width !== 336 && 'xl:!w-[var(--sidebar-width)]',
        )}
      >
      {/* 5-Tab Header Bar */}
      <div className="relative h-[62px] min-w-0 shrink-0 border-b border-slate-200 bg-slate-50/70 px-1.5">
        <div role="tablist" aria-label="Điều hướng công cụ" className="absolute bottom-0 left-1 right-12 grid h-11 grid-cols-5 sm:left-1 sm:right-1 sm:h-10">
          {tabOrder.map((tab) => {
            const { label, icon: Icon, issueCount: tabIssueCount } = tabDetails[tab];
            const isActive = activeTab === tab;

            return (
              <button
                key={tab}
                type="button"
                id={`workspace-tab-${tab}`}
                role="tab"
                aria-label={label}
                aria-selected={isActive}
                aria-controls="workspace-panel"
                tabIndex={isActive ? 0 : -1}
                onKeyDown={(event) => handleTabKeyDown(event, tab)}
                onClick={() => onTabChange(tab)}
                className={cn(
                  'relative flex h-11 min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-md px-0 text-[10px] font-semibold leading-none transition-colors sm:h-10 sm:min-h-10 sm:text-[11px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-inset',
                  isActive
                    ? 'bg-primary-50 text-primary-700 shadow-2xs ring-1 ring-primary-200'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                )}
              >
                <Icon className={cn('h-3.5 w-3.5 shrink-0', isActive ? 'text-primary-600' : 'text-slate-500')} />
                <span className="whitespace-nowrap text-center leading-none">{label}</span>
                {tabIssueCount !== undefined && tabIssueCount > 0 && (
                  <span className="absolute right-0 top-0 z-10 -translate-y-1/4 rounded-full bg-rose-100 px-1 py-0.5 text-[9px] font-bold leading-none text-rose-700">
                    {tabIssueCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Close Button */}
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Đóng bảng công cụ" title="Đóng bảng công cụ" className="absolute right-2 top-0 h-10 w-10 shrink-0 sm:h-6 sm:w-6">
          <ChevronLeft className="w-3.5 h-3.5 text-slate-500" />
        </Button>
      </div>

      {/* Tab Panel Content Container */}
      <div
        id="workspace-panel"
        role="tabpanel"
        aria-labelledby={`workspace-tab-${activeTab}`}
        tabIndex={0}
        className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500 sm:p-4"
      >
        {/* ================================================================= */}
        {/* Tab 1: Audit                                                      */}
        {/* ================================================================= */}
        {activeTab === 'audit' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>
                <div className="text-xs text-slate-500 font-medium">Điểm chuẩn thể thức</div>
                <div className="text-2xl font-bold text-slate-900">{displayedHealthScore}</div>
              </div>
              <Button
                variant="action"
                size="sm"
                className="gap-1.5"
                onClick={onApplySafeFix}
                disabled={!canApplySafeFix}
              >
                <Wrench className="w-3.5 h-3.5" />
                Sửa an toàn
              </Button>
            </div>

            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Danh sách phát hiện ({effectiveIssueCount})
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Kết quả kiểm tra chỉ hỗ trợ rà soát, không thay thế thẩm định thủ công.
            </p>

            {effectiveIssueCount === 0 ? (
              <div className="text-center py-10 px-4 text-slate-500 space-y-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                  <Info className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-semibold text-slate-800">
                    {hasCompletedAudit ? 'Chưa phát hiện lỗi trong phạm vi kiểm tra' : 'Chưa có kết quả kiểm tra'}
                  </h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    {hasCompletedAudit
                      ? 'Kết quả này chỉ phản ánh các nội dung đã kiểm tra và không xác nhận văn bản đạt chuẩn hoặc đủ điều kiện ban hành.'
                      : 'Kết quả kiểm tra sẽ xuất hiện tại đây sau khi hoàn tất đánh giá tài liệu.'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 text-xs">
                {issues.length > 0 ? (
                  issues.map((iss, idx) => {
                    const isCritical = iss.severity === 'error';
                    const isMajor = iss.severity === 'warning';
                    const elemType = resolveElementType(iss);

                    return (
                      <div
                        key={iss.id || `issue-${idx}`}
                        className={cn(
                          'p-3 rounded-lg border transition-all duration-150 bg-white hover:shadow-xs space-y-2',
                          isCritical
                            ? 'border-rose-200 bg-rose-50/20'
                            : isMajor
                            ? 'border-amber-200 bg-amber-50/20'
                            : 'border-slate-200 bg-slate-50/20'
                        )}
                      >
                        {/* Header row: Severity Badge + Element Tag */}
                        <div className="flex items-center justify-between gap-1 flex-wrap">
                          <div className="flex items-center gap-1.5">
                            {isCritical ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-rose-100 text-rose-800 border border-rose-200">
                                <AlertCircle className="w-3 h-3 text-rose-600" />
                                Nghiêm trọng
                              </span>
                            ) : isMajor ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                                <AlertTriangle className="w-3 h-3 text-amber-600" />
                                Cảnh báo
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                <Info className="w-3 h-3 text-slate-500" />
                                Nhẹ
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                              {elemType}
                            </span>
                          </div>

                          {iss.autoFixable && (
                            <span className="text-[10px] text-emerald-600 font-medium flex items-center gap-0.5">
                              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                              Có thể tự sửa
                            </span>
                          )}
                        </div>

                        {/* Message description */}
                        <div>
                          <p className="break-words font-semibold text-slate-900 leading-snug">{iss.message}</p>
                          {(iss.actual !== undefined || iss.expected !== undefined) && (
                            <div className="mt-1 text-[11px] text-slate-500 bg-white/80 rounded px-2 py-1 border border-slate-100">
                              {iss.actual !== undefined && (
                                <div>
                                  Hiện tại: <strong className="break-words text-rose-600">{String(iss.actual)}</strong>
                                </div>
                              )}
                              {iss.expected !== undefined && (
                                <div>
                                  Quy định: <strong className="break-words text-emerald-700">{String(iss.expected)}</strong>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Action row */}
                        <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                          {iss.autoFixable && onFixIssue ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onFixIssue(iss)}
                              className="h-6 px-2 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50 border-emerald-300 gap-1"
                            >
                              <Wrench className="w-3 h-3 text-emerald-600" />
                              Sửa mục này
                            </Button>
                          ) : !iss.autoFixable ? (
                            <span className="text-[11px] text-slate-400 italic">
                              Cần chỉnh sửa thủ công
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">
                              Chưa có thao tác sửa cho mục này
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-md space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                      <Info className="w-3.5 h-3.5 text-amber-600" />
                      Thiếu dữ liệu chi tiết
                    </div>
                    <p className="text-amber-800 text-[11px]">
                      Có {effectiveIssueCount} phát hiện được báo cáo nhưng chưa có dữ liệu chi tiết để hiển thị. Hãy chạy lại kiểm tra để xem nội dung từng mục.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'spellcheck' && (
          <SpellcheckPanel
            issues={spellcheckIssues}
            userWords={userDictionaryWords}
            selectedIssueId={selectedSpellcheckIssueId}
            isLoading={spellcheckLoading}
            error={spellcheckError}
            onSelectIssue={(issue) => onSelectSpellcheckIssue?.(issue)}
            onApplySuggestion={(issue, suggestion) => onApplySpellcheckSuggestion?.(issue, suggestion)}
            onIgnoreOnce={(issue) => onIgnoreSpellcheckIssue?.(issue)}
            onAddToDictionary={(issue) => onAddSpellcheckTerm?.(issue)}
            onRemoveFromDictionary={(term) => onRemoveSpellcheckTerm?.(term)}
          />
        )}

        {/* ================================================================= */}
        {/* Tab 2: Templates                                                  */}
        {/* ================================================================= */}
        {activeTab === 'templates' && (
          <div className="space-y-3.5 text-xs">
            {/* View A: Template Catalog Browser */}
            {!selectedTemplate ? (
              <>
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Kho biểu mẫu chính thức đã xác minh ({filteredTemplates.length} mẫu)
                  </div>
                </div>

                {/* Search Bar */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Tìm kiếm mẫu biểu (vd: công văn, quyết định...)"
                    value={templateSearch}
                    onChange={(e) => setTemplateSearch(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-1 focus:ring-primary-500 text-slate-800"
                  />
                  {templateSearch && (
                    <button
                      type="button"
                      onClick={() => setTemplateSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Category Filter Pills */}
                <div className="flex flex-wrap items-center gap-1 pb-1 text-[11px]">
                  {[
                    { id: 'all', label: 'Tất cả' },
                    { id: 'cong_van', label: 'Công văn' },
                    { id: 'quyet_dinh', label: 'Quyết định' },
                    { id: 'thong_bao', label: 'Thông báo' },
                    { id: 'to_trinh', label: 'Tờ trình' },
                    { id: 'bieu_mau_noi_bo', label: 'Nội bộ' },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      aria-pressed={selectedCategory === cat.id}
                      className={cn(
                        'px-2 py-1 rounded whitespace-nowrap transition-colors font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
                        selectedCategory === cat.id
                          ? 'bg-primary-50 text-primary-700 font-semibold border border-primary-200'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      )}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* Organization Filter */}
                <div className="flex flex-wrap items-center gap-1 text-[10px]">
                  <span className="text-slate-400 font-medium">Đơn vị:</span>
                  {['all', 'TVCI', 'IEMM', 'TKV', 'DANG'].map((org) => (
                    <button
                      key={org}
                      type="button"
                      onClick={() => setSelectedOrg(org)}
                      aria-pressed={selectedOrg === org}
                      className={cn(
                        'px-1.5 py-0.5 rounded font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
                        selectedOrg === org
                          ? 'bg-slate-800 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      )}
                    >
                      {org === 'all' ? 'Tất cả' : org}
                    </button>
                  ))}
                </div>

                {/* Template Cards List */}
                <div className="space-y-2 pt-1">
                  {filteredTemplates.length === 0 ? (
                    <div role="status" data-testid="official-template-empty" className="text-center py-8 text-xs text-slate-500">
                      <p className="mb-2 font-semibold text-amber-800">Hiện chưa có biểu mẫu chính thức nào được xác minh nguồn canonical.</p>
                      <p>Các mẫu chưa có nguồn chuẩn hoặc có trạng thái quarantine không thể chọn hay chèn.</p>
                      {templateSearch && <p className="mt-2 text-slate-400">Không tìm thấy biểu mẫu phù hợp với từ khóa.</p>}
                    </div>
                  ) : (
                    filteredTemplates.map((template) => (
                      <button
                        key={template.id}
                        type="button"
                        disabled={!isOfficialTemplateVerified(template)}
                        data-testid={`template-card-${template.id}`}
                        onClick={() => handleSelectTemplate(template)}
                        className="block w-full text-left min-w-0 p-3 border border-slate-200 rounded-lg hover:border-primary-400 hover:shadow-xs cursor-pointer transition-all bg-white group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
                      >
                        <span className="flex min-w-0 items-start justify-between gap-2 mb-1">
                          <span className="min-w-0 flex-1 break-words font-semibold text-xs text-slate-800 group-hover:text-primary-600 transition-colors flex items-start gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                            {template.name}
                          </span>
                          <span
                            className={cn(
                              'max-w-full shrink-0 text-[9px] px-1.5 py-0.5 rounded font-bold uppercase border',
                              getOrgBadgeClass(template.organization)
                            )}
                          >
                            {template.organization}
                          </span>
                        </span>
                        <span className="block text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                          {template.description}
                        </span>
                        <span className="mt-1 block text-[10px] font-medium text-emerald-700">
                          Đã xác minh • {template.verification.canonicalSource?.name}
                          {template.verification.canonicalSource?.version ? ` • ${template.verification.canonicalSource.version}` : ''}
                        </span>
                        <span className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-400 pt-1 border-t border-slate-100">
                          <span className="min-w-0 break-words bg-slate-50 px-1 rounded">{template.vietnameseCategory}</span>
                          <span className="text-primary-600 font-medium group-hover:underline">Chọn mẫu →</span>
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </>
            ) : (
              /* View B: Dynamic Form Fill View */
              <div className="space-y-4">
                {/* Navigation & Header */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <button
                    type="button"
                    onClick={() => setSelectedTemplate(null)}
                    className="flex items-center gap-1 text-xs text-primary-600 hover:text-primary-700 font-semibold cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Danh sách mẫu</span>
                  </button>
                  <span
                    className={cn(
                      'text-[9px] px-1.5 py-0.5 rounded font-bold uppercase border',
                      getOrgBadgeClass(selectedTemplate.organization)
                    )}
                  >
                    {selectedTemplate.organization}
                  </span>
                </div>

                <div className="space-y-0.5">
                  <h4 className="text-xs font-bold text-slate-900">{selectedTemplate.name}</h4>
                  <p className="mt-1 text-[10px] text-emerald-700">
                    Đã xác minh • {selectedTemplate.verification.canonicalSource?.name}
                    {selectedTemplate.verification.canonicalSource?.version ? ` • ${selectedTemplate.verification.canonicalSource.version}` : ''}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {selectedTemplate.vietnameseCategory} • {selectedTemplate.defaultProfile}
                  </p>
                </div>

                {/* Feedback Banner */}
                {feedback && (
                  <div
                    className={cn(
                      'p-2.5 rounded-lg text-xs flex items-start gap-2 border',
                      feedback.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                    )}
                  >
                    {feedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <span className="leading-snug">{feedback.message}</span>
                  </div>
                )}

                {/* AI Quick Assistant for this Template */}
                <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setIsAiFillOpen(!isAiFillOpen)}
                      className="flex items-center gap-1.5 text-xs font-bold text-indigo-900 hover:text-indigo-700 cursor-pointer"
                      data-testid="sidebar-toggle-ai-fill"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Trợ lý AI điền mẫu</span>
                      <span className="text-[10px] text-indigo-500 font-normal">
                        ({isAiFillOpen ? 'Thu gọn' : 'Mở rộng'})
                      </span>
                    </button>
                  </div>

                  {isAiFillOpen && (
                    <div className="space-y-2 pt-1 border-t border-indigo-100">
                      <p className="text-[10px] text-indigo-700 leading-snug">
                        Dán văn bản yêu cầu, email hoặc dữ kiện. AI sẽ tự động phân mảnh và điền vào các trường của biểu mẫu này.
                      </p>
                      <textarea
                        rows={3}
                        value={aiFillNotes}
                        onChange={(e) => setAiFillNotes(e.target.value)}
                        placeholder="Nhập yêu cầu hoặc dữ kiện cần điền vào mẫu..."
                        className="w-full p-2 text-xs border border-indigo-200 rounded bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        data-testid="sidebar-ai-fill-notes"
                      />
                      <Button
                        size="sm"
                        disabled={isExtractingAi || !aiFillNotes.trim()}
                        onClick={handleRunAiFillForTemplate}
                        className="w-full py-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white gap-1.5 font-medium shadow-xs"
                        data-testid="sidebar-btn-ai-fill"
                      >
                        {isExtractingAi ? (
                          <span>Đang trích xuất dữ liệu...</span>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Trích xuất vào biểu mẫu</span>
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </div>

                {/* Dynamic Fields Form */}
                <div className="space-y-3 pr-1">
                  {currentSchema?.fields.map((field) => {
                    const val = getTemplateFormFieldValue(field.id, formValues, field.aliases) ?? '';

                    if (field.type === 'date') {
                      const dateValue = typeof val === 'string' ? val : '';
                      const placeValue = String(
                        formValues.place ||
                        formValues.diaDanh ||
                        formValues.DIA_DANH ||
                        selectedTemplate?.headerSetup.defaultLocation ||
                        'Hà Nội'
                      );
                      const isAdministrativeIssueDate = field.id === 'NGAY_BAN_HANH' || field.id === 'NGAY_THANG';

                      return (
                        <div key={field.id} className="space-y-1.5 p-2.5 bg-slate-50/70 border border-slate-200 rounded-lg">
                          <label className="text-[11px] font-semibold text-slate-700 flex items-center justify-between">
                            <span>{field.label} {field.required && <span className="text-rose-500">*</span>}</span>
                            {isAdministrativeIssueDate && <span className="text-[10px] text-slate-400 font-normal">Nghị định 30/2020</span>}
                          </label>

                          <div>
                            <VietnameseDatePicker
                              id={`sidebar-field-${field.id}`}
                              value={dateValue}
                              onChange={(newVal) => handleFieldChange(field.id, newVal)}
                              place={placeValue}
                              placeholder="dd/mm/yyyy"
                            />
                          </div>

                          {/* Live Date Preview - only for administrative issue date */}
                          {isAdministrativeIssueDate && (
                            <div className="text-[11px] p-2 bg-white border border-slate-200/80 rounded text-slate-700 italic flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                              <span>
                                Xem trước: <strong>{dateValue ? formatAdministrativeDate(placeValue, dateValue) : `${placeValue}, ngày ... tháng ... năm ...`}</strong>
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    }

                    if (field.type === 'textarea') {
                      return (
                        <div key={field.id} className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-700 flex items-center justify-between">
                            <span>{field.label} {field.required && <span className="text-rose-500">*</span>}</span>
                          </label>
                          <textarea
                            rows={3}
                            value={String(val)}
                            onChange={(e) => handleFieldChange(field.id, e.target.value)}
                            placeholder={field.placeholder || `Nhập ${field.label.toLowerCase()}...`}
                            className="w-full min-h-20 px-2.5 py-2 text-base border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-primary-500 sm:min-h-0 sm:py-1.5 sm:text-xs"
                          />
                        </div>
                      );
                    }

                    if (field.type === 'repeatable') {
                      const items: string[] = Array.isArray(val) ? val : [];
                      return (
                        <div key={field.id} className="space-y-1.5 p-2.5 bg-slate-50/70 border border-slate-200 rounded-lg">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-semibold text-slate-700">
                              {field.label} {field.required && <span className="text-rose-500">*</span>}
                            </label>
                            <button
                              type="button"
                              onClick={() => handleAddRepeatableRow(field.id)}
                              className="min-h-11 text-[10px] text-primary-600 hover:text-primary-700 font-semibold flex items-center gap-0.5 cursor-pointer sm:min-h-0"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Thêm dòng</span>
                            </button>
                          </div>

                          <div className="space-y-1.5">
                            {items.map((rowItem, rIdx) => (
                              <div key={rIdx} className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={rowItem}
                                  onChange={(e) => handleRepeatableChange(field.id, rIdx, e.target.value)}
                                  placeholder={field.placeholder || `Dòng ${rIdx + 1}...`}
                                  className="flex-1 min-h-11 px-2 py-2 text-base border border-slate-200 rounded bg-white sm:min-h-0 sm:py-1 sm:text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleRemoveRepeatableRow(field.id, rIdx)}
                                  className="min-h-11 min-w-11 text-slate-400 hover:text-rose-600 p-1 cursor-pointer sm:min-h-0 sm:min-w-0"
                                  title="Xóa dòng"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }

                    interface FieldMeta {
                      tag?: string;
                      options?: Array<string | { label: string; value: string }>;
                      helpText?: string;
                      allowCustomValue?: boolean;
                    }
                    const fieldMeta = field as unknown as FieldMeta;
                    const catalogOptions = getCatalogOptionsForField(
                      field.id,
                      fieldMeta.tag,
                      fieldMeta.options
                    );

                    if (field.type === 'select' || catalogOptions) {
                      return (
                        <div key={field.id} className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-700 flex items-center justify-between">
                            <span>{field.label} {field.required && <span className="text-rose-500">*</span>}</span>
                          </label>
                          <SearchableSelect
                            id={`sidebar-select-${field.id}`}
                            value={String(val)}
                            onChange={(selected) => handleFieldChange(field.id, selected)}
                            options={catalogOptions || (Array.isArray(fieldMeta.options) ? fieldMeta.options : [])}
                            allowCustomValue={fieldMeta.allowCustomValue ?? field.type !== 'select'}
                            placeholder={field.placeholder || `Chọn hoặc nhập ${field.label.toLowerCase()}...`}
                          />
                          {fieldMeta.helpText && (
                            <small className="text-[10px] text-slate-500 block">{fieldMeta.helpText}</small>
                          )}
                        </div>
                      );
                    }

                    return (
                      <div key={field.id} className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-700 flex items-center justify-between">
                          <span>{field.label} {field.required && <span className="text-rose-500">*</span>}</span>
                        </label>
                        <input
                          type="text"
                          value={String(val)}
                          onChange={(e) => handleFieldChange(field.id, e.target.value)}
                          placeholder={field.placeholder || `Nhập ${field.label.toLowerCase()}...`}
                          className="w-full min-h-11 px-2.5 py-2 text-base sm:min-h-0 sm:py-1.5 sm:text-xs border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-primary-500"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Action Controls */}
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <Button
                    variant="action"
                    size="sm"
                    className="w-full min-h-11 gap-1.5 text-xs py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-xs sm:min-h-0"
                    onClick={handleInsertFullTemplate}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Tạo văn bản theo mẫu
                  </Button>
                  <p className="px-1 text-[10px] leading-relaxed text-slate-500">
                    Tạo tài liệu mới theo mẫu đã xác minh.
                  </p>

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full min-h-11 gap-1.5 text-xs py-2 text-slate-700 hover:bg-slate-50 font-medium sm:min-h-0"
                    onClick={handleFillFieldsOnly}
                  >
                    <Wrench className="w-3.5 h-3.5 text-primary-500" />
                    Điền vào văn bản hiện tại
                  </Button>
                  <p className="px-1 text-[10px] leading-relaxed text-slate-500">
                    Chỉ cập nhật các trường đã nhập, giữ nguyên bố cục hiện tại.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* Tab 3: AI Workspace                                               */}
        {/* ================================================================= */}
        {activeTab === 'ai' && (
          <AiWorkspacePanel editor={editor} onApplyTemplate={onApplyTemplate} selectedContext={selectedContext} selectedContextItems={selectedContextItems} onRemoveSelectedContextItem={onRemoveSelectedContextItem} onSelectedContextConsumed={onSelectedContextConsumed} />
        )}
        {activeTab === 'personal' && (
          <PersonalLibraryPanel
            isGuest={isGuest}
            currentDocument={currentDocument}
            onOpenDocument={onOpenDriveDocument}
            onApplyTemplate={onApplyPersonalTemplate}
            onOpenCommonTemplates={onOpenCommonTemplates}
            onClearGuestData={onClearGuestData}
            useKnowledgeInAi={useKnowledgeInAi}
            onToggleKnowledgeInAi={onToggleKnowledgeInAi}
            selectedContextItems={selectedContextItems}
            onSelectedContextItemsChange={onSelectedContextItemsChange}
          />
        )}
      </div>
      </aside>
    </>
  );
}
