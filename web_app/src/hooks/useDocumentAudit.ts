'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import type { Editor } from '@tiptap/core';
import type { Transaction } from '@tiptap/pm/state';
import type {
  ValidationIssue,
  PageSetupSnapshot,
  ParagraphSnapshot,
  DocumentEvaluationSummary,
} from '@/rules/models';
import { tiptapDocToSnapshots } from '@/editor/tiptap-adapter';
import { evaluateDocumentRules } from '@/rules';

export interface UseDocumentAuditOptions {
  editor: Editor | null;
  debounceMs?: number;
  initialProfile?: string;
  pageSetup?: PageSetupSnapshot;
}

export interface UseDocumentAuditReturn {
  healthScore: number;
  issueCount: number;
  issues: ValidationIssue[];
  summary: DocumentEvaluationSummary | null;
  activeProfile: string;
  setProfile: (profileId: string) => void;
  isAuditing: boolean;
  auditError: string | null;
  reevaluate: () => void;
  lastEvaluatedAt: Date | null;
}

function getCompletePageSetup(pageSetup?: PageSetupSnapshot): PageSetupSnapshot | undefined {
  if (!pageSetup || !pageSetup.paperSize?.trim() || !pageSetup.orientation?.trim()) {
    return undefined;
  }

  const margins = [
    pageSetup.topMm ?? pageSetup.topMarginMm,
    pageSetup.bottomMm ?? pageSetup.bottomMarginMm,
    pageSetup.leftMm ?? pageSetup.leftMarginMm,
    pageSetup.rightMm ?? pageSetup.rightMarginMm,
  ];

  return margins.every((margin) => typeof margin === 'number' && Number.isFinite(margin))
    ? pageSetup
    : undefined;
}

export function useDocumentAudit({
  editor,
  debounceMs = 150,
  pageSetup,
  initialProfile = 'NĐ 30/2020 TVCI',
}: UseDocumentAuditOptions): UseDocumentAuditReturn {
  const [activeProfile, setActiveProfileState] = useState<string>(initialProfile);
  const [healthScore, setHealthScore] = useState<number>(Number.NaN);
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [summary, setSummary] = useState<DocumentEvaluationSummary | null>(null);
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [lastEvaluatedAt, setLastEvaluatedAt] = useState<Date | null>(null);

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isMountedRef = useRef<boolean>(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const runEvaluation = useCallback(() => {
    if (!editor || editor.isDestroyed) {
      return;
    }

    try {
      setIsAuditing(true);
      const json = editor.getJSON();
      const snapshots: ParagraphSnapshot[] = tiptapDocToSnapshots(json);
      const completePageSetup = getCompletePageSetup(pageSetup);

      const result: DocumentEvaluationSummary = evaluateDocumentRules({
        profileId: activeProfile,
        validationScope: 'document',
        paragraphSnapshots: snapshots,
        ...(completePageSetup ? { pageSnapshot: completePageSetup } : {}),
        horizontalRuleSnapshot: null,
      });
      const evaluatedSummary = completePageSetup
        ? result
        : { ...result, healthScore: Number.NaN };

      if (isMountedRef.current) {
        setSummary(evaluatedSummary);
        setHealthScore(evaluatedSummary.healthScore ?? 100);
        setIssues(evaluatedSummary.issues ?? []);
        setAuditError(null);
        setLastEvaluatedAt(new Date());
      }
    } catch (err) {
      console.error('[useDocumentAudit] Evaluation error:', err);
      if (isMountedRef.current) {
        setAuditError(err instanceof Error ? err.message : 'Không thể hoàn tất kiểm tra thể thức.');
      }
    } finally {
      if (isMountedRef.current) {
        setIsAuditing(false);
      }
    }
  }, [editor, activeProfile, pageSetup]);

  const scheduleEvaluation = useCallback(
    (immediate = false) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      if (immediate) {
        runEvaluation();
      } else {
        debounceTimerRef.current = setTimeout(() => {
          runEvaluation();
        }, debounceMs);
      }
    },
    [debounceMs, runEvaluation]
  );

  useEffect(() => {
    if (!editor || editor.isDestroyed) {
      return;
    }

    const handleTransaction = ({ transaction }: { transaction: Transaction }) => {
      if (transaction && transaction.docChanged) {
        scheduleEvaluation(false);
      }
    };

    editor.on('transaction', handleTransaction);
    scheduleEvaluation(true);

    return () => {
      editor.off('transaction', handleTransaction);
    };
  }, [editor, scheduleEvaluation]);

  const setProfile = useCallback((newProfileId: string) => {
    setActiveProfileState(newProfileId);
  }, []);

  useEffect(() => {
    if (editor && !editor.isDestroyed) {
      scheduleEvaluation(true);
    }
  }, [activeProfile, editor, scheduleEvaluation]);

  return {
    healthScore,
    issueCount: issues.length,
    issues,
    summary,
    activeProfile,
    setProfile,
    isAuditing,
    auditError,
    reevaluate: () => scheduleEvaluation(true),
    lastEvaluatedAt,
  };
}
