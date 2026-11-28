'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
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
  Loader2,
  LocateFixed,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { useAiRuntimeConfig } from '@/ai/runtime-config-store';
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
  isAuditing?: boolean;
  auditError?: string | null;
  onRetryAudit?: () => void;
  onLocateIssue?: (issue: ValidationIssue) => void;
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

function getOrgDisplayLabel(org: TemplateOrganization | string): string {
  if (org === 'all') return 'Tất cả';
  if (org === 'DANG') return 'Đảng';
  return org;
}

function getOrgBadgeClass(org: TemplateOrganization | string): string {
  switch (org) {
    case 'TVCI':
      return 'bg-primary-50 text-primary-700 border-primary-200';
    case 'IEMM':
      return 'bg-slate-100 text-slate-700 border-slate-200';
    case 'TKV':
      return 'bg-amber-50 text-amber-800 border-amber-200';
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
  isAuditing = false,
  auditError = null,
  onRetryAudit,
  onLocateIssue,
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
  const [auditFilter, setAuditFilter] = useState<'all' | 'fixable' | 'critical'>('all');
  const [isDrawerMode, setIsDrawerMode] = useState(false);
  const asideRef = useRef<HTMLElement>(null);
  const aiRuntime = useAiRuntimeConfig();

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(min-width: 1280px)');
    const sync = () => setIsDrawerMode(!media.matches);
    sync();
    media.addEventListener?.('change', sync);
    return () => media.removeEventListener?.('change', sync);
  }, []);

  const handleRunAiFillForTemplate = async () => {
    if (!selectedTemplate || !aiFillNotes.trim()) return;
    setIsExtractingAi(true);
    setFeedback(null);
    try {
      const hasRealKey = Boolean(aiRuntime.apiKey?.trim());
      const aiConfig = hasRealKey
        ? { provider: aiRuntime.provider, apiKey: aiRuntime.apiKey.trim(), model: aiRuntime.model || undefined }
        : { provider: 'mock', apiKey: 'mock' };
      const res = await fetch('/api/ai/template-fill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schemaId: selectedTemplate.schemaId,
          userNotes: aiFillNotes.trim(),
          config: aiConfig,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Trích xuất dữ liệu thất bại');
      const extractedCount = Object.keys(data.fields || {}).length;
      if (extractedCount > 0) {
        setFormValues((prev) => ({ ...prev, ...data.fields }));
        setFeedback({
          type: 'success',
          message: hasRealKey
            ? `AI đã trích xuất ${extractedCount} trường. Hãy kiểm tra lại trước khi chèn vào văn bản.`
            : `Đã điền thử ${extractedCount} trường (chế độ minh họa — cấu hình khóa API trong Trợ lý AI để dùng AI thật).`,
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
      if (event.key === 'Tab' && isDrawerMode && asideRef.current) {
        const focusables = Array.from(
          asideRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length > 0) {
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
            return;
          }
          if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
            return;
          }
        }
      }

      if (event.key !== 'Escape' || event.defaultPrevented) return;

      const target = event.target;
      if (
        target instanceof Element &&
        target.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]:not(#workspace-sidebar), [aria-modal="true"]:not(#workspace-sidebar)')
      ) {
        return;
      }

      if (window.matchMedia?.('(min-width: 1280px)').matches) return;
      onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isDrawerMode, onClose]);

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

  const isReviewTab = activeTab === 'audit' || activeTab === 'spellcheck';
  const totalReviewIssues = effectiveIssueCount + spellcheckIssues.length;
  const primaryTabs: Array<{
    id: SidebarTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    isSelected: boolean;
  }> = [
    { id: 'templates', label: 'Biểu mẫu', icon: LayoutTemplate, isSelected: activeTab === 'templates' },
    { id: 'audit', label: 'Rà soát', icon: ShieldCheck, badge: totalReviewIssues, isSelected: isReviewTab },
    { id: 'personal', label: 'Thư viện', icon: FolderOpen, isSelected: activeTab === 'personal' },
    { id: 'ai', label: 'AI Trợ lý', icon: Sparkles, isSelected: activeTab === 'ai' },
  ];

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, tab: SidebarTab) => {
    const order = primaryTabs.map((t) => t.id);
    let nextIndex = order.indexOf(tab);

    if (event.key === 'ArrowRight') nextIndex = (nextIndex + 1) % order.length;
    else if (event.key === 'ArrowLeft') nextIndex = (nextIndex - 1 + order.length) % order.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = order.length - 1;
    else return;

    event.preventDefault();
    const nextTab = order[nextIndex];
    onTabChange(nextTab);
    document.getElementById(`workspace-tab-${nextTab}`)?.focus();
  };

  const filteredAuditIssues = issues.filter((iss) => {
    if (auditFilter === 'fixable') return Boolean(iss.autoFixable);
    if (auditFilter === 'critical') return iss.severity === 'error';
    return true;
  });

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
        ref={asideRef}
        id="workspace-sidebar"
        role={isDrawerMode ? 'dialog' : undefined}
        aria-modal={isDrawerMode ? true : undefined}
        aria-label="Bảng công cụ"
        style={width && width !== 336 ? ({ '--sidebar-width': `${width}px` } as React.CSSProperties) : undefined}
        className={cn(
          'fixed top-[5.5rem] bottom-0 left-0 z-40 flex h-[calc(100dvh-5.5rem)] min-h-0 w-[min(88vw,360px)] min-w-0 shrink-0 flex-col overflow-x-hidden border-r border-slate-200 bg-white shadow-xl transition-transform duration-200 xl:static xl:inset-auto xl:z-auto xl:h-full xl:w-[336px] xl:shadow-none',
          width && width !== 336 && 'xl:!w-[var(--sidebar-width)]',
        )}
      >
      {/* 4-Tab Header Bar */}
      <div className="flex h-12 min-w-0 shrink-0 items-center gap-1 border-b border-slate-200 bg-slate-50/80 px-1.5">
        <div role="tablist" aria-label="Điều hướng công cụ" className="grid min-w-0 flex-1 grid-cols-4 gap-0.5">
          {primaryTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                id={`workspace-tab-${tab.id}`}
                role="tab"
                aria-label={tab.label}
                aria-selected={tab.isSelected}
                aria-controls="workspace-panel"
                tabIndex={tab.isSelected ? 0 : -1}
                onKeyDown={(event) => handleTabKeyDown(event, tab.id)}
                onClick={() => onTabChange(tab.id)}
                className={cn(
                  'relative flex h-10 min-h-10 min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-[11px] font-semibold leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-inset cursor-pointer',
                  tab.isSelected
                    ? 'bg-white text-primary-700 shadow-2xs ring-1 ring-slate-200'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                )}
              >
                <Icon className={cn('h-3.5 w-3.5 shrink-0', tab.isSelected ? 'text-primary-600' : 'text-slate-500')} />
                <span className="whitespace-nowrap text-center leading-none">{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="absolute right-0.5 top-0.5 z-10 rounded-full bg-amber-100 px-1 py-0.5 text-[10px] font-bold leading-none text-amber-800 tabular-nums">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Close Button */}
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Đóng bảng công cụ" title="Thu gọn bảng công cụ" className="h-8 w-8 shrink-0">
          <ChevronLeft className="w-4 h-4 text-slate-500" />
        </Button>
      </div>

      {/* Tab Panel Content Container */}
      <div
        id="workspace-panel"
        role="tabpanel"
        aria-labelledby={`workspace-tab-${isReviewTab ? 'audit' : activeTab}`}
        tabIndex={0}
        className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500 sm:p-3.5"
      >
        {/* ================================================================= */}
        {/* Review Sub-Navigation (Thể thức | Chính tả)                       */}
        {/* ================================================================= */}
        {isReviewTab && (
          <div className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Chế độ rà soát">
            <button
              type="button"
              onClick={() => onTabChange('audit')}
              aria-pressed={activeTab === 'audit'}
              className={cn(
                'flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                activeTab === 'audit'
                  ? 'bg-white text-primary-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              <span>Thể thức</span>
              {effectiveIssueCount > 0 && (
                <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold leading-none text-slate-700 tabular-nums">
                  {effectiveIssueCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onTabChange('spellcheck')}
              aria-pressed={activeTab === 'spellcheck'}
              className={cn(
                'flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                activeTab === 'spellcheck'
                  ? 'bg-white text-primary-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              <span>Chính tả</span>
              {spellcheckIssues.length > 0 && (
                <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold leading-none text-amber-800 tabular-nums">
                  {spellcheckIssues.length}
                </span>
              )}
            </button>
          </div>
        )}

        {/* ================================================================= */}
        {/* Tab 1: Audit                                                      */}
        {/* ================================================================= */}
        {activeTab === 'audit' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div className="min-w-0">
                <div className="text-xs text-slate-500 font-medium">Điểm chuẩn thể thức</div>
                <div className="mt-0.5 flex items-center gap-1.5 text-lg font-bold leading-tight text-slate-900 tabular-nums">
                  {isAuditing && <Loader2 className="h-4 w-4 animate-spin text-primary-600" aria-hidden="true" />}
                  <span>{displayedHealthScore}</span>
                </div>
              </div>
              <Button
                variant="action"
                size="sm"
                className="shrink-0 whitespace-nowrap gap-1.5"
                onClick={onApplySafeFix}
                disabled={!canApplySafeFix}
              >
                <Wrench className="w-3.5 h-3.5 shrink-0" />
                <span>Sửa an toàn</span>
              </Button>
            </div>

            {auditError && (
              <div role="alert" className="flex items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                <span className="min-w-0 break-words">{auditError}</span>
                {onRetryAudit && (
                  <button type="button" onClick={onRetryAudit} className="shrink-0 font-semibold underline cursor-pointer">
                    Thử lại
                  </button>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                Phát hiện ({effectiveIssueCount})
              </div>
              {issues.length > 5 && (
                <div className="flex items-center gap-1 text-[11px]">
                  {([
                    { id: 'all', label: 'Tất cả' },
                    { id: 'fixable', label: 'Tự sửa' },
                    { id: 'critical', label: 'Lỗi nặng' },
                  ] as const).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAuditFilter(item.id)}
                      className={cn(
                        'rounded px-1.5 py-0.5 font-medium cursor-pointer transition-colors',
                        auditFilter === item.id
                          ? 'bg-primary-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Hỗ trợ rà soát thể thức, không thay thế thẩm định thủ công.
            </p>

            {effectiveIssueCount === 0 ? (
              <div className="text-center py-8 px-4 text-slate-500 space-y-2.5 bg-slate-50 rounded-xl border border-slate-200">
                <div className="w-10 h-10 mx-auto rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500">
                  <Info className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-semibold text-slate-800">
                    {hasCompletedAudit ? 'Chưa phát hiện lỗi trong phạm vi kiểm tra' : 'Chưa có kết quả kiểm tra'}
                  </h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    {hasCompletedAudit
                      ? 'Kết quả chỉ phản ánh các nội dung đã kiểm tra.'
                      : 'Kết quả kiểm tra sẽ hiển thị sau khi đánh giá tài liệu.'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                {issues.length > 0 ? (
                  filteredAuditIssues.length === 0 ? (
                    <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
                      Không có mục nào thuộc bộ lọc này.
                    </p>
                  ) : (
                  filteredAuditIssues.map((iss, idx) => {
                    const isCritical = iss.severity === 'error';
                    const isMajor = iss.severity === 'warning';
                    const elemType = resolveElementType(iss);

                    return (
                      <div
                        key={iss.id || `issue-${idx}`}
                        className={cn(
                          'p-2.5 rounded-lg border transition-colors bg-white space-y-1.5',
                          isCritical
                            ? 'border-rose-200'
                            : isMajor
                            ? 'border-amber-200'
                            : 'border-slate-200'
                        )}
                      >
                        {/* Header row: Severity Badge + Element Tag */}
                        <div className="flex items-center justify-between gap-1 flex-wrap">
                          <div className="flex items-center gap-1.5">
                            {isCritical ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                                <AlertCircle className="w-3 h-3 text-rose-600" />
                                Nghiêm trọng
                              </span>
                            ) : isMajor ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                <AlertTriangle className="w-3 h-3 text-amber-600" />
                                Cảnh báo
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                <Info className="w-3 h-3 text-slate-500" />
                                Nhẹ
                              </span>
                            )}
                            <span className="px-1.5 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                              {elemType}
                            </span>
                          </div>
                        </div>

                        {/* Message description */}
                        <div>
                          <p className="break-words font-semibold text-slate-900 leading-snug">{iss.message}</p>
                          {(iss.actual !== undefined || iss.expected !== undefined) && (
                            <div className="mt-1 text-[11px] text-slate-600 bg-slate-50/80 rounded px-2 py-1 border border-slate-100">
                              {iss.actual !== undefined && (
                                <div>
                                  Hiện tại: <strong className="break-words text-rose-700">{String(iss.actual)}</strong>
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
                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                          {iss.autoFixable && onFixIssue ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onFixIssue(iss)}
                              className="h-7 px-2 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50 border-emerald-300 gap-1"
                            >
                              <Wrench className="w-3 h-3 text-emerald-600" />
                              Sửa mục này
                            </Button>
                          ) : !iss.autoFixable ? (
                            <span className="text-[11px] text-slate-500">
                              Chỉnh sửa thủ công
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-500">
                              Chưa có thao tác tự sửa
                            </span>
                          )}
                          {onLocateIssue && (
                            <button
                              type="button"
                              onClick={() => onLocateIssue(iss)}
                              className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-primary-700 hover:bg-primary-50 cursor-pointer"
                              title="Chuyển tới vị trí trên văn bản A4"
                            >
                              <LocateFixed className="h-3 w-3" />
                              <span>Đi tới</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                  )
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
                  <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                    Biểu mẫu chuẩn ({filteredTemplates.length})
                  </div>
                </div>

                {/* Search Bar */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    aria-label="Tìm kiếm biểu mẫu"
                    placeholder="Tìm biểu mẫu (công văn, quyết định...)"
                    value={templateSearch}
                    onChange={(e) => setTemplateSearch(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-1 focus:ring-primary-500 text-slate-800"
                  />
                  {templateSearch && (
                    <button
                      type="button"
                      aria-label="Xóa từ khóa tìm kiếm"
                      onClick={() => setTemplateSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Category Filter Pills */}
                <div className="flex flex-wrap items-center gap-1 pb-0.5 text-[11px]">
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
                <div className="flex flex-wrap items-center gap-1 text-[11px]">
                  <span className="text-slate-500 font-medium">Đơn vị:</span>
                  {['all', 'TVCI', 'IEMM', 'TKV', 'DANG'].map((org) => (
                    <button
                      key={org}
                      type="button"
                      onClick={() => setSelectedOrg(org)}
                      aria-pressed={selectedOrg === org}
                      className={cn(
                        'px-2 py-0.5 rounded font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
                        selectedOrg === org
                          ? 'bg-primary-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      )}
                    >
                      {getOrgDisplayLabel(org)}
                    </button>
                  ))}
                </div>

                {/* Template Cards List */}
                <div className="space-y-2 pt-0.5">
                  {filteredTemplates.length === 0 ? (
                    <div role="status" data-testid="official-template-empty" className="text-center py-8 text-xs text-slate-500">
                      <p className="mb-1 font-semibold text-slate-700">
                        {templateSearch ? 'Không tìm thấy biểu mẫu phù hợp với từ khóa.' : 'Chưa có biểu mẫu chuẩn nào được hiển thị.'}
                      </p>
                      <p className="text-[11px] text-slate-500">Chỉ các biểu mẫu đã xác minh nguồn mới có thể chọn sử dụng.</p>
                    </div>
                  ) : (
                    filteredTemplates.map((template) => (
                      <button
                        key={template.id}
                        type="button"
                        disabled={!isOfficialTemplateVerified(template)}
                        data-testid={`template-card-${template.id}`}
                        onClick={() => handleSelectTemplate(template)}
                        className="block w-full text-left min-w-0 p-2.5 border border-slate-200 rounded-lg hover:border-primary-400 hover:bg-primary-50/20 cursor-pointer transition-colors bg-white group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-1"
                      >
                        <span className="flex min-w-0 items-start justify-between gap-2">
                          <span className="min-w-0 flex-1 break-words font-semibold text-xs text-slate-800 group-hover:text-primary-700 transition-colors flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-primary-600 shrink-0" />
                            {template.name}
                          </span>
                          <span
                            className={cn(
                              'max-w-full shrink-0 text-[11px] px-1.5 py-0.5 rounded font-semibold border',
                              getOrgBadgeClass(template.organization)
                            )}
                          >
                            {getOrgDisplayLabel(template.organization)}
                          </span>
                        </span>
                        <span className="mt-1 block text-[11px] text-slate-500 line-clamp-2 leading-snug">
                          {template.description}
                        </span>
                        <span className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-500 pt-1.5 border-t border-slate-100">
                          <span className="inline-flex min-w-0 items-center gap-1 truncate text-emerald-700 font-medium">
                            <CheckCircle2 className="h-3 w-3 shrink-0" />
                            <span className="truncate">{template.vietnameseCategory}</span>
                          </span>
                          <span className="shrink-0 text-primary-600 font-semibold group-hover:underline">Chọn →</span>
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
                        aria-label="Nội dung yêu cầu để AI điền vào biểu mẫu"
                        value={aiFillNotes}
                        onChange={(e) => setAiFillNotes(e.target.value)}
                        placeholder="Nhập yêu cầu hoặc dữ kiện cần điền vào mẫu..."
                        className="w-full p-2 text-xs border border-primary-200 rounded bg-white focus:outline-none focus:ring-1 focus:ring-primary-500"
                        data-testid="sidebar-ai-fill-notes"
                      />
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={isExtractingAi || !aiFillNotes.trim()}
                        onClick={handleRunAiFillForTemplate}
                        className="w-full py-1.5 text-xs gap-1.5 font-medium shadow-xs"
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
                      const fieldInputId = `sidebar-field-${field.id}`;
                      return (
                        <div key={field.id} className="space-y-1">
                          <label htmlFor={fieldInputId} className="text-[11px] font-semibold text-slate-700 flex items-center justify-between">
                            <span>{field.label} {field.required && <span className="text-rose-500">*</span>}</span>
                          </label>
                          <textarea
                            id={fieldInputId}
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
                            <span className="text-[11px] font-semibold text-slate-700">
                              {field.label} {field.required && <span className="text-rose-500">*</span>}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAddRepeatableRow(field.id)}
                              className="min-h-11 text-[11px] text-primary-600 hover:text-primary-700 font-semibold flex items-center gap-0.5 cursor-pointer sm:min-h-0"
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
                                  aria-label={`${field.label} dòng ${rIdx + 1}`}
                                  value={rowItem}
                                  onChange={(e) => handleRepeatableChange(field.id, rIdx, e.target.value)}
                                  placeholder={field.placeholder || `Dòng ${rIdx + 1}...`}
                                  className="flex-1 min-h-11 px-2 py-2 text-base border border-slate-200 rounded bg-white sm:min-h-0 sm:py-1 sm:text-xs"
                                />
                                <button
                                  type="button"
                                  aria-label={`Xóa dòng ${rIdx + 1} của ${field.label}`}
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
                      const selectId = `sidebar-select-${field.id}`;
                      return (
                        <div key={field.id} className="space-y-1">
                          <label htmlFor={selectId} className="text-[11px] font-semibold text-slate-700 flex items-center justify-between">
                            <span>{field.label} {field.required && <span className="text-rose-500">*</span>}</span>
                          </label>
                          <SearchableSelect
                            id={selectId}
                            value={String(val)}
                            onChange={(selected) => handleFieldChange(field.id, selected)}
                            options={catalogOptions || (Array.isArray(fieldMeta.options) ? fieldMeta.options : [])}
                            allowCustomValue={fieldMeta.allowCustomValue ?? field.type !== 'select'}
                            placeholder={field.placeholder || `Chọn hoặc nhập ${field.label.toLowerCase()}...`}
                          />
                          {fieldMeta.helpText && (
                            <small className="text-[11px] text-slate-500 block">{fieldMeta.helpText}</small>
                          )}
                        </div>
                      );
                    }

                    const textFieldId = `sidebar-field-${field.id}`;
                    return (
                      <div key={field.id} className="space-y-1">
                        <label htmlFor={textFieldId} className="text-[11px] font-semibold text-slate-700 flex items-center justify-between">
                          <span>{field.label} {field.required && <span className="text-rose-500">*</span>}</span>
                        </label>
                        <input
                          id={textFieldId}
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
