'use client';

import React, { useEffect, useRef } from 'react';
import { RotateCcw, Sparkles, X } from 'lucide-react';

export interface WizardShellProps {
  title: string;
  hasWork: boolean;
  loading: boolean;
  onClose: () => void;
  onReset: () => void;
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
  stepper: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
}

export function WizardShell({
  title,
  hasWork,
  loading,
  onClose,
  onReset,
  returnFocusRef,
  stepper,
  footer,
  children,
}: WizardShellProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const latestCloseRef = useRef(onClose);
  latestCloseRef.current = onClose;

  useEffect(() => {
    const initialFocus = dialogRef.current?.querySelector<HTMLElement>('[data-initial-focus="true"]');
    initialFocus?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        latestCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);

      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const inside = dialogRef.current.contains(document.activeElement);

      if (event.shiftKey && (document.activeElement === first || !inside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !inside)) {
        event.preventDefault();
        first.focus();
      }
    };

    const returnFocusEl = returnFocusRef?.current;
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (returnFocusEl?.isConnected) returnFocusEl.focus();
    };
  }, [returnFocusRef]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-0 sm:p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-drafting-wizard-title"
        className="flex h-[100dvh] w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-[min(92dvh,56rem)] sm:w-[min(96vw,84rem)] sm:rounded-xl sm:border sm:border-slate-200"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2
              id="ai-drafting-wizard-title"
              className="truncate text-sm font-semibold text-slate-900 sm:text-base"
            >
              {title}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {hasWork && (
              <button
                type="button"
                onClick={onReset}
                disabled={loading}
                title="Bắt đầu lại từ đầu"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:pointer-events-none disabled:opacity-50 sm:min-h-8"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Bắt đầu lại</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng trợ lý soạn thảo"
              title="Đóng"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:h-9 sm:w-9"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {stepper}

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white px-4 py-3 sm:px-6 sm:py-4">
          {children}
        </div>

        {footer}
      </div>
    </div>
  );
}
