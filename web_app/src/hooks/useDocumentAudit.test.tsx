import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Editor } from '@tiptap/core';
import type { DocumentEvaluationSummary, PageSetupSnapshot, ParagraphSnapshot } from '@/rules/models';

const evaluateDocumentRulesMock = vi.hoisted(() => vi.fn());
const tiptapDocToSnapshotsMock = vi.hoisted(() => vi.fn());

vi.mock('@/rules', () => ({ evaluateDocumentRules: evaluateDocumentRulesMock }));
vi.mock('@/editor/tiptap-adapter', () => ({ tiptapDocToSnapshots: tiptapDocToSnapshotsMock }));

import { useDocumentAudit } from './useDocumentAudit';

describe('useDocumentAudit', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('leaves page checks unverified without complete page setup and reruns on profile changes', () => {
    vi.useFakeTimers();

    const paragraphSnapshots: ParagraphSnapshot[] = [{
      id: 'paragraph-1',
      index: 0,
      text: 'Nội dung kiểm tra',
      fontName: 'Times New Roman',
      fontSize: 13,
      alignment: 'Justified',
      spaceBefore: 0,
      spaceAfter: 0,
    }];
    const evaluationSummary: DocumentEvaluationSummary = {
      isBlankDocument: false,
      totalRules: 1,
      applicableRules: 1,
      passedRules: 1,
      failedRules: 0,
      missingRules: 0,
      notApplicableRules: 0,
      healthScore: 100,
      results: [],
      issues: [],
    };
    const pageSetup: PageSetupSnapshot = {
      paperSize: 'A4',
      orientation: 'Portrait',
      topMm: 22,
      bottomMm: 22,
      leftMm: 32,
      rightMm: 18,
    };
    const listeners = new Map<string, (event: unknown) => void>();
    const editor = {
      isDestroyed: false,
      getJSON: vi.fn(() => ({ type: 'doc', content: [] })),
      on: vi.fn((event: string, listener: (event: unknown) => void) => listeners.set(event, listener)),
      off: vi.fn((event: string) => listeners.delete(event)),
    } as unknown as Editor;

    tiptapDocToSnapshotsMock.mockReturnValue(paragraphSnapshots);
    evaluateDocumentRulesMock.mockReturnValue(evaluationSummary);

    const withoutEditor = renderHook(() => useDocumentAudit({ editor: null }));
    expect(withoutEditor.result.current.healthScore).toBeNaN();
    withoutEditor.unmount();

    const { result, rerender, unmount } = renderHook(
      ({ suppliedPageSetup }: { suppliedPageSetup?: PageSetupSnapshot }) => useDocumentAudit({
        editor,
        debounceMs: 100,
        initialProfile: 'profile-one',
        pageSetup: suppliedPageSetup,
      }),
      { initialProps: { suppliedPageSetup: undefined as PageSetupSnapshot | undefined } }
    );

    expect(evaluateDocumentRulesMock).toHaveBeenCalled();
    const firstInput = evaluateDocumentRulesMock.mock.calls.at(-1)?.[0];
    expect(firstInput).not.toHaveProperty('pageSnapshot');
    expect(firstInput.paragraphSnapshots).toEqual(paragraphSnapshots);
    expect(result.current.healthScore).toBeNaN();
    expect(result.current.summary?.healthScore).toBeNaN();

    rerender({ suppliedPageSetup: { topMm: 22 } });
    const partialInput = evaluateDocumentRulesMock.mock.calls.at(-1)?.[0];
    expect(partialInput).not.toHaveProperty('pageSnapshot');
    expect(result.current.healthScore).toBeNaN();

    rerender({ suppliedPageSetup: pageSetup });
    const pageInput = evaluateDocumentRulesMock.mock.calls.at(-1)?.[0];
    expect(pageInput).toMatchObject({ pageSnapshot: pageSetup, paragraphSnapshots });
    expect(result.current.healthScore).toBe(100);

    act(() => result.current.setProfile('profile-two'));
    expect(evaluateDocumentRulesMock.mock.calls.some(([input]) => input.profileId === 'profile-two')).toBe(true);

    const callCountBeforeDebouncedChange = evaluateDocumentRulesMock.mock.calls.length;
    act(() => listeners.get('transaction')?.({ transaction: { docChanged: true } }));
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(100);
    expect(evaluateDocumentRulesMock).toHaveBeenCalledTimes(callCountBeforeDebouncedChange);
  });
});
