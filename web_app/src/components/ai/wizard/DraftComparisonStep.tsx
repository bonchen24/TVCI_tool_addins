'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, GitCompareArrows, RefreshCw, Sparkles } from 'lucide-react';
import { calculateWordDiff, DIFF_THEME } from '@/ai/diff';

export interface DraftComparisonStepProps {
  sourceText: string;
  body: string;
  usedAiForInitial: boolean;
  canRegenerate: boolean;
  loading: boolean;
  onRegenerate: () => void;
}

export function DraftComparisonStep({
  sourceText,
  body,
  usedAiForInitial,
  canRegenerate,
  loading,
  onRegenerate,
}: DraftComparisonStepProps) {
  const [mobileTab, setMobileTab] = useState<'source' | 'draft'>('draft');
  const [showDiff, setShowDiff] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const diffSpans = useMemo(() => {
    if (!showDiff) return [];
    return calculateWordDiff(sourceText, body);
  }, [showDiff, sourceText, body]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(body);
      setCopied(true);
    } catch {
      // Clipboard API unavailable
    }
  };

  const draftHeading = usedAiForInitial ? 'Bản thảo AI' : 'Bản soạn thủ công';

  return (
    <section aria-labelledby="wizard-step-3" className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div>
          <h3 id="wizard-step-3" tabIndex={-1} className="text-sm font-semibold text-slate-900 focus:outline-none sm:text-base">
            Đối chiếu nội dung nguồn và bản thảo
          </h3>
          <p className="text-xs text-slate-600">
            {usedAiForInitial
              ? 'Nội dung gốc được bảo toàn bên trái. Kiểm tra kỹ tên riêng, số liệu, mã thiết bị và ngày tháng.'
              : 'Đang ở chế độ soạn thủ công. Nội dung nguồn được giữ nguyên để bạn chỉnh sửa ở bước tiếp theo.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={showDiff}
            onClick={() => setShowDiff((prev) => !prev)}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:min-h-8 ${
              showDiff
                ? 'border-primary-300 bg-primary-50 text-primary-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
            Hiển thị khác biệt
          </button>

          <button
            type="button"
            onClick={() => { void handleCopy(); }}
            disabled={!body.trim()}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:opacity-50 sm:min-h-8"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span>Đã sao chép</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sao chép</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRegenerate}
            disabled={!canRegenerate || loading}
            title={canRegenerate ? 'Tạo lại bản thảo AI mới từ nội dung nguồn' : 'Nhập khóa API ở Bước 2 để tạo lại bằng AI'}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-8"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Tạo lại bản thảo</span>
          </button>
        </div>
      </div>

      {/* Mobile Tabs */}
      <div
        role="tablist"
        aria-label="Chuyển nội dung đối chiếu"
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            setMobileTab((prev) => (prev === 'source' ? 'draft' : 'source'));
          }
        }}
        className="grid shrink-0 grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 md:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'source'}
          onClick={() => setMobileTab('source')}
          className={`min-h-[38px] rounded-md px-2 text-xs font-medium transition-colors ${
            mobileTab === 'source' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
          }`}
        >
          Nội dung nguồn
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'draft'}
          onClick={() => setMobileTab('draft')}
          className={`min-h-[38px] rounded-md px-2 text-xs font-medium transition-colors ${
            mobileTab === 'draft' ? 'bg-white text-primary-800 shadow-2xs' : 'text-slate-600'
          }`}
        >
          {draftHeading}
        </button>
      </div>

      {/* Full-Height Comparison Panes */}
      <div className="grid min-h-0 flex-1 gap-4 md:grid-cols-2">
        <div className={`min-h-0 flex-col gap-1.5 ${mobileTab === 'source' ? 'flex' : 'hidden md:flex'}`}>
          <div className="flex shrink-0 items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Nội dung nguồn
            </span>
            <span className="text-[11px] text-slate-500">
              Chỉ đọc · luôn bảo toàn
            </span>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-6 text-slate-800">
            {sourceText}
          </div>
        </div>

        <div className={`min-h-0 flex-col gap-1.5 ${mobileTab === 'draft' ? 'flex' : 'hidden md:flex'}`}>
          <div className="flex shrink-0 items-center justify-between gap-2">
            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide ${usedAiForInitial ? 'text-primary-700' : 'text-slate-700'}`}>
              {usedAiForInitial && <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
              {draftHeading}
            </span>
            {showDiff && (
              <span className="flex items-center gap-2 text-[11px]">
                <span className="rounded px-1.5 py-0.5 font-medium" style={{ backgroundColor: DIFF_THEME.addedBg, color: DIFF_THEME.addedColor }}>
                  Thêm
                </span>
                <span className="rounded px-1.5 py-0.5 line-through" style={{ backgroundColor: DIFF_THEME.removedBg, color: DIFF_THEME.removedColor }}>
                  Bỏ
                </span>
              </span>
            )}
          </div>

          {showDiff ? (
            <div
              data-testid="step3-diff-view"
              className="min-h-0 flex-1 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-primary-200 bg-white p-3.5 text-sm leading-6 text-slate-900"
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
            <div className="min-h-0 flex-1 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-primary-200 bg-white p-3.5 text-sm leading-6 text-slate-900">
              {body}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
