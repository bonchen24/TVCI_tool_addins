'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  GitCompareArrows,
  LoaderCircle,
  Scissors,
  Sparkles,
  SpellCheck,
  Undo2,
  Wand2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { calculateWordDiff, DIFF_THEME } from '@/ai/diff';
import {
  AI_DRAFTING_STYLES,
  resolveCandidateFullText,
  type AiDraftingStyle,
} from '@/ai/drafting-wizard';
import { useAiRuntimeConfig } from '@/ai/runtime-config-store';
import { AiConfigurationPanel } from './AiConfigurationPanel';
import { DraftVersionHistory } from './DraftVersionHistory';
import type { WizardCandidate, WizardStep, WizardVersionEntry } from './types';

export type Step4AiAction = 'rewrite_all' | 'rewrite_selection' | 'shorten' | 'clarify';

export interface DraftRefinementStepProps {
  body: string;
  style: AiDraftingStyle;
  customStyle: string;
  instruction: string;
  candidate: WizardCandidate | null;
  history: WizardVersionEntry[];
  selectedRange: { start: number; end: number } | null;
  hasRealKey: boolean;
  loading: boolean;
  pendingStepTarget: WizardStep | null;
  onChangeBody: (value: string) => void;
  onChangeStyle: (style: AiDraftingStyle) => void;
  onChangeCustomStyle: (value: string) => void;
  onChangeInstruction: (value: string) => void;
  onSelectRange: (range: { start: number; end: number } | null) => void;
  onRunAction: (action: Step4AiAction) => void;
  onRunProofread: () => void;
  onAcceptCandidate: () => void;
  onRejectCandidate: () => void;
  onUndo: () => void;
  onRestoreVersion: (index: number) => void;
  onResolvePendingNavigation: (choice: 'accept' | 'discard' | 'stay') => void;
  onError: (message: string | null) => void;
}

export function DraftRefinementStep({
  body,
  style,
  customStyle,
  instruction,
  candidate,
  history,
  selectedRange,
  hasRealKey,
  loading,
  pendingStepTarget,
  onChangeBody,
  onChangeStyle,
  onChangeCustomStyle,
  onChangeInstruction,
  onSelectRange,
  onRunAction,
  onRunProofread,
  onAcceptCandidate,
  onRejectCandidate,
  onUndo,
  onRestoreVersion,
  onResolvePendingNavigation,
  onError,
}: DraftRefinementStepProps) {
  const { model } = useAiRuntimeConfig();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [showCandidateDiff, setShowCandidateDiff] = useState(false);

  const wordCount = body.trim() ? body.trim().split(/\s+/u).length : 0;
  const charCount = body.length;
  const hasSelection = Boolean(selectedRange && body.slice(selectedRange.start, selectedRange.end).trim());
  const selectedCharCount = hasSelection && selectedRange ? selectedRange.end - selectedRange.start : 0;

  const resolvedCandidateFull = useMemo(() => {
    if (!candidate) return '';
    return resolveCandidateFullText(body, candidate);
  }, [body, candidate]);

  const diffSpans = useMemo(() => {
    if (!candidate || !showCandidateDiff) return [];
    return calculateWordDiff(body, resolvedCandidateFull);
  }, [body, candidate, resolvedCandidateFull, showCandidateDiff]);

  const handleTextareaSelection = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    if (end > start) {
      onSelectRange({ start, end });
    } else {
      onSelectRange(null);
    }
  };

  useEffect(() => {
    const onSelectionChange = () => {
      const el = textareaRef.current;
      if (!el || document.activeElement !== el) return;
      const start = el.selectionStart ?? 0;
      const end = el.selectionEnd ?? 0;
      if (end > start) {
        onSelectRange({ start, end });
      }
    };
    document.addEventListener('selectionchange', onSelectionChange);
    return () => document.removeEventListener('selectionchange', onSelectionChange);
  }, [onSelectRange]);

  const disableAiActions = !hasRealKey || !body.trim() || Boolean(candidate) || loading;

  return (
    <section aria-labelledby="wizard-step-4" className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div>
          <h3 id="wizard-step-4" tabIndex={-1} className="text-sm font-semibold text-slate-900 focus:outline-none sm:text-base">
            Hiệu chỉnh và hoàn thiện nội dung
          </h3>
          <p className="text-xs text-slate-600">
            Chỉnh sửa trực tiếp ở khung chính hoặc dùng công cụ AI bên phải. Đề xuất AI luôn tách riêng để bạn đối chiếu trước khi chấp nhận.
          </p>
        </div>

        {history.length > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onUndo}
            disabled={loading}
            className="gap-1.5"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            Hoàn tác
          </Button>
        )}
      </div>

      {pendingStepTarget !== null && candidate && (
        <div
          role="alertdialog"
          aria-label="Xác nhận đề xuất AI đang chờ"
          className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
        >
          <span className="font-medium">
            Bạn đang có đề xuất AI chưa xử lý. Chọn cách xử lý trước khi chuyển bước:
          </span>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => onResolvePendingNavigation('accept')}
            >
              Chấp nhận &amp; tiếp tục
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onResolvePendingNavigation('discard')}
            >
              Bỏ qua đề xuất &amp; tiếp tục
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onResolvePendingNavigation('stay')}
            >
              Ở lại xem xét
            </Button>
          </div>
        </div>
      )}

      {/* 65-70% Main Editor + 30-35% AI Toolkit */}
      <div
        data-testid="step4-refinement-grid"
        className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)]"
      >
        {/* Left: Primary Content Editor (~68%) */}
        <div className="flex min-h-[16rem] flex-col gap-1.5">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
            <label htmlFor="wizard-draft-body" className="text-xs font-semibold uppercase tracking-wide text-slate-700">
              Bản nháp đang chỉnh sửa
            </label>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              {hasSelection && (
                <span className="font-medium text-primary-700">
                  Đang chọn {selectedCharCount} ký tự
                </span>
              )}
              <span>{wordCount} từ · {charCount} ký tự</span>
            </div>
          </div>

          <textarea
            ref={textareaRef}
            id="wizard-draft-body"
            data-initial-focus="true"
            aria-label="Bản nháp nội dung"
            value={body}
            onSelect={handleTextareaSelection}
            onKeyUp={handleTextareaSelection}
            onMouseUp={handleTextareaSelection}
            onChange={(event) => onChangeBody(event.target.value)}
            disabled={loading}
            className="min-h-[15rem] w-full flex-1 resize-y rounded-lg border border-slate-300 bg-white p-3.5 text-sm leading-6 text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            placeholder="Nhập hoặc chỉnh sửa trực tiếp nội dung văn bản..."
          />
        </div>

        {/* Right: AI Assistant Tools, Independent Proposal, Collapsed History */}
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto pr-1">
          {/* AI Toolkit */}
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label htmlFor="wizard-refine-style" className="text-xs font-semibold text-slate-700">
                  Phong cách viết
                </label>
                {model && (
                  <span className="text-[11px] text-slate-500">
                    {model}
                  </span>
                )}
              </div>
              <select
                id="wizard-refine-style"
                aria-label="Văn phong lần chỉnh sửa"
                value={style}
                onChange={(event) => onChangeStyle(event.target.value as AiDraftingStyle)}
                disabled={loading}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                {AI_DRAFTING_STYLES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>

              {style === 'custom' && (
                <input
                  type="text"
                  aria-label="Phong cách tùy chỉnh"
                  value={customStyle}
                  onChange={(e) => onChangeCustomStyle(e.target.value)}
                  disabled={loading}
                  placeholder="Nhập mô tả phong cách mong muốn..."
                  className="mt-1.5 h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
                />
              )}
            </div>

            <div>
              <label htmlFor="wizard-refine-instruction" className="mb-1 block text-xs font-semibold text-slate-700">
                Yêu cầu chỉnh sửa tùy chỉnh
              </label>
              <textarea
                id="wizard-refine-instruction"
                aria-label="Yêu cầu chỉnh sửa"
                value={instruction}
                onChange={(event) => onChangeInstruction(event.target.value)}
                disabled={loading}
                rows={2}
                className="w-full resize-y rounded-md border border-slate-300 bg-white p-2 text-xs leading-5 text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                placeholder="Ví dụ: rút gọn đoạn 2, làm rõ mốc thời gian, giữ nguyên mã model..."
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onRunAction('rewrite_all')}
                disabled={disableAiActions}
                className="justify-start text-xs"
              >
                {loading ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
                Viết lại toàn bộ
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onRunAction('rewrite_selection')}
                disabled={disableAiActions || !hasSelection}
                title={hasSelection ? 'Chỉ viết lại đoạn văn bản đang bôi đen' : 'Bôi đen một đoạn trong khung bên trái để dùng tính năng này'}
                className="justify-start text-xs"
              >
                <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                Viết lại đoạn đang chọn
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onRunAction('shorten')}
                disabled={disableAiActions}
                className="justify-start text-xs"
              >
                <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                Rút gọn
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onRunAction('clarify')}
                disabled={disableAiActions}
                className="justify-start text-xs"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Diễn đạt rõ ràng hơn
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRunProofread}
                disabled={disableAiActions}
                className="col-span-2 justify-start text-xs"
              >
                <SpellCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Kiểm tra chính tả
              </Button>
            </div>

            {!hasRealKey && (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] text-slate-600">
                  Chưa có khóa API để gọi AI. Bạn vẫn có thể sửa trực tiếp bên trái hoặc mở cấu hình bên dưới:
                </p>
                <AiConfigurationPanel onError={onError} />
              </div>
            )}
          </div>

          {/* Independent Candidate Proposal Card */}
          {candidate && (
            <div className="space-y-2.5 rounded-lg border border-primary-300 bg-primary-50/40 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-primary-950">
                    Đề xuất AI · {candidate.label}
                  </span>
                  <p className="text-[11px] text-primary-800">
                    {candidate.mode === 'selection'
                      ? 'Chỉ thay đoạn đang chọn; các đoạn khác được giữ nguyên.'
                      : 'Chưa áp dụng vào bản đang chỉnh sửa.'}
                  </p>
                </div>
                <button
                  type="button"
                  aria-pressed={showCandidateDiff}
                  onClick={() => setShowCandidateDiff((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded border border-primary-200 bg-white px-2 py-1 text-[11px] font-medium text-primary-800 hover:bg-primary-50"
                >
                  <GitCompareArrows className="h-3 w-3" aria-hidden="true" />
                  {showCandidateDiff ? 'Xem văn bản' : 'So sánh thay đổi'}
                </button>
              </div>

              {candidate.issues && candidate.issues.length > 0 && (
                <ul className="max-h-28 space-y-1 overflow-y-auto rounded border border-primary-200 bg-white p-2 text-[11px]">
                  {candidate.issues.map((issue, idx) => (
                    <li key={idx} className="text-slate-700">
                      <span className="line-through text-rose-700">{issue.original}</span>
                      {' → '}
                      <strong className="text-emerald-800">{issue.replacement}</strong>
                      {issue.explanation ? ` (${issue.explanation})` : ''}
                    </li>
                  ))}
                </ul>
              )}

              {showCandidateDiff ? (
                <div
                  data-testid="step4-candidate-diff"
                  className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words rounded-md border border-primary-200 bg-white p-2.5 text-xs leading-5 text-slate-900"
                >
                  {diffSpans.map((span, idx) => {
                    if (span.added) {
                      return (
                        <span
                          key={idx}
                          className="rounded px-0.5 font-medium"
                          style={{ backgroundColor: DIFF_THEME.addedBg, color: DIFF_THEME.addedColor }}
                        >
                          {span.value}
                        </span>
                      );
                    }
                    if (span.removed) {
                      return (
                        <span
                          key={idx}
                          className="rounded px-0.5 line-through opacity-85"
                          style={{ backgroundColor: DIFF_THEME.removedBg, color: DIFF_THEME.removedColor }}
                        >
                          {span.value}
                        </span>
                      );
                    }
                    return <span key={idx}>{span.value}</span>;
                  })}
                </div>
              ) : (
                <textarea
                  id="wizard-ai-candidate"
                  aria-label="Bản AI đề xuất"
                  readOnly
                  value={resolvedCandidateFull}
                  rows={5}
                  className="w-full rounded-md border border-primary-200 bg-white p-2.5 text-xs leading-5 text-slate-900"
                />
              )}

              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="primary" size="sm" onClick={onAcceptCandidate}>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Chấp nhận đề xuất
                </Button>
                <Button type="button" variant="secondary" size="sm" onClick={onRejectCandidate}>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Từ chối
                </Button>
              </div>
            </div>
          )}

          {/* Collapsed Version History */}
          <DraftVersionHistory
            history={history}
            disabled={loading}
            onRestore={onRestoreVersion}
          />
        </div>
      </div>
    </section>
  );
}
