'use client';

import React from 'react';
import { History, RotateCcw } from 'lucide-react';
import type { WizardVersionEntry } from './types';

export interface DraftVersionHistoryProps {
  history: WizardVersionEntry[];
  disabled?: boolean;
  onRestore: (index: number) => void;
}

export function DraftVersionHistory({
  history,
  disabled = false,
  onRestore,
}: DraftVersionHistoryProps) {
  if (history.length === 0) return null;

  return (
    <details
      data-testid="draft-version-history"
      className="rounded-lg border border-slate-200 bg-white"
    >
      <summary className="flex min-h-[40px] cursor-pointer items-center justify-between gap-2 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
        <span className="flex items-center gap-1.5">
          <History className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          Lịch sử phiên bản ({history.length})
        </span>
        <span className="text-[11px] font-normal text-slate-500">Nhấn để mở</span>
      </summary>

      <ul className="max-h-56 space-y-2 overflow-y-auto border-t border-slate-100 p-2.5">
        {history
          .map((entry, originalIndex) => ({ entry, originalIndex }))
          .reverse()
          .map(({ entry, originalIndex }) => (
            <li
              key={entry.id}
              className="rounded-md border border-slate-200 bg-slate-50/70 p-2.5"
            >
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-700">
                  #{originalIndex + 1} · {entry.label}
                </span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onRestore(originalIndex)}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-primary-700 hover:bg-primary-50 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:opacity-50"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Khôi phục bản này
                </button>
              </div>
              <p className="line-clamp-2 whitespace-pre-wrap text-[11px] leading-4 text-slate-600">
                {entry.content}
              </p>
            </li>
          ))}
      </ul>
    </details>
  );
}
