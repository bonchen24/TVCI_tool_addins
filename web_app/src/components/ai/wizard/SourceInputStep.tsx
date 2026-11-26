'use client';

import React from 'react';
import { AI_DRAFTING_STYLES, type AiDraftingStyle } from '@/ai/drafting-wizard';
import { isUsableAiApiKey, useAiRuntimeConfig } from '@/ai/runtime-config-store';
import { AiConfigurationPanel } from './AiConfigurationPanel';

export interface SourceInputStepProps {
  templateName: string;
  templateOrg: string;
  sourceText: string;
  style: AiDraftingStyle;
  customStyle: string;
  loading: boolean;
  staleNotice?: {
    show: boolean;
    onRegenerateAi: () => void;
    onRefreshFromSource: () => void;
    onKeepCurrentDraft: () => void;
  };
  onChangeTemplate: () => void;
  onChangeSourceText: (value: string) => void;
  onChangeStyle: (style: AiDraftingStyle) => void;
  onChangeCustomStyle: (value: string) => void;
  onError: (message: string | null) => void;
}

export function SourceInputStep({
  templateName,
  templateOrg,
  sourceText,
  style,
  customStyle,
  loading,
  staleNotice,
  onChangeTemplate,
  onChangeSourceText,
  onChangeStyle,
  onChangeCustomStyle,
  onError,
}: SourceInputStepProps) {
  const { apiKey } = useAiRuntimeConfig();
  const hasRealKey = isUsableAiApiKey(apiKey);
  const selectedStyleMeta = AI_DRAFTING_STYLES.find((s) => s.id === style);

  return (
    <section aria-labelledby="wizard-step-2" className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
      {/* Compact 1-line active template indicator */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
        <div className="min-w-0">
          <span className="text-slate-600">Biểu mẫu đang dùng: </span>
          <strong className="text-slate-900">{templateName}</strong>
          <span className="ml-1 text-slate-500">({templateOrg})</span>
        </div>
        <button
          type="button"
          onClick={onChangeTemplate}
          disabled={loading}
          className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:opacity-50"
        >
          Đổi biểu mẫu
        </button>
      </div>

      {staleNotice?.show && (
        <div
          role="status"
          className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950"
        >
          <span>
            Nội dung nguồn đã thay đổi sau khi tạo bản nháp trước đó. Chọn cách xử lý trước khi tiếp tục:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {hasRealKey && (
              <button
                type="button"
                onClick={staleNotice.onRegenerateAi}
                disabled={loading}
                className="rounded bg-amber-700 px-2.5 py-1 font-medium text-white hover:bg-amber-800"
              >
                Tạo lại bản thảo AI
              </button>
            )}
            <button
              type="button"
              onClick={staleNotice.onRefreshFromSource}
              disabled={loading}
              className="rounded border border-amber-300 bg-white px-2.5 py-1 font-medium text-amber-900 hover:bg-amber-100"
            >
              Cập nhật theo nguồn mới
            </button>
            <button
              type="button"
              onClick={staleNotice.onKeepCurrentDraft}
              disabled={loading}
              className="rounded px-2 py-1 text-amber-800 hover:underline"
            >
              Giữ bản đang sửa
            </button>
          </div>
        </div>
      )}

      {/* Primary Free-form Input Area (takes majority of modal space) */}
      <div className="flex min-h-[14rem] flex-1 flex-col">
        <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
          <label
            htmlFor="wizard-source"
            id="wizard-step-2"
            tabIndex={-1}
            className="text-sm font-semibold text-slate-900 focus:outline-none"
          >
            Nội dung nguồn, ghi chú hoặc ý tưởng văn bản
          </label>
          <span className="text-xs text-slate-500">
            Không cần nhập các trường thể thức ở bước này
          </span>
        </div>

        <textarea
          id="wizard-source"
          data-initial-focus="true"
          aria-label="Nội dung nguồn"
          value={sourceText}
          onChange={(event) => onChangeSourceText(event.target.value)}
          disabled={loading}
          className="min-h-[13rem] w-full flex-1 resize-y rounded-lg border border-slate-300 bg-white p-3.5 text-sm leading-6 text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          placeholder="Dán công văn viết sơ bộ, ghi chú, ý tưởng rời rạc, dòng Kính gửi:, số liệu, mã thiết bị, ngày tháng..."
        />
        <p className="mt-1.5 text-xs text-slate-500">
          Dòng bắt đầu bằng “Kính gửi:” hoặc “V/v:” sẽ được nhận diện sang Bước 5; ngày tiếp nhận hồ sơ luôn tách biệt với ngày ban hành.
        </p>
      </div>

      {/* Style & Collapsible AI Config */}
      <div className="shrink-0 space-y-2.5">
        <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-start">
          <div>
            <label htmlFor="wizard-style" className="mb-1 block text-xs font-semibold text-slate-700">
              Phong cách viết
            </label>
            <select
              id="wizard-style"
              aria-label="Phong cách viết"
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
            <p className="mt-1 text-[11px] text-slate-500">
              {selectedStyleMeta?.description}
            </p>
          </div>

          {style === 'custom' ? (
            <div>
              <label htmlFor="wizard-custom-style" className="mb-1 block text-xs font-semibold text-slate-700">
                Mô tả phong cách tùy chỉnh
              </label>
              <input
                id="wizard-custom-style"
                type="text"
                value={customStyle}
                onChange={(e) => onChangeCustomStyle(e.target.value)}
                disabled={loading}
                placeholder="Ví dụ: Lịch sự, nhấn mạnh tiến độ nhưng giữ sự hợp tác..."
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              />
            </div>
          ) : (
            <div className="text-xs text-slate-600 sm:pt-5">
              {hasRealKey
                ? 'AI đã sẵn sàng. Nhấn “Tạo bản thảo AI” hoặc “Tiếp tục soạn thủ công” ở thanh cuối.'
                : 'Chưa thiết lập khóa API? Mở Cấu hình AI bên dưới để nhập khóa hoặc chọn “Tiếp tục soạn thủ công”.'}
            </div>
          )}
        </div>

        <AiConfigurationPanel onError={onError} />
      </div>
    </section>
  );
}
