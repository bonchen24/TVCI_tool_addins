'use client';

import React from 'react';
import { AlertTriangle, BookOpen, Check, LoaderCircle, X } from 'lucide-react';
import type { SpellcheckIssue } from '@/spellcheck/types';

export interface SpellcheckPanelProps {
  issues: SpellcheckIssue[];
  userWords: string[];
  selectedIssueId?: string | null;
  isLoading?: boolean;
  error?: string | null;
  onSelectIssue: (issue: SpellcheckIssue) => void;
  onApplySuggestion: (issue: SpellcheckIssue, suggestion: string) => void;
  onIgnoreOnce: (issue: SpellcheckIssue) => void;
  onAddToDictionary: (issue: SpellcheckIssue) => void;
  onRemoveFromDictionary: (term: string) => void;
}

export function SpellcheckPanel({
  issues,
  userWords,
  selectedIssueId,
  isLoading = false,
  error,
  onSelectIssue,
  onApplySuggestion,
  onIgnoreOnce,
  onAddToDictionary,
  onRemoveFromDictionary,
}: SpellcheckPanelProps) {
  const spellingIssues = issues.filter((issue) => issue.category === 'spelling');
  const presentationIssues = issues.filter((issue) => issue.category === 'presentation');
  const hasError = Boolean(error);
  const showEmptyState = !isLoading && !hasError;

  const renderIssue = (issue: SpellcheckIssue) => {
    const displayText = issue.text.trim()
      ? issue.text
      : issue.text.replace(/[ \t]/gu, (character) => character === '\t' ? '⇥' : '␣');

    return (
      <article
        key={issue.id}
        data-testid={`spellcheck-issue-${issue.id}`}
        className={`min-w-0 rounded-lg border p-2.5 ${selectedIssueId === issue.id ? 'border-primary-300 bg-primary-50/60' : 'border-slate-200 bg-white'}`}
      >
        <div className="flex min-w-0 items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="break-words text-sm font-semibold text-slate-900">{displayText}</p>
            <p className="mt-0.5 break-words text-xs leading-5 text-slate-600">{issue.message}</p>
          </div>
          <button
            type="button"
            onClick={() => onSelectIssue(issue)}
            aria-label={`Đi tới lỗi “${displayText}”`}
            disabled={isLoading}
            className="min-h-7 shrink-0 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Đi tới
          </button>
        </div>

        {issue.suggestions.length > 0 ? (
          <div className="mt-2 min-w-0" role="group" aria-label={`Gợi ý thay thế cho ${displayText}`}>
            <p className="mb-1 text-[11px] font-medium text-slate-500">Gợi ý thay thế</p>
            <div className="flex min-w-0 flex-wrap gap-1.5">
              {issue.suggestions.map((suggestion) => {
                const suggestionLabel = !suggestion
                  ? 'Xóa nội dung'
                  : /^\s+$/u.test(suggestion)
                    ? 'Gộp khoảng trắng'
                    : suggestion;
                return (
                  <button
                    type="button"
                    key={suggestion}
                    aria-label={`Sửa thành “${suggestionLabel}”`}
                    onClick={() => onApplySuggestion(issue, suggestion)}
                    disabled={isLoading}
                    className="inline-flex min-h-7 max-w-full items-center gap-1 rounded-md border border-primary-200 bg-primary-50 px-2 py-1 text-left text-xs font-semibold text-primary-800 hover:bg-primary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Check aria-hidden="true" className="h-3 w-3 shrink-0" />
                    <span className="break-words">Sửa: {suggestionLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="mt-2 text-xs text-slate-500">Chưa có gợi ý thay thế.</p>
        )}

        <div className="mt-2 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onIgnoreOnce(issue)}
            disabled={isLoading}
            className="min-h-7 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Bỏ qua
          </button>
          {issue.category === 'spelling' && (
            <button
              type="button"
              onClick={() => onAddToDictionary(issue)}
              disabled={isLoading}
              className="inline-flex min-h-7 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <BookOpen aria-hidden="true" className="h-3 w-3" />Thêm vào từ điển
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-4" aria-label="Kết quả kiểm tra chính tả" aria-busy={isLoading}>
      {isLoading && !hasError && (
        <p role="status" aria-live="polite" className="flex items-center gap-2 rounded-lg border border-primary-100 bg-primary-50 px-3 py-2 text-xs font-medium text-primary-800">
          <LoaderCircle aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
          Đang quét chính tả…
        </p>
      )}
      {hasError && (
        <div role="alert" aria-live="assertive" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <p className="font-semibold">Không thể hoàn tất kiểm tra chính tả.</p>
          <p className="mt-1 break-words">{error}</p>
        </div>
      )}
      {showEmptyState && issues.length === 0 && (
        <p role="status" aria-live="polite" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          Đã kiểm tra xong. Không phát hiện lỗi chính tả hay trình bày cơ bản.
        </p>
      )}

      <section aria-labelledby="spellcheck-spelling-heading" className="space-y-2">
        <h3 id="spellcheck-spelling-heading" className="text-xs font-bold uppercase tracking-wide text-slate-700">
          Chính tả ({spellingIssues.length})
        </h3>
        {spellingIssues.length > 0 ? (
          <div className="space-y-2">{spellingIssues.map(renderIssue)}</div>
        ) : showEmptyState && issues.length > 0 ? (
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">Không phát hiện lỗi chính tả.</p>
        ) : null}
      </section>

      <section aria-labelledby="spellcheck-presentation-heading" className="space-y-2">
        <h3 id="spellcheck-presentation-heading" className="text-xs font-bold uppercase tracking-wide text-slate-700">
          Trình bày/ngữ pháp cơ bản ({presentationIssues.length})
        </h3>
        {presentationIssues.length > 0 ? (
          <div className="space-y-2">{presentationIssues.map(renderIssue)}</div>
        ) : showEmptyState && issues.length > 0 ? (
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">Không phát hiện lỗi trình bày cơ bản.</p>
        ) : null}
      </section>

      {issues.length > 0 && (
        <aside className="flex items-start gap-2 rounded-lg bg-amber-50 p-2.5 text-xs leading-5 text-amber-900">
          <AlertTriangle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
          <p><span className="font-semibold">Gợi ý chỉ mang tính tham khảo.</span> Hãy xem lại trước khi sửa. Tên riêng và thuật ngữ có thể bị nhận diện nhầm và sẽ không tự sửa.</p>
        </aside>
      )}

      <section aria-labelledby="spellcheck-dictionary-heading" className="space-y-2.5 border-t border-slate-200 pt-3">
        <h3 id="spellcheck-dictionary-heading" className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
          <BookOpen aria-hidden="true" className="h-3.5 w-3.5" />Từ điển của bạn ({userWords.length})
        </h3>
        {userWords.length > 0 ? (
          <ul className="space-y-1">
            {userWords.map((term) => (
              <li key={term} className="flex min-w-0 items-center justify-between gap-2 rounded-md bg-slate-50 px-2 py-1.5 text-xs text-slate-700">
                <span className="min-w-0 break-words">{term}</span>
                <button
                  type="button"
                  aria-label={`Xóa ${term} khỏi từ điển`}
                  onClick={() => onRemoveFromDictionary(term)}
                  className="shrink-0 rounded p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  <X aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500">Tên riêng và thuật ngữ bạn thêm sẽ được lưu trong từ điển của bạn.</p>
        )}
      </section>
    </div>
  );
}
