'use client';

import React from 'react';
import { BookOpen, Edit3, ShieldCheck, X } from 'lucide-react';

export interface DocumentOnboardingCardProps {
  onSelectTemplate: () => void;
  onBlankDocument: () => void;
  onInspectDocument: () => void;
  onDismiss: () => void;
}

export const DocumentOnboardingCard: React.FC<DocumentOnboardingCardProps> = ({
  onSelectTemplate,
  onBlankDocument,
  onInspectDocument,
  onDismiss,
}) => {
  return (
    <div
      data-testid="document-onboarding-card"
      className="mx-auto my-3 w-full max-w-2xl rounded-2xl border border-indigo-100 bg-gradient-to-b from-indigo-50/60 to-white p-4 shadow-sm transition-all sm:p-5"
    >
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-indigo-100/60">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
            Bắt đầu nhanh
          </span>
          <h2 className="mt-1 text-sm font-bold text-slate-800 sm:text-base">
            Chào mừng bạn đến với TVCI DocMaster
          </h2>
          <p className="text-xs text-slate-500">
            Chọn một phương thức để bắt đầu làm việc thuận tiện nhất:
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Đóng hướng dẫn"
          title="Đóng hướng dẫn"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {/* Card 1: Chọn mẫu chuẩn */}
        <button
          type="button"
          onClick={onSelectTemplate}
          className="group flex flex-col items-start rounded-xl border border-indigo-200/80 bg-white p-3 text-left shadow-2xs transition-all hover:border-indigo-400 hover:shadow-sm cursor-pointer"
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
          className="group flex flex-col items-start rounded-xl border border-slate-200 bg-white p-3 text-left shadow-2xs transition-all hover:border-emerald-400 hover:shadow-sm cursor-pointer"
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
          className="group flex flex-col items-start rounded-xl border border-slate-200 bg-white p-3 text-left shadow-2xs transition-all hover:border-amber-400 hover:shadow-sm cursor-pointer"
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
