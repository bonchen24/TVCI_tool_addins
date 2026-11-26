'use client';

import React from 'react';
import { BookOpen, Edit3, ShieldCheck, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export interface DocumentOnboardingCardProps {
  onOpenAiDrafting?: () => void;
  onSelectTemplate: () => void;
  onBlankDocument: () => void;
  onInspectDocument: () => void;
  onDismiss: () => void;
}

export const DocumentOnboardingCard: React.FC<DocumentOnboardingCardProps> = ({
  onOpenAiDrafting,
  onSelectTemplate,
  onBlankDocument,
  onInspectDocument,
  onDismiss,
}) => {
  return (
    <div
      data-testid="document-onboarding-card"
      className="mx-auto my-3 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all sm:p-5"
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900 sm:text-base">
            Bắt đầu soạn thảo văn bản mới
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Chọn luồng trợ lý soạn thảo chuẩn thể thức hoặc mở nhanh công cụ bên dưới.
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Đóng hướng dẫn"
          title="Đóng hướng dẫn"
          className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {onOpenAiDrafting && (
        <div className="mt-3.5 flex flex-col gap-3 rounded-xl border border-primary-200 bg-primary-50/60 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-primary-950 sm:text-sm">
              Trợ lý soạn thảo văn bản
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-primary-900/80">
              Chọn biểu mẫu chuẩn, dán nội dung thô hoặc dùng AI hỗ trợ, rà soát và xem trước A4 trước khi xuất DOCX.
            </p>
          </div>
          <Button
            type="button"
            variant="action"
            size="md"
            onClick={onOpenAiDrafting}
            className="shrink-0 gap-1.5 whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Mở Trợ lý soạn thảo
          </Button>
        </div>
      )}

      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {/* Card 1: Chọn mẫu chuẩn */}
        <button
          type="button"
          onClick={onSelectTemplate}
          className="group flex cursor-pointer flex-col items-start rounded-xl border border-slate-200 bg-white p-3 text-left shadow-2xs transition-all hover:border-indigo-400 hover:shadow-sm"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-600 group-hover:text-white">
            <BookOpen className="h-4 w-4" />
          </div>
          <h3 className="mt-2 text-xs font-bold text-slate-800 group-hover:text-indigo-600">
            1. Dùng mẫu chuẩn
          </h3>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
            Chọn mẫu Công văn, Quyết định, Tờ trình chuẩn NĐ 30/2020.
          </p>
          <span className="mt-auto pt-2 text-[10px] font-semibold text-indigo-600 group-hover:underline">
            Mở kho biểu mẫu →
          </span>
        </button>

        {/* Card 2: Soạn thảo tự do */}
        <button
          type="button"
          onClick={onBlankDocument}
          className="group flex cursor-pointer flex-col items-start rounded-xl border border-slate-200 bg-white p-3 text-left shadow-2xs transition-all hover:border-emerald-400 hover:shadow-sm"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-600 group-hover:text-white">
            <Edit3 className="h-4 w-4" />
          </div>
          <h3 className="mt-2 text-xs font-bold text-slate-800 group-hover:text-emerald-600">
            2. Soạn tự do
          </h3>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
            Trang A4 trắng tinh, thu gọn công cụ để tập trung viết.
          </p>
          <span className="mt-auto pt-2 text-[10px] font-semibold text-emerald-600 group-hover:underline">
            Bắt đầu viết ngay →
          </span>
        </button>

        {/* Card 3: Kiểm tra thể thức */}
        <button
          type="button"
          onClick={onInspectDocument}
          className="group flex cursor-pointer flex-col items-start rounded-xl border border-slate-200 bg-white p-3 text-left shadow-2xs transition-all hover:border-amber-400 hover:shadow-sm"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 transition group-hover:bg-amber-600 group-hover:text-white">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <h3 className="mt-2 text-xs font-bold text-slate-800 group-hover:text-amber-600">
            3. Rà soát thể thức
          </h3>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
            Quét lỗi thể thức & chính tả theo tiêu chuẩn hành chính.
          </p>
          <span className="mt-auto pt-2 text-[10px] font-semibold text-amber-600 group-hover:underline">
            Xem báo cáo lỗi →
          </span>
        </button>
      </div>
    </div>
  );
};
