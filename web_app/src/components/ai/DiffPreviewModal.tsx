'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  DiffAnalysisResult,
  DiffDecision,
  resolveAcceptedDiff,
  DIFF_THEME,
} from '@/ai';

export interface DiffPreviewModalProps {
  isOpen: boolean;
  diff: DiffAnalysisResult | null;
  title?: string;
  onClose: () => void;
  onApply: (acceptedText: string) => void;
}

interface DiffDecisionState {
  diff: DiffAnalysisResult | null;
  decisions: Record<string, DiffDecision>;
}

function createInitialDecisions(diff: DiffAnalysisResult | null) {
  const initial: Record<string, DiffDecision> = {};
  diff?.groups.forEach((group) => {
    initial[group.id] = 'reject';
  });
  return initial;
}

export function DiffPreviewModal({
  isOpen,
  diff,
  title = 'Xem trước thay đổi',
  onClose,
  onApply,
}: DiffPreviewModalProps) {
  const dialogContentRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [decisionState, setDecisionState] = useState<DiffDecisionState>(() => ({
    diff,
    decisions: createInitialDecisions(diff),
  }));

  useEffect(() => {
    setDecisionState({ diff, decisions: createInitialDecisions(diff) });
  }, [diff]);

  useEffect(() => {
    if (!isOpen) return;

    const previousFocus = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const getFocusableElements = () => dialogContentRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );

    getFocusableElements()?.[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key === 'Tab') {
        const focusableElements = getFocusableElements();
        if (!focusableElements?.length) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        const focusIsOutsideDialog = !dialogContentRef.current?.contains(document.activeElement);

        if (event.shiftKey && (document.activeElement === firstElement || focusIsOutsideDialog)) {
          event.preventDefault();
          lastElement.focus();
        } else if (!event.shiftKey && (document.activeElement === lastElement || focusIsOutsideDialog)) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [isOpen]);

  const decisions = decisionState.diff === diff
    ? decisionState.decisions
    : createInitialDecisions(diff);

  if (!isOpen || !diff) return null;

  const handleSetDecision = (groupId: string, decision: DiffDecision) => {
    setDecisionState({
      diff,
      decisions: { ...decisions, [groupId]: decision },
    });
  };

  const handleAcceptAll = () => {
    const updated: Record<string, DiffDecision> = {};
    diff.groups.forEach((group) => {
      updated[group.id] = 'accept';
    });
    setDecisionState({ diff, decisions: updated });
  };

  const handleKeepAll = () => {
    setDecisionState({ diff, decisions: createInitialDecisions(diff) });
  };

  const handleConfirm = () => {
    onApply(resolveAcceptedDiff(diff, decisions));
    onClose();
  };

  const acceptedCount = diff.groups.filter((group) => decisions[group.id] === 'accept').length;
  const groupCount = diff.groups.length;
  const resolvedPreview = resolveAcceptedDiff(diff, decisions);
  const confirmLabel = acceptedCount === 0
    ? 'Xác nhận · giữ nguyên văn bản'
    : `Xác nhận · áp dụng ${acceptedCount}/${groupCount} thay đổi`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-2 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="diff-dialog-title"
      aria-describedby="diff-dialog-description"
    >
      <div ref={dialogContentRef} className="my-auto flex max-h-[calc(100dvh-1rem)] min-h-0 w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl animate-in fade-in-50 zoom-in-95 sm:max-h-[90vh]">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-3 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-primary-600">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 id="diff-dialog-title" className="break-words text-sm font-semibold text-slate-800 sm:text-base">{title}</h3>
              <p id="diff-dialog-description" className="text-xs text-slate-500">
                Chỉ thay đổi khi bạn xác nhận
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-3 sm:space-y-6 sm:p-6">
          <section className="space-y-2" aria-labelledby="diff-comparison-title">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <h4 id="diff-comparison-title" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                So sánh trước và sau
              </h4>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-3 w-3 rounded border border-emerald-300 bg-emerald-100" aria-hidden="true" />
                  <span className="font-medium text-emerald-800">Thêm</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-3 w-3 rounded border border-rose-300 bg-rose-100" aria-hidden="true" />
                  <span className="font-medium text-rose-800">Bỏ</span>
                </span>
              </div>
            </div>

            <div
              className="max-h-60 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-slate-50/50 p-3 font-serif text-sm leading-relaxed sm:p-4"
              data-testid="diff-preview-content"
              aria-label="Bản so sánh có đánh dấu phần thêm và bỏ"
            >
              {diff.spans.map((span, idx) => {
                if (span.added) {
                  return (
                    <span
                      key={idx}
                      className="rounded bg-emerald-100 px-0.5 font-medium text-emerald-800"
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
                      className="rounded bg-rose-100 px-0.5 text-rose-800 line-through opacity-80"
                      style={{ backgroundColor: DIFF_THEME.removedBg, color: DIFF_THEME.removedColor }}
                    >
                      {span.value}
                    </span>
                  );
                }
                return <span key={idx} className="text-slate-800">{span.value}</span>;
              })}
            </div>
          </section>

          {groupCount > 0 && (
            <section className="space-y-2.5" aria-labelledby="diff-groups-title">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <div>
                  <h4 id="diff-groups-title" className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Duyệt từng thay đổi
                  </h4>
                  <p className="mt-1 text-xs text-slate-600" data-testid="accepted-diff-count">
                    Đã chấp nhận {acceptedCount}/{groupCount} nhóm
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <button
                    type="button"
                    onClick={handleAcceptAll}
                    className="flex items-center gap-1 rounded px-1 py-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Chấp nhận tất cả
                  </button>
                  <button
                    type="button"
                    onClick={handleKeepAll}
                    className="flex items-center gap-1 rounded px-1 py-1 text-xs font-medium text-slate-600 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Giữ nguyên tất cả
                  </button>
                </div>
              </div>

              <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                {diff.groups.map((group) => {
                  const isAccepted = decisions[group.id] === 'accept';

                  return (
                    <article
                      key={group.id}
                      className={`flex flex-col gap-3 rounded-lg border p-3 text-xs transition-colors sm:flex-row sm:items-start sm:justify-between ${
                        isAccepted
                          ? 'border-emerald-200 bg-emerald-50/40'
                          : 'border-slate-200 bg-slate-50/60'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <p className={`font-semibold ${isAccepted ? 'text-emerald-800' : 'text-slate-700'}`}>
                          {isAccepted ? 'Đã chấp nhận' : 'Đang giữ nguyên'}
                        </p>
                        {group.originalText && (
                          <p className="break-words whitespace-pre-wrap text-rose-700">
                            <span className="mr-1 font-semibold text-rose-800">Trước:</span>
                            {group.originalText}
                          </p>
                        )}
                        {group.replacementText && (
                          <p className="break-words whitespace-pre-wrap text-emerald-700">
                            <span className="mr-1 font-semibold text-emerald-800">Sau:</span>
                            {group.replacementText}
                          </p>
                        )}
                      </div>

                      <div
                        role="group"
                        aria-label={`Chọn cho thay đổi: ${group.originalText || 'không có'} → ${group.replacementText || 'không có'}`}
                        className="flex w-full shrink-0 gap-1 sm:w-auto"
                      >
                        <button
                          type="button"
                          onClick={() => handleSetDecision(group.id, 'accept')}
                          aria-pressed={isAccepted}
                          data-testid={`accept-diff-group-${group.id}`}
                          className={`flex flex-1 items-center justify-center gap-1 rounded-md border px-2.5 py-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:flex-none ${
                            isAccepted
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Chấp nhận
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetDecision(group.id, 'reject')}
                          aria-pressed={!isAccepted}
                          data-testid={`keep-diff-group-${group.id}`}
                          className={`flex flex-1 items-center justify-center gap-1 rounded-md border px-2.5 py-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:flex-none ${
                            !isAccepted
                              ? 'border-slate-500 bg-slate-200 text-slate-800'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          Giữ nguyên
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          <section className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3" aria-labelledby="resolved-preview-title">
            <h4 id="resolved-preview-title" className="text-xs font-semibold text-slate-600">
              Văn bản cuối nếu xác nhận
            </h4>
            <div
              className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words font-serif text-sm leading-relaxed text-slate-800 sm:max-h-52"
              data-testid="resolved-diff-preview"
            >
              {resolvedPreview || '(Văn bản rỗng)'}
            </div>
          </section>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/50 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-3.5">
          <Button variant="ghost" size="sm" onClick={onClose} className="w-full text-slate-600 sm:w-auto">
            Hủy
          </Button>

          <Button
            variant="action"
            size="sm"
            onClick={handleConfirm}
            aria-label={confirmLabel}
            className="w-full gap-1.5 bg-emerald-600 font-medium text-white shadow-sm hover:bg-emerald-700 sm:w-auto"
            data-testid="apply-diff-button"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
