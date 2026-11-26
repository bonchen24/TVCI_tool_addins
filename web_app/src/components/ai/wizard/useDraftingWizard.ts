'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildDraftingWizardRequest,
  createInitialDraftFields,
  migrateWizardFieldsOnTemplateChange,
  resolveCandidateFullText,
  type AiDraftingStyle,
} from '@/ai/drafting-wizard';
import { isUsableAiApiKey, useAiRuntimeConfig } from '@/ai/runtime-config-store';
import type { ProofreadIssue } from '@/ai/types';
import { getTemplateById, isOfficialTemplateVerified } from '@/templates/catalog';
import { getFormSchema } from '@/templates/form-schema';
import { validateDate } from '@/templates/form-validation';
import type {
  DraftingWizardResult,
  WizardCandidate,
  WizardState,
  WizardStep,
  WizardVersionEntry,
} from './types';
import type { Step4AiAction } from './DraftRefinementStep';

export const WIZARD_SESSION_STORAGE_KEY = 'tvci_ai_drafting_wizard_session';

const EMPTY_STATE: WizardState = {
  step: 1,
  templateId: '',
  fieldsTemplateId: '',
  fields: {},
  userTouchedFields: [],
  sourceText: '',
  draftedFromSource: '',
  extractedFromSource: '',
  style: 'formal',
  customStyle: '',
  body: '',
  candidate: null,
  history: [],
  instruction: '',
  loading: false,
  loadingLabel: null,
  error: null,
  usedAiForInitial: false,
};

function createVersionEntry(content: string, label: string): WizardVersionEntry {
  return {
    id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    content,
    label,
    createdAt: Date.now(),
  };
}

function serializeSessionState(state: WizardState, maxReachedStep: WizardStep): string {
  return JSON.stringify({
    step: state.step,
    maxReachedStep,
    templateId: state.templateId,
    fieldsTemplateId: state.fieldsTemplateId,
    fields: state.fields,
    userTouchedFields: state.userTouchedFields,
    sourceText: state.sourceText,
    draftedFromSource: state.draftedFromSource,
    extractedFromSource: state.extractedFromSource,
    style: state.style,
    customStyle: state.customStyle,
    body: state.body,
    candidate: state.candidate,
    history: state.history,
    instruction: state.instruction,
    usedAiForInitial: state.usedAiForInitial,
  });
}

function loadInitialSessionState(): { state: WizardState; maxReachedStep: WizardStep } {
  try {
    const raw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(WIZARD_SESSION_STORAGE_KEY) : null;
    if (!raw) return { state: EMPTY_STATE, maxReachedStep: 1 };
    const parsed = JSON.parse(raw) as Partial<WizardState> & { maxReachedStep?: WizardStep; history?: unknown[] };
    if (!parsed || typeof parsed !== 'object') return { state: EMPTY_STATE, maxReachedStep: 1 };

    const step = parsed.step && parsed.step >= 1 && parsed.step <= 5 ? parsed.step : 1;
    const maxReachedStep = parsed.maxReachedStep && parsed.maxReachedStep >= step && parsed.maxReachedStep <= 5
      ? parsed.maxReachedStep
      : step;

    const normalizedHistory: WizardVersionEntry[] = Array.isArray(parsed.history)
      ? parsed.history
          .map((item, idx) => {
            if (typeof item === 'string') {
              return { id: `restored-${idx}`, content: item, label: `Phiên bản #${idx + 1}`, createdAt: Date.now() };
            }
            if (item && typeof item === 'object' && typeof (item as WizardVersionEntry).content === 'string') {
              return item as WizardVersionEntry;
            }
            return null;
          })
          .filter((v): v is WizardVersionEntry => Boolean(v))
      : [];

    const candidate = parsed.candidate && typeof parsed.candidate === 'object' && typeof parsed.candidate.text === 'string'
      ? parsed.candidate
      : null;

    return {
      maxReachedStep,
      state: {
        ...EMPTY_STATE,
        step,
        templateId: typeof parsed.templateId === 'string' ? parsed.templateId : '',
        fieldsTemplateId: typeof parsed.fieldsTemplateId === 'string' ? parsed.fieldsTemplateId : '',
        fields: parsed.fields && typeof parsed.fields === 'object' ? parsed.fields : {},
        userTouchedFields: Array.isArray(parsed.userTouchedFields)
          ? parsed.userTouchedFields.filter((f): f is string => typeof f === 'string')
          : [],
        sourceText: typeof parsed.sourceText === 'string' ? parsed.sourceText : '',
        draftedFromSource: typeof parsed.draftedFromSource === 'string' ? parsed.draftedFromSource : '',
        extractedFromSource: typeof parsed.extractedFromSource === 'string' ? parsed.extractedFromSource : '',
        style: typeof parsed.style === 'string' ? (parsed.style as AiDraftingStyle) : 'formal',
        customStyle: typeof parsed.customStyle === 'string' ? parsed.customStyle : '',
        body: typeof parsed.body === 'string' ? parsed.body : '',
        candidate,
        history: normalizedHistory,
        instruction: typeof parsed.instruction === 'string' ? parsed.instruction : '',
        usedAiForInitial: Boolean(parsed.usedAiForInitial),
      },
    };
  } catch {
    return { state: EMPTY_STATE, maxReachedStep: 1 };
  }
}

export function clearWizardSessionDraft(): void {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(WIZARD_SESSION_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export function hasSavedWizardSessionDraft(): boolean {
  try {
    if (typeof sessionStorage === 'undefined') return false;
    const raw = sessionStorage.getItem(WIZARD_SESSION_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<WizardState>;
    return Boolean(parsed.templateId || parsed.sourceText?.trim() || parsed.body?.trim());
  } catch {
    return false;
  }
}

function mapFriendlyAiError(status: number | undefined, rawMessage: string): string {
  const lower = rawMessage.toLowerCase();
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'Mất kết nối mạng. Nội dung của bạn vẫn được giữ nguyên; kiểm tra kết nối rồi thử lại hoặc tiếp tục soạn thủ công.';
  }
  if (status === 401 || status === 403 || lower.includes('api key') || lower.includes('auth')) {
    return 'Khóa API không hợp lệ hoặc đã hết quyền truy cập. Kiểm tra lại khóa API trong Cấu hình AI; nội dung đang soạn vẫn được giữ nguyên.';
  }
  if (status === 429 || lower.includes('quota') || lower.includes('rate limit') || lower.includes('hạn ngạch')) {
    return 'Nhà cung cấp AI đang giới hạn lượt gọi hoặc hết hạn ngạch (quota). Vui lòng thử lại sau hoặc tiếp tục chỉnh sửa thủ công.';
  }
  if (status === 408 || status === 504 || lower.includes('timeout') || lower.includes('quá thời gian')) {
    return 'Yêu cầu AI quá thời gian chờ (timeout). Nội dung hiện tại vẫn được bảo toàn; bạn có thể thử lại ngay.';
  }
  if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('network')) {
    return 'Không thể kết nối đến máy chủ AI. Nội dung của bạn vẫn được giữ nguyên; kiểm tra mạng hoặc tiếp tục soạn thủ công.';
  }
  return rawMessage || 'Lỗi xử lý yêu cầu AI. Nội dung đang soạn vẫn được bảo toàn.';
}

export function useDraftingWizard({
  onClose,
  onApply,
  getPersonalContext,
}: {
  onClose: () => void;
  onApply: (result: DraftingWizardResult) => boolean;
  getPersonalContext?: (docType: string, promptOrSource: string) => string | undefined;
}) {
  const resolveSafePersonalContext = useCallback((docType: string, promptOrSource: string): string | undefined => {
    try {
      return getPersonalContext?.(docType, promptOrSource);
    } catch {
      return undefined;
    }
  }, [getPersonalContext]);
  const [{ state: initialState, maxReachedStep: initialMaxStep }] = useState(loadInitialSessionState);
  const [state, setState] = useState<WizardState>(initialState);
  const [maxReachedStep, setMaxReachedStep] = useState<WizardStep>(initialMaxStep);
  const [selectedRange, setSelectedRange] = useState<{ start: number; end: number } | null>(null);
  const [pendingStepTarget, setPendingStepTarget] = useState<WizardStep | null>(null);
  const [staleAcknowledgedSource, setStaleAcknowledgedSource] = useState<string | null>(null);

  const runtimeConfig = useAiRuntimeConfig();
  const hasRealKey = isUsableAiApiKey(runtimeConfig.apiKey);

  const abortControllerRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);
  const requestIdRef = useRef(0);

  const selectedTemplate = state.templateId ? getTemplateById(state.templateId) : undefined;
  const selectedTemplateIsVerified = Boolean(selectedTemplate && isOfficialTemplateVerified(selectedTemplate));
  const hasWork = Boolean(
    state.templateId || state.sourceText.trim() || state.body.trim() || state.candidate
  );

  // Persist session draft cleanly (never includes API key)
  useEffect(() => {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(WIZARD_SESSION_STORAGE_KEY, serializeSessionState(state, maxReachedStep));
      }
    } catch {
      // sessionStorage unavailable
    }
  }, [state, maxReachedStep]);

  // Abort any pending request on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // Move focus to step heading when step changes
  useEffect(() => {
    if (state.step === 1) return;
    document.getElementById(`wizard-step-${state.step}`)?.focus();
  }, [state.step]);

  const updateState = useCallback((patch: Partial<WizardState> | ((prev: WizardState) => WizardState)) => {
    setState((prev) => (typeof patch === 'function' ? patch(prev) : { ...prev, ...patch }));
  }, []);

  const syncFieldsWithSource = useCallback((
    templateId: string,
    sourceText: string,
    currentFields: Record<string, string>,
    currentFieldsTemplateId: string,
    userTouchedFields: string[]
  ): Record<string, string> => {
    if (currentFieldsTemplateId !== templateId || Object.keys(currentFields).length === 0) {
      return createInitialDraftFields(templateId, sourceText);
    }
    const freshExtracted = createInitialDraftFields(templateId, sourceText);
    const touchedSet = new Set(userTouchedFields);
    const next = { ...currentFields };
    for (const [key, val] of Object.entries(freshExtracted)) {
      if (!touchedSet.has(key)) {
        next[key] = val;
      }
    }
    return next;
  }, []);

  const hasStaleDraft = Boolean(
    state.body.trim() &&
    state.draftedFromSource &&
    state.sourceText.trim() !== state.draftedFromSource.trim() &&
    staleAcknowledgedSource !== state.sourceText
  );

  const selectTemplate = useCallback((templateId: string) => {
    setState((prev) => {
      if (prev.templateId === templateId) return { ...prev, error: null };
      if (!prev.fieldsTemplateId || Object.keys(prev.fields).length === 0) {
        return {
          ...prev,
          templateId,
          fieldsTemplateId: '',
          fields: {},
          error: null,
        };
      }
      try {
        const migrated = migrateWizardFieldsOnTemplateChange(
          prev.fields,
          prev.userTouchedFields,
          templateId,
          prev.sourceText
        );
        return {
          ...prev,
          templateId,
          fieldsTemplateId: templateId,
          fields: migrated.fields,
          userTouchedFields: migrated.userTouchedFields,
          error: null,
        };
      } catch {
        return {
          ...prev,
          templateId,
          fieldsTemplateId: '',
          fields: {},
          error: null,
        };
      }
    });
  }, []);

  const cancelRequest = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    inFlightRef.current = false;
    requestIdRef.current += 1;
    updateState({ loading: false, loadingLabel: null, error: null });
  }, [updateState]);

  const performStepTransition = useCallback((target: WizardStep) => {
    setPendingStepTarget(null);
    setMaxReachedStep((prev) => (target > prev ? target : prev));
    updateState({ step: target, error: null });
  }, [updateState]);

  const requestStepNavigation = useCallback((target: WizardStep) => {
    if (state.loading) return;
    if (state.step === 4 && state.candidate) {
      setPendingStepTarget(target);
      return;
    }
    performStepTransition(target);
  }, [state.loading, state.step, state.candidate, performStepTransition]);

  const handleContinue = useCallback(() => {
    if (state.step === 1) {
      if (!selectedTemplateIsVerified) {
        updateState({ error: 'Vui lòng chọn một biểu mẫu chính thức đã kiểm chứng.' });
        return;
      }
      performStepTransition(2);
      return;
    }

    if (state.step === 2) {
      if (!state.sourceText.trim()) {
        updateState({ error: 'Vui lòng nhập hoặc dán nội dung nguồn trước khi tiếp tục.' });
        return;
      }
      if (hasStaleDraft) {
        updateState({
          error: 'Nội dung nguồn đã thay đổi. Vui lòng chọn Tạo lại bản thảo AI, Cập nhật theo nguồn mới, hoặc Giữ bản đang sửa ở thông báo phía trên.',
        });
        return;
      }
      try {
        const nextFields = syncFieldsWithSource(
          state.templateId,
          state.sourceText,
          state.fields,
          state.fieldsTemplateId,
          state.userTouchedFields
        );
        const sourceChangedUnedited = state.body === state.draftedFromSource || !state.body.trim();
        const nextBody = sourceChangedUnedited ? state.sourceText.trim() : state.body;
        setMaxReachedStep((prev) => (prev < 3 ? 3 : prev));
        updateState({
          step: 3,
          fields: nextFields,
          fieldsTemplateId: state.templateId,
          body: nextBody,
          draftedFromSource: state.sourceText,
          extractedFromSource: state.sourceText,
          usedAiForInitial: sourceChangedUnedited ? false : state.usedAiForInitial,
          error: null,
        });
      } catch (error) {
        updateState({ error: error instanceof Error ? error.message : 'Không thể khởi tạo trường biểu mẫu.' });
      }
      return;
    }

    if (state.step === 3) {
      if (!state.body.trim()) {
        updateState({ error: 'Chưa có nội dung bản thảo. Hãy quay lại hoặc tạo bản nháp trước.' });
        return;
      }
      performStepTransition(4);
      return;
    }

    if (state.step === 4) {
      if (!state.body.trim()) {
        updateState({ error: 'Hãy nhập hoặc tạo nội dung dự thảo trước khi tiếp tục.' });
        return;
      }
      if (state.candidate) {
        setPendingStepTarget(5);
        return;
      }
      try {
        const nextFields = syncFieldsWithSource(
          state.templateId,
          state.sourceText,
          state.fields,
          state.fieldsTemplateId,
          state.userTouchedFields
        );
        setMaxReachedStep((prev) => (prev < 5 ? 5 : prev));
        updateState({
          step: 5,
          fields: nextFields,
          fieldsTemplateId: state.templateId,
          extractedFromSource: state.sourceText,
          error: null,
        });
      } catch (error) {
        updateState({ error: error instanceof Error ? error.message : 'Không thể trích xuất trường biểu mẫu.' });
      }
    }
  }, [
    state,
    selectedTemplateIsVerified,
    hasStaleDraft,
    performStepTransition,
    syncFieldsWithSource,
    updateState,
  ]);

  const handleBack = useCallback(() => {
    if (state.step <= 1) return;
    requestStepNavigation((state.step - 1) as WizardStep);
  }, [state.step, requestStepNavigation]);

  const runInitialDraft = useCallback(async (opts?: { forceFromStep3?: boolean }) => {
    if (inFlightRef.current || !selectedTemplateIsVerified || !hasRealKey) return;
    if (!state.sourceText.trim()) {
      updateState({ error: 'Vui lòng nhập nội dung nguồn trước khi gọi AI.' });
      return;
    }
    if (
      opts?.forceFromStep3 &&
      state.body.trim() &&
      state.body.trim() !== state.sourceText.trim() &&
      !window.confirm('Tạo lại bản thảo AI mới sẽ lưu bản hiện tại vào lịch sử phiên bản. Tiếp tục?')
    ) {
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      updateState({ error: mapFriendlyAiError(undefined, 'offline') });
      return;
    }

    inFlightRef.current = true;
    const reqId = ++requestIdRef.current;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(new DOMException('timeout', 'AbortError')), 50_000);

    updateState({ loading: true, loadingLabel: 'AI đang soạn bản thảo…', error: null });

    try {
      const request = buildDraftingWizardRequest({
        templateId: state.templateId,
        sourceText: state.sourceText,
        currentDraft: '',
        style: state.style,
        customStyle: state.customStyle,
        instruction: '',
        provider: runtimeConfig.provider,
        model: runtimeConfig.model,
        apiKey: runtimeConfig.apiKey,
        personalContext: resolveSafePersonalContext(selectedTemplate?.schemaId || 'cong_van', state.sourceText),
      });

      const response = await fetch('/api/ai/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
        signal: controller.signal,
      });

      const result = await response.json() as { content?: unknown; error?: string; model?: string };
      if (reqId !== requestIdRef.current) return;

      if (!response.ok) {
        throw { status: response.status, message: result.error || 'Không thể tạo bản thảo AI.' };
      }
      if (typeof result.model === 'string' && /^mock(?:-|$)/iu.test(result.model.trim())) {
        throw new Error('Dịch vụ đang trả kết quả mô phỏng. Hãy cấu hình khóa API thật hoặc tiếp tục soạn thủ công.');
      }
      if (typeof result.content !== 'string' || !result.content.trim()) {
        throw new Error('Dịch vụ AI không trả về nội dung dự thảo. Bạn có thể tiếp tục soạn thủ công.');
      }

      const nextFields = syncFieldsWithSource(
        state.templateId,
        state.sourceText,
        state.fields,
        state.fieldsTemplateId,
        state.userTouchedFields
      );

      setStaleAcknowledgedSource(null);
      setMaxReachedStep((prev) => (prev < 3 ? 3 : prev));
      updateState((prev) => ({
        ...prev,
        step: 3,
        fields: nextFields,
        fieldsTemplateId: prev.templateId,
        body: result.content as string,
        draftedFromSource: prev.sourceText,
        extractedFromSource: prev.sourceText,
        candidate: null,
        history: opts?.forceFromStep3 && prev.body.trim()
          ? [...prev.history, createVersionEntry(prev.body, 'Trước lần tạo lại AI')]
          : prev.history,
        loading: false,
        loadingLabel: null,
        error: null,
        usedAiForInitial: true,
      }));
    } catch (error) {
      if (reqId !== requestIdRef.current) return;
      if (error instanceof DOMException && error.name === 'AbortError' && error.message !== 'timeout') {
        updateState({ loading: false, loadingLabel: null });
        return;
      }
      const errObj = error as { status?: number; message?: string };
      const rawMessage = error instanceof Error ? error.message : (errObj?.message || 'Lỗi kết nối dịch vụ AI.');
      updateState({
        loading: false,
        loadingLabel: null,
        error: mapFriendlyAiError(errObj?.status, rawMessage),
      });
    } finally {
      window.clearTimeout(timeoutId);
      if (reqId === requestIdRef.current) {
        inFlightRef.current = false;
        abortControllerRef.current = null;
      }
    }
  }, [
    selectedTemplateIsVerified,
    hasRealKey,
    state.templateId,
    state.sourceText,
    state.style,
    state.customStyle,
    state.body,
    state.fields,
    state.fieldsTemplateId,
    state.userTouchedFields,
    runtimeConfig.provider,
    runtimeConfig.model,
    runtimeConfig.apiKey,
    resolveSafePersonalContext,
    selectedTemplate?.schemaId,
    syncFieldsWithSource,
    updateState,
  ]);

  const runRefineAction = useCallback(async (action: Step4AiAction) => {
    if (inFlightRef.current || !selectedTemplateIsVerified || !hasRealKey || !state.body.trim()) return;

    const selectionText = action === 'rewrite_selection' && selectedRange
      ? state.body.slice(selectedRange.start, selectedRange.end)
      : '';

    if (action === 'rewrite_selection' && !selectionText.trim()) {
      updateState({ error: 'Vui lòng bôi đen một đoạn văn bản trong bản thảo để viết lại.' });
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      updateState({ error: mapFriendlyAiError(undefined, 'offline') });
      return;
    }

    inFlightRef.current = true;
    const reqId = ++requestIdRef.current;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(new DOMException('timeout', 'AbortError')), 50_000);

    const actionLabels: Record<Step4AiAction, string> = {
      rewrite_all: 'Viết lại toàn bộ',
      rewrite_selection: 'Viết lại đoạn đang chọn',
      shorten: 'Rút gọn nội dung',
      clarify: 'Diễn đạt rõ ràng hơn',
    };

    updateState({ loading: true, loadingLabel: `AI đang xử lý: ${actionLabels[action]}…`, error: null });

    try {
      const request = buildDraftingWizardRequest({
        templateId: state.templateId,
        sourceText: state.sourceText,
        currentDraft: state.body,
        style: action === 'shorten' ? 'concise' : action === 'clarify' ? 'plain' : state.style,
        customStyle: state.customStyle,
        instruction: state.instruction,
        provider: runtimeConfig.provider,
        model: runtimeConfig.model,
        apiKey: runtimeConfig.apiKey,
        selectedText: selectionText.trim() ? selectionText : undefined,
        presetAction: action,
        personalContext: resolveSafePersonalContext(selectedTemplate?.schemaId || 'cong_van', state.instruction || state.sourceText),
      });

      const response = await fetch('/api/ai/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
        signal: controller.signal,
      });

      const result = await response.json() as { content?: unknown; error?: string; model?: string };
      if (reqId !== requestIdRef.current) return;

      if (!response.ok) {
        throw { status: response.status, message: result.error || 'Không thể tạo đề xuất chỉnh sửa AI.' };
      }
      if (typeof result.model === 'string' && /^mock(?:-|$)/iu.test(result.model.trim())) {
        throw new Error('Dịch vụ đang trả kết quả mô phỏng. Hãy kiểm tra khóa API thật.');
      }
      if (typeof result.content !== 'string' || !result.content.trim()) {
        throw new Error('Dịch vụ AI không trả về nội dung đề xuất.');
      }

      const candidate: WizardCandidate = action === 'rewrite_selection' && selectedRange
        ? {
            text: result.content,
            mode: 'selection',
            selectionRange: selectedRange,
            originalSelection: selectionText,
            label: actionLabels[action],
          }
        : {
            text: result.content,
            mode: 'full',
            label: actionLabels[action],
          };

      updateState({
        candidate,
        loading: false,
        loadingLabel: null,
        error: null,
      });
    } catch (error) {
      if (reqId !== requestIdRef.current) return;
      if (error instanceof DOMException && error.name === 'AbortError' && error.message !== 'timeout') {
        updateState({ loading: false, loadingLabel: null });
        return;
      }
      const errObj = error as { status?: number; message?: string };
      const rawMessage = error instanceof Error ? error.message : (errObj?.message || 'Lỗi kết nối dịch vụ AI.');
      updateState({
        loading: false,
        loadingLabel: null,
        error: mapFriendlyAiError(errObj?.status, rawMessage),
      });
    } finally {
      window.clearTimeout(timeoutId);
      if (reqId === requestIdRef.current) {
        inFlightRef.current = false;
        abortControllerRef.current = null;
      }
    }
  }, [
    selectedTemplateIsVerified,
    hasRealKey,
    state.templateId,
    state.sourceText,
    state.body,
    state.style,
    state.customStyle,
    state.instruction,
    selectedRange,
    runtimeConfig.provider,
    runtimeConfig.model,
    runtimeConfig.apiKey,
    updateState,
  ]);

  const runProofread = useCallback(async () => {
    if (inFlightRef.current || !hasRealKey || !state.body.trim()) return;

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      updateState({ error: mapFriendlyAiError(undefined, 'offline') });
      return;
    }

    inFlightRef.current = true;
    const reqId = ++requestIdRef.current;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(new DOMException('timeout', 'AbortError')), 50_000);

    updateState({ loading: true, loadingLabel: 'AI đang kiểm tra chính tả…', error: null });

    try {
      const response = await fetch('/api/ai/proofread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: state.body,
          config: {
            provider: runtimeConfig.provider,
            apiKey: runtimeConfig.apiKey.trim(),
            ...(runtimeConfig.model.trim() ? { model: runtimeConfig.model.trim() } : {}),
          },
        }),
        signal: controller.signal,
      });

      const data = await response.json() as { revisedText?: string; issues?: ProofreadIssue[]; error?: string };
      if (reqId !== requestIdRef.current) return;

      if (!response.ok) {
        throw { status: response.status, message: data.error || 'Kiểm tra chính tả thất bại.' };
      }

      const revisedText = typeof data.revisedText === 'string' && data.revisedText.trim()
        ? data.revisedText
        : state.body;
      const issues = Array.isArray(data.issues) ? data.issues : [];

      if (revisedText === state.body && issues.length === 0) {
        updateState({
          loading: false,
          loadingLabel: null,
          error: null,
          candidate: {
            text: state.body,
            mode: 'proofread',
            label: 'Kiểm tra chính tả (không phát hiện lỗi)',
            issues: [],
          },
        });
        return;
      }

      updateState({
        loading: false,
        loadingLabel: null,
        error: null,
        candidate: {
          text: revisedText,
          mode: 'proofread',
          label: `Kiểm tra chính tả (${issues.length} gợi ý)`,
          issues,
        },
      });
    } catch (error) {
      if (reqId !== requestIdRef.current) return;
      if (error instanceof DOMException && error.name === 'AbortError' && error.message !== 'timeout') {
        updateState({ loading: false, loadingLabel: null });
        return;
      }
      const errObj = error as { status?: number; message?: string };
      const rawMessage = error instanceof Error ? error.message : (errObj?.message || 'Lỗi kết nối dịch vụ kiểm tra chính tả.');
      updateState({
        loading: false,
        loadingLabel: null,
        error: mapFriendlyAiError(errObj?.status, rawMessage),
      });
    } finally {
      window.clearTimeout(timeoutId);
      if (reqId === requestIdRef.current) {
        inFlightRef.current = false;
        abortControllerRef.current = null;
      }
    }
  }, [hasRealKey, state.body, runtimeConfig.provider, runtimeConfig.apiKey, runtimeConfig.model, updateState]);

  const acceptCandidate = useCallback(() => {
    setState((prev) => {
      if (!prev.candidate) return prev;
      const resolved = resolveCandidateFullText(prev.body, prev.candidate);
      return {
        ...prev,
        history: [...prev.history, createVersionEntry(prev.body, prev.candidate.label)],
        body: resolved,
        candidate: null,
        instruction: '',
        error: null,
      };
    });
    setSelectedRange(null);
  }, []);

  const rejectCandidate = useCallback(() => {
    updateState({ candidate: null, error: null });
  }, [updateState]);

  const resolvePendingNavigation = useCallback((choice: 'accept' | 'discard' | 'stay') => {
    const target = pendingStepTarget;
    if (choice === 'stay' || !target) {
      setPendingStepTarget(null);
      return;
    }

    if (choice === 'accept') {
      acceptCandidate();
    } else {
      rejectCandidate();
    }

    if (target === 5) {
      const nextFields = syncFieldsWithSource(
        state.templateId,
        state.sourceText,
        state.fields,
        state.fieldsTemplateId,
        state.userTouchedFields
      );
      setMaxReachedStep((prev) => (prev < 5 ? 5 : prev));
      updateState({
        step: 5,
        fields: nextFields,
        fieldsTemplateId: state.templateId,
        extractedFromSource: state.sourceText,
        error: null,
      });
      setPendingStepTarget(null);
    } else {
      performStepTransition(target);
    }
  }, [
    pendingStepTarget,
    acceptCandidate,
    rejectCandidate,
    syncFieldsWithSource,
    state.templateId,
    state.sourceText,
    state.fields,
    state.fieldsTemplateId,
    state.userTouchedFields,
    updateState,
    performStepTransition,
  ]);

  const undoLastVersion = useCallback(() => {
    setState((prev) => {
      if (prev.history.length === 0) return prev;
      const last = prev.history[prev.history.length - 1];
      return {
        ...prev,
        body: last.content,
        history: prev.history.slice(0, -1),
        candidate: null,
        error: null,
      };
    });
  }, []);

  const restoreVersion = useCallback((versionIndex: number) => {
    setState((prev) => {
      const target = prev.history[versionIndex];
      if (!target) return prev;
      return {
        ...prev,
        history: [...prev.history, createVersionEntry(prev.body, 'Trước khi khôi phục')],
        body: target.content,
        candidate: null,
        error: null,
      };
    });
  }, []);

  const setFieldValue = useCallback((fieldId: string, value: string) => {
    setState((prev) => ({
      ...prev,
      fields: { ...prev.fields, [fieldId]: value },
      userTouchedFields: prev.userTouchedFields.includes(fieldId)
        ? prev.userTouchedFields
        : [...prev.userTouchedFields, fieldId],
      error: null,
    }));
  }, []);

  const refreshDraftFromNewSource = useCallback(() => {
    setStaleAcknowledgedSource(null);
    setState((prev) => ({
      ...prev,
      body: prev.sourceText.trim(),
      draftedFromSource: prev.sourceText,
      extractedFromSource: prev.sourceText,
      fields: prev.templateId
        ? syncFieldsWithSource(prev.templateId, prev.sourceText, prev.fields, prev.fieldsTemplateId, prev.userTouchedFields)
        : prev.fields,
      candidate: null,
      usedAiForInitial: false,
      error: null,
    }));
  }, [syncFieldsWithSource]);

  const keepCurrentDraftForNewSource = useCallback(() => {
    setStaleAcknowledgedSource(state.sourceText);
    updateState({
      draftedFromSource: state.sourceText,
      error: null,
    });
  }, [state.sourceText, updateState]);

  const requestClose = useCallback(() => {
    if (state.loading) {
      if (!window.confirm('Yêu cầu AI đang chạy. Hủy yêu cầu và tạm đóng trợ lý soạn thảo (bản nháp vẫn được giữ trong phiên)?')) {
        return;
      }
      cancelRequest();
    }
    onClose();
  }, [state.loading, cancelRequest, onClose]);

  const resetDraftSession = useCallback(() => {
    if (!window.confirm('Xóa toàn bộ nội dung đang soạn thảo để bắt đầu lại từ đầu?')) return;
    abortControllerRef.current?.abort();
    inFlightRef.current = false;
    requestIdRef.current += 1;
    clearWizardSessionDraft();
    setMaxReachedStep(1);
    setPendingStepTarget(null);
    setSelectedRange(null);
    setStaleAcknowledgedSource(null);
    setState(EMPTY_STATE);
  }, []);

  const handleApply = useCallback(() => {
    if (!selectedTemplateIsVerified || !state.body.trim()) return;

    const schema = selectedTemplate ? getFormSchema(selectedTemplate.schemaId) : undefined;
    if (schema) {
      for (const field of schema.fields) {
        const val = (state.fields[field.id] || '').trim();
        if (val && (field.type === 'date' || field.validationType === 'date')) {
          const dateCheck = validateDate(val);
          if (!dateCheck.valid) {
            updateState({ error: `${field.label}: ${dateCheck.message}` });
            return;
          }
        }
      }
    }

    const applied = onApply({
      templateId: state.templateId,
      fields: state.fields,
      body: state.body,
    });
    if (applied) {
      clearWizardSessionDraft();
      onClose();
    }
  }, [selectedTemplateIsVerified, selectedTemplate, state.body, state.templateId, state.fields, onApply, onClose, updateState]);

  return {
    state,
    maxReachedStep,
    selectedTemplate,
    selectedTemplateIsVerified,
    hasRealKey,
    hasWork,
    hasStaleDraft,
    selectedRange,
    pendingStepTarget,
    setSelectedRange,
    updateState,
    selectTemplate,
    requestStepNavigation,
    handleContinue,
    handleBack,
    runInitialDraft,
    runRefineAction,
    runProofread,
    cancelRequest,
    acceptCandidate,
    rejectCandidate,
    resolvePendingNavigation,
    undoLastVersion,
    restoreVersion,
    setFieldValue,
    refreshDraftFromNewSource,
    keepCurrentDraftForNewSource,
    requestClose,
    resetDraftSession,
    handleApply,
  };
}
