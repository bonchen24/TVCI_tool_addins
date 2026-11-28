'use client';

import React from 'react';
import { BookOpen, Edit3, Sparkles, Upload, X } from 'lucide-react';

export interface DocumentOnboardingCardProps {
  onOpenAiDrafting?: () => void;
  onSelectTemplate: () => void;
  onImportDocx?: () => void;
  onBlankDocument: () => void;
  onInspectDocument?: () => void;
  onDismiss: () => void;
}

export const DocumentOnboardingCard: React.FC<DocumentOnboardingCardProps> = ({
  onOpenAiDrafting,
  onSelectTemplate,
  onImportDocx,
  onBlankDocument,
  onDismiss,
}) => {
  return (
    <div
      data-testid="document-onboarding-card"
      className="mx-auto flex w-full max-w-[210mm] items-start justify-between gap-2 rounded-xl border border-slate-200/90 bg-white px-3 py-2 shadow-2xs sm:items-center"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
        <span className="mr-1 text-xs font-semibold text-slate-700">Bắt đầu nhanh:</span>
        {onOpenAiDrafting && (
          <button
            type="button"
            onClick={onOpenAiDrafting}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-primary-200 bg-primary-50 px-2.5 text-xs font-semibold text-primary-700 transition-colors hover:bg-primary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Trợ lý AI</span>
          </button>
        )}
        <button
          type="button"
          onClick={onSelectTemplate}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-primary-300 hover:bg-slate-50 hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          <BookOpen className="h-3.5 w-3.5 shrink-0 text-primary-600" aria-hidden="true" />
          <span>Chọn biểu mẫu</span>
        </button>
        {onImportDocx && (
          <button
            type="button"
            onClick={onImportDocx}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-primary-300 hover:bg-slate-50 hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <Upload className="h-3.5 w-3.5 shrink-0 text-slate-600" aria-hidden="true" />
            <span>Nhập DOCX</span>
          </button>
        )}
        <button
          type="button"
          onClick={onBlankDocument}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          <Edit3 className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
          <span>Trang trắng</span>
        </button>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Đóng hướng dẫn"
        title="Đóng thanh bắt đầu nhanh"
        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
};
