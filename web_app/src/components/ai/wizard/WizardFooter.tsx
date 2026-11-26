'use client';

import React from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Check, LoaderCircle, Sparkles, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { WizardStep } from './types';

export interface WizardFooterProps {
  step: WizardStep;
  loading: boolean;
  loadingLabel?: string | null;
  hasWork: boolean;
  canContinue: boolean;
  canRunAi: boolean;
  error: string | null;
  onBack: () => void;
  onContinue: () => void;
  onRunInitialAi: () => void;
  onApply: () => void;
  onCancelRequest: () => void;
}

export function WizardFooter({
  step,
  loading,
  loadingLabel,
  hasWork,
  canContinue,
  canRunAi,
  error,
  onBack,
  onContinue,
  onRunInitialAi,
  onApply,
  onCancelRequest,
}: WizardFooterProps) {
  const nextLabel =
    step === 1
      ? 'Tiếp tục'
      : step === 3
        ? 'Hiệu chỉnh bản thảo'
        : step === 4
          ? 'Kiểm tra và hoàn thiện văn bản'
          : '';

  return (
    <footer className="shrink-0 border-t border-slate-200 bg-white px-4 py-2.5 sm:px-6 sm:py-3">
      {error && (
        <div
          role="alert"
          className="mb-2.5 flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span className="min-w-0 flex-1 break-words leading-5">{error}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          {step > 1 && (
            <Button
              type="button"
              variant="ghost"
              onClick={onBack}
              disabled={loading}
              className="min-h-[44px] sm:min-h-9"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Quay lại
            </Button>
          )}
          {hasWork && !loading && (
            <span className="hidden text-xs text-slate-500 md:inline">
              Bản nháp được lưu tạm trong phiên làm việc
            </span>
          )}
          {loading && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-700" aria-live="polite">
              <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              {loadingLabel || 'Đang xử lý yêu cầu AI…'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {loading && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancelRequest}
              className="min-h-[44px] border-rose-200 text-rose-700 hover:bg-rose-50 sm:min-h-9"
            >
              <XCircle className="h-4 w-4" aria-hidden="true" />
              Hủy yêu cầu
            </Button>
          )}

          {step === 2 && (
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={onContinue}
                disabled={loading || !canContinue}
                className="min-h-[44px] sm:min-h-9"
              >
                Tiếp tục soạn thủ công
              </Button>
              <Button
                type="button"
                variant="action"
                onClick={onRunInitialAi}
                disabled={loading || !canContinue || !canRunAi}
                className="min-h-[44px] sm:min-h-9"
              >
                {loading ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                )}
                Tạo bản thảo AI
              </Button>
            </>
          )}

          {(step === 1 || step === 3 || step === 4) && (
            <Button
              type="button"
              variant="primary"
              onClick={onContinue}
              disabled={loading || !canContinue}
              className="min-h-[44px] sm:min-h-9"
            >
              {nextLabel}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}

          {step === 5 && (
            <Button
              type="button"
              variant="action"
              onClick={onApply}
              disabled={loading || !canContinue}
              className="min-h-[44px] sm:min-h-9"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              Đưa vào văn bản A4
            </Button>
          )}
        </div>
      </div>
    </footer>
  );
}
