'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Editor, JSONContent } from '@tiptap/core';
import { useEditor } from '@tiptap/react';
import { useRouter } from 'next/navigation';
import { createCoreEditorExtensions } from '@/editor/extensions';
import type { SpellcheckControls } from '@/editor/spellcheck-extension';
import { defaultDocumentState } from '@/editor/schema';
import { createRecoveryStore, type RecoveryFailureReason, type RecoverySnapshot, type RecoverySnapshotInput } from '@/editor/recovery-store';
import { Header } from '@/components/layout/Header';
import { AiDraftingWizardModal, type DraftingWizardResult } from '@/components/ai/AiDraftingWizardModal';
import { Sidebar, type SidebarTab } from '@/components/layout/Sidebar';
import { StatusBar } from '@/components/layout/StatusBar';
import { EditorToolbar } from '@/components/editor/EditorToolbar';
import { A4Canvas } from '@/components/editor/A4Canvas';
import { DocumentOnboardingCard } from '@/components/editor/DocumentOnboardingCard';
import { importDocx, exportDocx, downloadDocx } from '@/docx';
import { useDocumentAudit } from '@/hooks/useDocumentAudit';
import { applySafeFixes, applySingleFix } from '@/rules/auto-fixer';
import type { ValidationIssue } from '@/rules/models';
import type { ResourceEntry } from '@/drive/resources';
import { buildSelectedAiContext } from '@/drive/client-context';
import { runSpellcheckPreflight } from '@/spellcheck/preflight';
import type { SpellcheckIssue } from '@/spellcheck/types';
import {
  loadTemplateDraftState,
  saveTemplateDraftState,
} from '@/templates/form-draft-store';
import { getTemplateById, isOfficialTemplateVerified } from '@/templates/catalog';
import { renderDraftingWizardTemplate } from '@/ai/drafting-wizard';
import type { AdministrativeTemplate, TemplateFormValues } from '@/templates';

type WorkspaceUser = { username: string; role: 'user' | 'superadmin' };
const DEFAULT_DOCUMENT_TITLE = 'Văn_bản_TVCI_mới.docx';
const RECOVERY_DEBOUNCE_MS = 750;
const recoveryStore = createRecoveryStore();

export default function EditorWorkspace({ user }: { user: WorkspaceUser }) {
  return <EditorWorkspaceForUser key={user.username} user={user} />;
}

function EditorWorkspaceForUser({ user }: { user: WorkspaceUser }) {
  const router = useRouter();
  const [currentDriveFileId, setCurrentDriveFileId] = useState<string | null>(null);
  const [documentTitle, setDocumentTitle] = useState(DEFAULT_DOCUMENT_TITLE);
  const documentTitleRef = useRef(documentTitle);
  documentTitleRef.current = documentTitle;
  const [localDocumentId, setLocalDocumentId] = useState(createLocalDocumentId);
  const localDocumentIdRef = useRef(localDocumentId);
  const [isSaved, setIsSaved] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [driveConnected, setDriveConnected] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<SidebarTab>('audit');
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [aiDraftingWizardOpen, setAiDraftingWizardOpen] = useState(false);

  // Lifted Template Form State
  const initialDraftRef = useRef(loadTemplateDraftState());
  const [selectedTemplate, setSelectedTemplate] = useState<AdministrativeTemplate | null>(() => {
    const id = initialDraftRef.current.activeTemplateId;
    return id ? getTemplateById(id) || null : null;
  });
  const [templateFormValues, setTemplateFormValues] = useState<TemplateFormValues>(
    () => initialDraftRef.current.activeFormValues || {}
  );
  const [draftsByTemplate, setDraftsByTemplate] = useState<Record<string, TemplateFormValues>>(
    () => initialDraftRef.current.draftsByTemplate || {}
  );

  useEffect(() => {
    saveTemplateDraftState({
      activeTemplateId: selectedTemplate?.id || null,
      activeFormValues: templateFormValues,
      draftsByTemplate,
    });
  }, [selectedTemplate, templateFormValues, draftsByTemplate]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const DEFAULT_SIDEBAR_WIDTH = 336;
  const MIN_SIDEBAR_WIDTH = 280;
  const MAX_SIDEBAR_WIDTH = 640;
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);

  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem('tvci_sidebar_width'));
      if (!Number.isNaN(saved) && saved >= MIN_SIDEBAR_WIDTH && saved <= MAX_SIDEBAR_WIDTH) {
        setSidebarWidth(saved);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    if (!isResizingSidebar) return;

    const handlePointerMove = (event: MouseEvent) => {
      const maxAllowed = Math.min(MAX_SIDEBAR_WIDTH, Math.floor(window.innerWidth * 0.55));
      const clamped = Math.max(MIN_SIDEBAR_WIDTH, Math.min(event.clientX, Math.max(MIN_SIDEBAR_WIDTH, maxAllowed)));
      setSidebarWidth(clamped);
    };

    const handlePointerUp = () => {
      setIsResizingSidebar(false);
    };

    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);
    return () => {
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
    };
  }, [isResizingSidebar]);

  useEffect(() => {
    if (isResizingSidebar) return;
    try {
      if (sidebarWidth === DEFAULT_SIDEBAR_WIDTH) {
        window.localStorage.removeItem('tvci_sidebar_width');
      } else {
        window.localStorage.setItem('tvci_sidebar_width', String(sidebarWidth));
      }
    } catch {
      // Ignore storage access errors
    }
  }, [isResizingSidebar, sidebarWidth]);

  const startResizingSidebar = useCallback((event: React.MouseEvent) => {
    event.preventDefault();
    setIsResizingSidebar(true);
  }, []);

  const resetSidebarWidth = useCallback(() => {
    setSidebarWidth(DEFAULT_SIDEBAR_WIDTH);
  }, []);

  const handleResizerKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setSidebarWidth((prev) => Math.max(MIN_SIDEBAR_WIDTH, prev - 16));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      const maxAllowed = typeof window !== 'undefined' ? Math.min(MAX_SIDEBAR_WIDTH, Math.floor(window.innerWidth * 0.55)) : MAX_SIDEBAR_WIDTH;
      setSidebarWidth((prev) => Math.min(Math.max(MIN_SIDEBAR_WIDTH, maxAllowed), prev + 16));
    }
  }, []);
  const [selectedAiResources, setSelectedAiResources] = useState<ResourceEntry[]>([]);
  const [spellcheckIssues, setSpellcheckIssues] = useState<SpellcheckIssue[]>([]);
  const [selectedSpellcheckIssueId, setSelectedSpellcheckIssueId] = useState<string | null>(null);
  const [userDictionaryWords, setUserDictionaryWords] = useState<string[]>([]);
  const [spellcheckLoading, setSpellcheckLoading] = useState(false);
  const [spellcheckError, setSpellcheckError] = useState<string | null>(null);
  const [dictionaryError, setDictionaryError] = useState<string | null>(null);
  const [recoverySnapshots, setRecoverySnapshots] = useState<RecoverySnapshot[]>([]);
  const [recoveryMessage, setRecoveryMessage] = useState<string | null>(null);
  const recoveryTimerRef = useRef<number | null>(null);
  const recoveryRevisionRef = useRef(0);
  const recoverySourceDriveFileIdRef = useRef<string | undefined>(undefined);
  const recoveryKnownRevisionsRef = useRef(new Map<string, Set<number>>());
  const recoveryWriteQueueRef = useRef<Promise<void>>(Promise.resolve());
  const recoveryMountedRef = useRef(true);
  const suppressDraftTrackingRef = useRef(false);
  const editorRef = useRef<Editor | null>(null);
  const documentSessionGenerationRef = useRef(0);
  const spellcheckControlsRef = useRef<SpellcheckControls | null>(null);
  const hasUnsavedChangesRef = useRef(false);
  const draftChangeRevisionRef = useRef(0);
  const driveSaveInFlightRef = useRef(false);
  const ignoredSpellcheckIssueIdsRef = useRef(new Set<string>());
  const userDictionaryWordsRef = useRef<string[]>([]);
  const spellcheckErrorRef = useRef<string | null>(null);
  const dictionaryErrorRef = useRef<string | null>(null);
  const sidebarToggleRef = useRef<HTMLButtonElement>(null);
  const aiDraftingTriggerRef = useRef<HTMLButtonElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [wordCount, setWordCount] = useState(0);
  const [paragraphCount, setParagraphCount] = useState(1);
  const toastTimerRef = useRef<number | null>(null);

  const spellcheckCallbacksRef = useRef<{
    onIssues: (issues: SpellcheckIssue[]) => void;
    onError: (error: string | null) => void;
    onIssueClick: (issue: SpellcheckIssue) => void;
  }>({
    onIssues: setSpellcheckIssues,
    onError: (error) => {
      spellcheckErrorRef.current = error;
      setSpellcheckError(error);
      setSpellcheckLoading(false);
    },
    onIssueClick: (issue) => {
      setSelectedSpellcheckIssueId(issue.id);
      setSidebarOpen(true);
      setActiveTab('spellcheck');
    },
  });
  spellcheckCallbacksRef.current = {
    onIssues: (issues) => {
      setSpellcheckIssues(issues);
      setSpellcheckLoading(false);
    },
    onError: (error) => {
      spellcheckErrorRef.current = error;
      setSpellcheckError(error);
      setSpellcheckLoading(false);
    },
    onIssueClick: (issue) => {
      setSelectedSpellcheckIssueId(issue.id);
      setSidebarOpen(true);
      setActiveTab('spellcheck');
    },
  };

  const editorExtensions = useMemo(() => createCoreEditorExtensions({
    enabled: true,
    getUserWords: () => userDictionaryWordsRef.current,
    getIgnoredIssueIds: () => ignoredSpellcheckIssueIdsRef.current,
    onIssues: (issues) => spellcheckCallbacksRef.current.onIssues(issues),
    onError: (error) => spellcheckCallbacksRef.current.onError(error),
    onIssueClick: (issue) => spellcheckCallbacksRef.current.onIssueClick(issue),
    onDocumentChange: () => ignoredSpellcheckIssueIdsRef.current.clear(),
    onReady: (controls) => { spellcheckControlsRef.current = controls; },
  }), []);

  useEffect(() => {
    if (!sidebarOpen) sidebarToggleRef.current?.focus();
  }, [sidebarOpen]);

  useEffect(() => {
    let active = true;
    void fetch('/api/drive/status').then((response) => response.json()).then((result) => {
      if (active && result.connected) setDriveConnected(true);
    }).catch(() => { /* The default disconnected state remains in effect. */ });
    return () => { active = false; };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToastMessage(null);
    }, 3500);
  }, []);

  const calculateStats = (ed: Editor | null | undefined) => {
    if (!ed) return;
    const json = ed.getJSON();
    let words = 0;
    let paragraphs = 0;
    function countNodes(node: JSONContent) {
      if (node.type === 'paragraph' || node.type === 'heading') {
        paragraphs++;
        const text = node.content?.map((child) => child.text || '').join(' ') || '';
        words += text.trim().split(/\s+/).filter(Boolean).length;
      }
      if (Array.isArray(node.content)) node.content.forEach(countNodes);
    }
    countNodes(json);
    setWordCount(words);
    setParagraphCount(Math.max(1, paragraphs));
  };

  const markDraftChanged = () => {
    draftChangeRevisionRef.current += 1;
    recoveryRevisionRef.current += 1;
    hasUnsavedChangesRef.current = true;
    setHasUnsavedChanges(true);
    setIsSaved(false);
    scheduleRecoverySnapshot();
  };

  const markDraftClean = () => {
    clearRecoveryTimer();
    hasUnsavedChangesRef.current = false;
    setHasUnsavedChanges(false);
  };

  const confirmDraftReplacement = () => {
    if (!hasUnsavedChangesRef.current) return true;
    const revision = draftChangeRevisionRef.current;
    const approved = window.confirm('Tài liệu hiện tại có thay đổi chưa lưu. Nếu tiếp tục, tài liệu hiện tại sẽ bị thay thế. Bạn có muốn tiếp tục?');
    return approved && revision === draftChangeRevisionRef.current;
  };

  const editor = useEditor({
    extensions: editorExtensions,
    content: defaultDocumentState,
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor: updatedEditor }) => {
      if (!suppressDraftTrackingRef.current) markDraftChanged();
      calculateStats(updatedEditor);
    },
  });

  editorRef.current = editor;

  useEffect(() => {
    recoveryMountedRef.current = true;
    let active = true;
    setRecoveryMessage(null);
    void recoveryStore.list(user.username).then((result) => {
      if (!active) return;
      if (!result.ok) {
        setRecoveryMessage(recoveryFailureMessage(result.reason));
        return;
      }
      const known = new Map<string, Set<number>>(
        [...recoveryKnownRevisionsRef.current].map(([localId, revisions]) => [localId, new Set(revisions)])
      );
      for (const snapshot of result.value) {
        const revisions = known.get(snapshot.localDocumentId) ?? new Set<number>();
        revisions.add(snapshot.revision);
        known.set(snapshot.localDocumentId, revisions);
      }
      recoveryKnownRevisionsRef.current = known;
      setRecoverySnapshots((current) => mergeRecoverySnapshots(result.value, current));
    }).catch(() => {
      if (active) setRecoveryMessage(recoveryFailureMessage('storage'));
    });
    return () => { active = false; };
  }, [user.username]);

  useEffect(() => {
    recoveryMountedRef.current = true;
    return () => {
      recoveryMountedRef.current = false;
      clearRecoveryTimer();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    };
  }, []);

  function clearRecoveryTimer() {
    if (recoveryTimerRef.current !== null) {
      window.clearTimeout(recoveryTimerRef.current);
      recoveryTimerRef.current = null;
    }
  }

  function beginLocalDocument(sourceDriveFileId?: string, id = createLocalDocumentId(), revision = 0) {
    clearRecoveryTimer();
    documentSessionGenerationRef.current += 1;
    localDocumentIdRef.current = id;
    setLocalDocumentId(id);
    recoveryRevisionRef.current = revision;
    recoverySourceDriveFileIdRef.current = sourceDriveFileId;
  }

  function captureRecoverySnapshot(expectedLocalDocumentId = localDocumentIdRef.current): RecoverySnapshotInput | null {
    const activeEditor = editorRef.current;
    if (!activeEditor || !hasUnsavedChangesRef.current || expectedLocalDocumentId !== localDocumentIdRef.current) return null;

    const title = documentTitleRef.current;
    const content = activeEditor.getJSON();
    const hasMeaningfulContent = JSON.stringify(content) !== JSON.stringify(defaultDocumentState);
    const hasMeaningfulTitle = title.trim().length > 0 && title !== DEFAULT_DOCUMENT_TITLE;
    if (!hasMeaningfulContent && !hasMeaningfulTitle) return null;

    const snapshot: RecoverySnapshotInput = {
      localDocumentId: expectedLocalDocumentId,
      title,
      content,
      revision: recoveryRevisionRef.current,
    };
    if (recoverySourceDriveFileIdRef.current) snapshot.sourceDriveFileId = recoverySourceDriveFileIdRef.current;
    return snapshot;
  }

  function enqueueRecoveryWrite(snapshot: RecoverySnapshotInput): Promise<void> {
    const write = recoveryWriteQueueRef.current.then(async () => {
      let result;
      try {
        result = await recoveryStore.put(user.username, snapshot);
      } catch {
        if (recoveryMountedRef.current) setRecoveryMessage(recoveryFailureMessage('storage'));
        return;
      }
      if (!result.ok) {
        if (recoveryMountedRef.current) setRecoveryMessage(recoveryFailureMessage(result.reason));
        return;
      }
      const revisions = recoveryKnownRevisionsRef.current.get(snapshot.localDocumentId) ?? new Set<number>();
      revisions.add(snapshot.revision);
      recoveryKnownRevisionsRef.current.set(snapshot.localDocumentId, revisions);
      if (recoveryMountedRef.current) {
        setRecoverySnapshots((current) => replaceRecoverySnapshot(current, result.value));
        setRecoveryMessage(null);
      }
    });
    recoveryWriteQueueRef.current = write.catch(() => {
      if (recoveryMountedRef.current) setRecoveryMessage(recoveryFailureMessage('storage'));
    });
    return recoveryWriteQueueRef.current;
  }

  function scheduleRecoverySnapshot() {
    clearRecoveryTimer();
    const scheduledForDocument = localDocumentIdRef.current;
    recoveryTimerRef.current = window.setTimeout(() => {
      recoveryTimerRef.current = null;
      const snapshot = captureRecoverySnapshot(scheduledForDocument);
      if (snapshot) void enqueueRecoveryWrite(snapshot);
    }, RECOVERY_DEBOUNCE_MS);
  }

  function flushRecoverySnapshot() {
    clearRecoveryTimer();
    const snapshot = captureRecoverySnapshot();
    if (snapshot) void enqueueRecoveryWrite(snapshot);
  }

  function setEditorContentWithoutTracking(activeEditor: Editor, content: JSONContent) {
    suppressDraftTrackingRef.current = true;
    try {
      activeEditor.commands.setContent(content);
    } finally {
      suppressDraftTrackingRef.current = false;
    }
  }

  function updateTitle(title: string) {
    documentTitleRef.current = title;
    setDocumentTitle(title);
  }

  function rememberRecoveryRemoval(localId: string, revision: number) {
    const revisions = recoveryKnownRevisionsRef.current.get(localId);
    revisions?.delete(revision);
    if (revisions?.size === 0) recoveryKnownRevisionsRef.current.delete(localId);
    if (recoveryMountedRef.current) {
      setRecoverySnapshots((current) => current.filter((snapshot) =>
        snapshot.localDocumentId !== localId || snapshot.revision !== revision
      ));
    }
  }

  async function pruneSafelySavedRecovery(
    localId: string,
    savedRevision: number,
    savedTitle: string,
    savedContent: JSONContent,
  ) {
    await recoveryWriteQueueRef.current;
    try {
      const matchingSnapshot = await recoveryStore.get(user.username, localId, savedRevision);
      if (!matchingSnapshot.ok) {
        if (recoveryMountedRef.current) setRecoveryMessage(recoveryFailureMessage(matchingSnapshot.reason));
        return;
      }
      const snapshot = matchingSnapshot.value;
      if (
        !snapshot ||
        snapshot.localDocumentId !== localId ||
        snapshot.revision !== savedRevision ||
        snapshot.title !== savedTitle ||
        JSON.stringify(snapshot.content) !== JSON.stringify(savedContent)
      ) return;

      const result = await recoveryStore.remove(user.username, localId, savedRevision);
      if (!result.ok) {
        if (recoveryMountedRef.current) setRecoveryMessage(recoveryFailureMessage(result.reason));
        return;
      }
      rememberRecoveryRemoval(localId, savedRevision);
    } catch {
      if (recoveryMountedRef.current) setRecoveryMessage(recoveryFailureMessage('storage'));
    }
  }

  const handleDiscardRecovery = async (snapshot: RecoverySnapshot) => {
    try {
      const result = await recoveryStore.remove(user.username, snapshot.localDocumentId, snapshot.revision);
      if (!result.ok) {
        if (recoveryMountedRef.current) setRecoveryMessage(recoveryFailureMessage(result.reason));
        return;
      }
      rememberRecoveryRemoval(snapshot.localDocumentId, snapshot.revision);
      if (recoveryMountedRef.current) setRecoveryMessage(null);
    } catch {
      if (recoveryMountedRef.current) setRecoveryMessage(recoveryFailureMessage('storage'));
    }
  };

  const handleRestoreRecovery = async (snapshot: RecoverySnapshot) => {
    const activeEditor = editorRef.current;
    if (!activeEditor) return;
    const draftRevisionBeforeLoad = draftChangeRevisionRef.current;
    const localDocumentIdBeforeLoad = localDocumentIdRef.current;
    if (hasUnsavedChangesRef.current && !window.confirm(
      'The current editor has unsaved changes. Restore this local copy and replace the editor contents?'
    )) return;

    let result;
    try {
      result = await recoveryStore.get(user.username, snapshot.localDocumentId, snapshot.revision);
    } catch {
      if (recoveryMountedRef.current) setRecoveryMessage(recoveryFailureMessage('storage'));
      return;
    }
    if (!result.ok) {
      if (recoveryMountedRef.current) setRecoveryMessage(recoveryFailureMessage(result.reason));
      return;
    }
    if (!result.value) {
      rememberRecoveryRemoval(snapshot.localDocumentId, snapshot.revision);
      if (recoveryMountedRef.current) setRecoveryMessage('This local recovery copy is no longer available or may be damaged.');
      return;
    }
    if (
      draftChangeRevisionRef.current !== draftRevisionBeforeLoad ||
      localDocumentIdRef.current !== localDocumentIdBeforeLoad
    ) {
      if (recoveryMountedRef.current) setRecoveryMessage('The editor changed while recovery was loading. Choose Restore again to replace it.');
      return;
    }

    const recovered = result.value;
    flushRecoverySnapshot();
    const knownRevisions = recoveryKnownRevisionsRef.current.get(recovered.localDocumentId) ?? new Set<number>();
    const highestKnownRevision = Math.max(
      recovered.revision,
      ...knownRevisions,
      ...(localDocumentIdRef.current === recovered.localDocumentId ? [recoveryRevisionRef.current] : []),
    );
    beginLocalDocument(recovered.sourceDriveFileId, recovered.localDocumentId, highestKnownRevision);
    setEditorContentWithoutTracking(activeEditor, recovered.content);
    calculateStats(activeEditor);
    setCurrentDriveFileId(null);
    updateTitle(recovered.title);
    markDraftChanged();
    setIsSaved(false);
    setSelectedAiResources([]);
    setRecoveryMessage(null);
    showToast('Local recovery restored. Save to Drive when ready.');
  };

  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!hasUnsavedChangesRef.current) return;
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    let active = true;
    void fetch('/api/spellcheck/dictionary')
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !Array.isArray(result.words)) {
          throw new Error(result.error || 'Không tải được từ điển của tài khoản.');
        }
        if (!active) return;
        const words = result.words.filter((word: unknown): word is string => typeof word === 'string');
        userDictionaryWordsRef.current = words;
        setUserDictionaryWords(words);
        dictionaryErrorRef.current = null;
        setDictionaryError(null);
        spellcheckControlsRef.current?.refresh();
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof Error ? error.message : 'Không tải được từ điển của tài khoản.';
        dictionaryErrorRef.current = message;
        setDictionaryError(message);
      });
    return () => { active = false; };
  }, []);

  const { healthScore, issueCount, issues, activeProfile, setProfile, reevaluate, lastEvaluatedAt } = useDocumentAudit({
    editor,
    debounceMs: 150,
    initialProfile: 'NĐ 30/2020 TVCI',
  });

  useEffect(() => { if (editor) calculateStats(editor); }, [editor]);

  const handleNewDocument = () => {
    if (!window.confirm('Khởi tạo tài liệu mới? Các thay đổi chưa lưu sẽ bị xóa.')) return;
    flushRecoverySnapshot();
    beginLocalDocument();
    if (editor) {
      setEditorContentWithoutTracking(editor, defaultDocumentState);
      calculateStats(editor);
    }
    markDraftClean();
    setCurrentDriveFileId(null);
    recoverySourceDriveFileIdRef.current = undefined;
    updateTitle(DEFAULT_DOCUMENT_TITLE);
    setIsSaved(false);
    setSelectedAiResources([]);
    setShowOnboarding(true);
    showToast('Đã khởi tạo văn bản mới');
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !editor) return;
    try {
      if (!confirmDraftReplacement()) return;
      const requestedSessionGeneration = documentSessionGenerationRef.current;
      const requestedDraftRevision = draftChangeRevisionRef.current;
      const importedJson = await importDocx(await file.arrayBuffer());
      if (
        documentSessionGenerationRef.current !== requestedSessionGeneration ||
        draftChangeRevisionRef.current !== requestedDraftRevision
      ) return;
      flushRecoverySnapshot();
      beginLocalDocument();
      setEditorContentWithoutTracking(editor, importedJson);
      calculateStats(editor);
      setCurrentDriveFileId(null);
      recoverySourceDriveFileIdRef.current = undefined;
      updateTitle(file.name);
      markDraftChanged();
      setIsSaved(false)
      setSelectedAiResources([]);
      showToast(`Đã nhập tài liệu "${file.name}"`);
    } catch (error) {
      console.error('[Editor] Failed to import DOCX:', error);
      window.alert('Không thể mở tệp DOCX. Vui lòng kiểm tra định dạng tệp.');
    } finally {
      event.target.value = '';
    }
  };

  const runPreflight = async (actionLabel: string): Promise<boolean> => {
    const controls = spellcheckControlsRef.current;
    setSpellcheckLoading(true);
    spellcheckErrorRef.current = null;
    setSpellcheckError(null);
    return runSpellcheckPreflight(
      actionLabel,
      async () => {
        if (!controls) throw new Error('Trình soạn thảo chưa sẵn sàng để quét văn bản.');
        return controls.scanNow();
      },
      (message) => window.confirm(message),
      () => spellcheckErrorRef.current || dictionaryErrorRef.current
    ).finally(() => setSpellcheckLoading(false));
  };

  const handleSpellcheck = async () => {
    setSidebarOpen(true);
    setActiveTab('spellcheck');
    setSpellcheckLoading(true);
    setSpellcheckError(null);
    spellcheckErrorRef.current = null;
    const controls = spellcheckControlsRef.current;
    if (!controls) {
      const message = 'Trình soạn thảo chưa sẵn sàng để quét văn bản.';
      spellcheckErrorRef.current = message;
      setSpellcheckError(message);
      setSpellcheckLoading(false);
      return;
    }
    await controls.scanNow();
  };

  const handleSelectSpellcheckIssue = (issue: SpellcheckIssue) => {
    if (!editor) return;
    setSelectedSpellcheckIssueId(issue.id);
    editor.chain()
      .setTextSelection({ from: issue.from, to: issue.to })
      .scrollIntoView()
      .focus()
      .run();
  };

  const handleApplySpellcheckSuggestion = (issue: SpellcheckIssue, suggestion: string) => {
    if (!editor || !issue.suggestions.includes(suggestion)) return;
    editor.chain()
      .focus()
      .insertContentAt({ from: issue.from, to: issue.to }, suggestion)
      .run();
    setSelectedSpellcheckIssueId(null);
    setIsSaved(false);
  };

  const handleIgnoreSpellcheckIssue = (issue: SpellcheckIssue) => {
    ignoredSpellcheckIssueIdsRef.current.add(issue.id);
    setSelectedSpellcheckIssueId(null);
    if (spellcheckControlsRef.current) void spellcheckControlsRef.current.scanNow();
  };

  const persistDictionaryChange = async (term: string, method: 'POST' | 'DELETE') => {
    const response = await fetch('/api/spellcheck/dictionary', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ term }),
    });
    const result = await response.json();
    if (!response.ok || !Array.isArray(result.words)) {
      throw new Error(result.error || 'Không cập nhật được từ điển của tài khoản.');
    }
    const words = result.words.filter((word: unknown): word is string => typeof word === 'string');
    userDictionaryWordsRef.current = words;
    setUserDictionaryWords(words);
    if (spellcheckControlsRef.current) void spellcheckControlsRef.current.scanNow();
  };

  const handleAddSpellcheckTerm = async (issue: SpellcheckIssue) => {
    try {
      await persistDictionaryChange(issue.text, 'POST');
      setSelectedSpellcheckIssueId(null);
      showToast(`Đã thêm “${issue.text}” vào từ điển của tài khoản`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Không cập nhật được từ điển của tài khoản.');
    }
  };

  const handleRemoveSpellcheckTerm = async (term: string) => {
    try {
      await persistDictionaryChange(term, 'DELETE');
      showToast(`Đã xóa “${term}” khỏi từ điển của tài khoản`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Không cập nhật được từ điển của tài khoản.');
    }
  };

  const handleExportDocx = async () => {
    if (!editor) return;
    if (!await runPreflight('xuất DOCX')) return;
    try {
      const blob = await exportDocx(editor.getJSON(), { title: documentTitle, outputType: 'blob' }) as Blob;
      downloadDocx(blob, documentTitle);
      showToast('Đã xuất DOCX về thiết bị này');
    } catch (error) {
      console.error('[Editor] Failed to export DOCX:', error);
      window.alert('Lỗi xuất tệp DOCX. Vui lòng thử lại.');
    }
  };

  const handleSaveToDrive = async (saveAs = false) => {
    if (driveSaveInFlightRef.current) return;
    if (!editor || !driveConnected) {
      if (user.username === 'khach') {
        showToast('Văn bản đang được tự động lưu tạm trên máy này');
      } else if (!driveConnected) {
        showToast('Kết nối Google Drive để lưu dài hạn');
      }
      return;
    }
    driveSaveInFlightRef.current = true;
    try {
      const requestedSessionGeneration = documentSessionGenerationRef.current;
      const requestedLocalDocumentId = localDocumentIdRef.current;
      if (!await runPreflight(saveAs ? 'lưu bản sao vào Google Drive' : 'lưu vào Google Drive')) return;
      if (
        documentSessionGenerationRef.current !== requestedSessionGeneration ||
        localDocumentIdRef.current !== requestedLocalDocumentId
      ) {
        showToast('The active document changed during the save check. Retry saving the current document.');
        return;
      }
      const content = editor.getJSON();
      const saveRevision = draftChangeRevisionRef.current;
      const savedLocalDocumentId = localDocumentIdRef.current;
      const savedRecoveryRevision = recoveryRevisionRef.current;
      const savedSessionGeneration = documentSessionGenerationRef.current;
      const savedTitle = documentTitleRef.current;
      const endpoint = !saveAs && currentDriveFileId ? `/api/drive/documents/${currentDriveFileId}` : '/api/drive/documents';
      try {
        const response = await fetch(endpoint, {
          method: currentDriveFileId && !saveAs ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: savedTitle, content }),
        });
        const result = await response.json();
        if (!response.ok) {
          showToast(result.error || 'Không thể lưu vào Google Drive');
          return;
        }
        const stillInSavedDocument =
          localDocumentIdRef.current === savedLocalDocumentId &&
          documentSessionGenerationRef.current === savedSessionGeneration;
        if (result.resource?.fileId && stillInSavedDocument) {
          setCurrentDriveFileId(result.resource.fileId);
          recoverySourceDriveFileIdRef.current = result.resource.fileId;
        }
        const savedCurrentRevision = stillInSavedDocument && draftChangeRevisionRef.current === saveRevision;
        if (stillInSavedDocument) {
          if (savedCurrentRevision) markDraftClean();
          setIsSaved(savedCurrentRevision);
        }
        await pruneSafelySavedRecovery(savedLocalDocumentId, savedRecoveryRevision, savedTitle, content);
        showToast(saveAs ? `Đã lưu bản sao "${savedTitle}" vào Drive` : `Đã lưu "${savedTitle}" vào Drive`);
      } catch {
        showToast('Không thể kết nối Google Drive. Nội dung vẫn chỉ nằm trong phiên hiện tại.');
      }
    } finally {
      driveSaveInFlightRef.current = false;
    }
  };

  const handleOpenDriveDocument = (document: ResourceEntry) => {
    if (!editor || document.content === undefined) return;
    if (!confirmDraftReplacement()) return;
    flushRecoverySnapshot();
    beginLocalDocument(document.fileId);
    setEditorContentWithoutTracking(editor, document.content as JSONContent);
    calculateStats(editor);
    markDraftClean();
    setCurrentDriveFileId(document.fileId);
    recoverySourceDriveFileIdRef.current = document.fileId;
    updateTitle(document.title);
    setIsSaved(true);
    setSelectedAiResources([]);
    showToast(`Đã mở "${document.title}" từ Drive`);
  };

  const handleApplyPersonalTemplate = (template: ResourceEntry) => {
    if (!editor || template.content === undefined) return;
    if (!confirmDraftReplacement()) return;
    flushRecoverySnapshot();
    beginLocalDocument();
    setEditorContentWithoutTracking(editor, template.content as JSONContent);
    calculateStats(editor);
    setCurrentDriveFileId(null);
    recoverySourceDriveFileIdRef.current = undefined;
    updateTitle(`${template.title} - Bản mới`);
    markDraftChanged();
    setSelectedAiResources([]);
    showToast(`Đã tạo văn bản từ mẫu "${template.title}"`);
  };

  const handleApplyDraftingWizard = (result: DraftingWizardResult): boolean => {
    if (!editor) {
      showToast('Trình soạn thảo A4 chưa sẵn sàng. Bản nháp vẫn còn trong cửa sổ này.');
      return false;
    }

    const template = getTemplateById(result.templateId);
    if (!template || !isOfficialTemplateVerified(template)) {
      showToast('Mẫu đã chọn không còn ở trạng thái kiểm chứng hợp lệ. Bản nháp vẫn được giữ lại.');
      return false;
    }

    let nextDocument;
    try {
      nextDocument = renderDraftingWizardTemplate(template.id, result.fields, result.body);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Không thể dựng mẫu A4 đã chọn.');
      return false;
    }

    if (editor.getText().trim() && !window.confirm('A4 hiện tại đã có nội dung. Áp dụng mẫu mới sẽ thay thế nội dung đó. Bạn có muốn tiếp tục?')) {
      return false;
    }

    editor.commands.setContent(nextDocument, { emitUpdate: true });
    setSelectedTemplate(template);
    setTemplateFormValues(result.fields);
    setDraftsByTemplate((current) => ({ ...current, [template.id]: result.fields }));
    setShowOnboarding(false);
    setSidebarOpen(true);
    setActiveTab('templates');
    showToast('Đã áp dụng mẫu và nội dung đã duyệt vào A4.');
    return true;
  };

  const handleApplySafeFix = () => {
    if (!editor) return;
    applySafeFixes(editor, issues);
    reevaluate();
    setIsSaved(false);
  };

  const handleFixIssue = (issue: ValidationIssue) => {
    if (!editor) return;
    applySingleFix(editor, issue);
    reevaluate();
    setIsSaved(false);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  };

  const handleOpenDrive = () => {
    setSidebarOpen(true);
    setActiveTab('personal');
  };
  const currentDocument = editor ? { title: documentTitle, content: editor.getJSON() } : undefined;
  const offeredRecoverySnapshots = recoverySnapshots.filter((snapshot) => snapshot.localDocumentId !== localDocumentId);
  const selectedAiContext = useMemo(
    () => buildSelectedAiContext(selectedAiResources, selectedAiResources.map((resource) => resource.fileId)),
    [selectedAiResources]
  );
  const handleSelectedContextItemsChange = useCallback((items: ResourceEntry[]) => setSelectedAiResources(items), []);
  const handleSelectedContextConsumed = useCallback(() => setSelectedAiResources([]), []);
  const handleRemoveSelectedContextItem = useCallback((fileId: string) => {
    setSelectedAiResources((items) => items.filter((item) => item.fileId !== fileId));
  }, []);

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-slate-100">
      {toastMessage && <div
        role="status"
        aria-live="polite"
        style={sidebarOpen && sidebarWidth !== DEFAULT_SIDEBAR_WIDTH ? ({ '--toast-left': `${sidebarWidth}px` } as React.CSSProperties) : undefined}
        className={`pointer-events-none absolute inset-x-3 bottom-8 top-auto z-20 flex justify-end sm:inset-x-4 xl:bottom-10 xl:left-[336px] xl:right-4 ${sidebarOpen && sidebarWidth !== DEFAULT_SIDEBAR_WIDTH ? 'xl:!left-[var(--toast-left)]' : ''}`}
      >
        <span className="max-w-full break-words rounded-full border border-slate-700 bg-slate-900 px-4 py-2 text-right text-xs font-semibold text-white shadow-lg">{toastMessage}</span>
      </div>}
      <input type="file" ref={fileInputRef} accept=".docx" className="hidden" onChange={handleFileChange} />
      <Header
        documentTitle={documentTitle}
        isSaved={isSaved}
        sidebarOpen={sidebarOpen}
        username={user.username}
        role={user.role}
        driveConnected={driveConnected}
        onTitleChange={(title) => {
          if (title !== documentTitle) {
            updateTitle(title);
            markDraftChanged();
          }
        }}
        onToggleSidebar={() => setSidebarOpen((open) => !open)}
        sidebarToggleRef={sidebarToggleRef}
        aiDraftingTriggerRef={aiDraftingTriggerRef}
        onOpenAiDrafting={() => setAiDraftingWizardOpen(true)}
        onNewDocument={handleNewDocument}
        onImportDocx={() => fileInputRef.current?.click()}
        onExportDocx={handleExportDocx}
        onSaveToDrive={() => void handleSaveToDrive()}
        onSaveAsToDrive={() => void handleSaveToDrive(true)}
        onOpenDrive={handleOpenDrive}
        onLogout={() => void handleLogout()}
        onOpenSettings={() => showToast('Cài đặt AI có trong bảng Trợ lý AI')}
      />
      <div className={`relative flex flex-1 overflow-hidden ${isResizingSidebar ? 'select-none cursor-col-resize' : ''}`}>
        <Sidebar
          isOpen={sidebarOpen}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onClose={() => setSidebarOpen(false)}
          width={sidebarWidth}
          isGuest={user.username === 'khach'}
          selectedTemplate={selectedTemplate}
          onSelectTemplate={(tpl) => {
            setSelectedTemplate(tpl);
            if (tpl) setShowOnboarding(false);
          }}
          formValues={templateFormValues}
          onFormValuesChange={setTemplateFormValues}
          draftsByTemplate={draftsByTemplate}
          onDraftsByTemplateChange={setDraftsByTemplate}
          healthScore={healthScore}
          lastEvaluatedAt={lastEvaluatedAt}
          issueCount={issueCount}
          issues={issues}
          onApplySafeFix={handleApplySafeFix}
          onFixIssue={handleFixIssue}
          spellcheckIssues={spellcheckIssues}
          selectedSpellcheckIssueId={selectedSpellcheckIssueId}
          userDictionaryWords={userDictionaryWords}
          spellcheckLoading={spellcheckLoading}
          spellcheckError={dictionaryError || spellcheckError}
          onSelectSpellcheckIssue={handleSelectSpellcheckIssue}
          onApplySpellcheckSuggestion={handleApplySpellcheckSuggestion}
          onIgnoreSpellcheckIssue={handleIgnoreSpellcheckIssue}
          onAddSpellcheckTerm={handleAddSpellcheckTerm}
          onRemoveSpellcheckTerm={handleRemoveSpellcheckTerm}
          editor={editor}
          driveConnected={driveConnected}
          currentDocument={currentDocument}
          onOpenDriveDocument={handleOpenDriveDocument}
          onApplyPersonalTemplate={handleApplyPersonalTemplate}
          selectedContextItems={selectedAiResources}
          onSelectedContextItemsChange={handleSelectedContextItemsChange}
          selectedContext={selectedAiContext}
          onRemoveSelectedContextItem={handleRemoveSelectedContextItem}
          onSelectedContextConsumed={handleSelectedContextConsumed}
        />
        {sidebarOpen && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Điều chỉnh tỉ lệ chiều ngang thanh nhập liệu"
            aria-valuemin={MIN_SIDEBAR_WIDTH}
            aria-valuemax={MAX_SIDEBAR_WIDTH}
            aria-valuenow={sidebarWidth}
            tabIndex={0}
            title="Kéo để thay đổi chiều rộng · Nhấp đúp để đặt lại mặc định"
            onMouseDown={startResizingSidebar}
            onDoubleClick={resetSidebarWidth}
            onKeyDown={handleResizerKeyDown}
            className="hidden xl:flex w-1.5 shrink-0 cursor-col-resize items-center justify-center bg-slate-200/70 transition-colors hover:bg-primary-400 active:bg-primary-500 focus-visible:outline-none focus-visible:bg-primary-500 group"
          >
            <div className="h-8 w-0.5 rounded-full bg-slate-400/70 group-hover:bg-white transition-colors" />
          </div>
        )}
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-slate-100">
          {(offeredRecoverySnapshots.length > 0 || recoveryMessage) && <section aria-label="Local recovery" className="mx-3 mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950 sm:mx-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h2 className="font-semibold">Local recovery</h2>
              <p className="text-amber-800">These copies stay on this device and are not saved to Drive.</p>
            </div>
            {recoveryMessage && <p role="status" aria-label="Recovery status" aria-live="polite" className="mt-1">{recoveryMessage}</p>}
            {offeredRecoverySnapshots.length > 0 && <ul className="mt-2 space-y-1">
              {offeredRecoverySnapshots.map((snapshot) => <li key={`${snapshot.localDocumentId}:${snapshot.revision}`} className="flex flex-wrap items-center gap-2 rounded border border-amber-200 bg-white/70 px-2 py-1">
                <span className="min-w-0 flex-1 break-words font-medium">{snapshot.title || 'Untitled draft'}</span>
                <button type="button" aria-label={`Restore ${snapshot.title}`} onClick={() => { void handleRestoreRecovery(snapshot); }} className="rounded px-2 py-1 font-semibold text-indigo-700 underline hover:bg-indigo-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600">Restore</button>
                <button type="button" aria-label={`Discard ${snapshot.title}`} onClick={() => { void handleDiscardRecovery(snapshot); }} className="rounded px-2 py-1 text-slate-700 underline hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-600">Discard</button>
              </li>)}
            </ul>}
          </section>}
          <EditorToolbar
            editor={editor}
            onSpellcheck={() => { void handleSpellcheck(); }}
            spellcheckIssueCount={spellcheckIssues.length}
            spellcheckLoading={spellcheckLoading}
          />
          {showOnboarding && !selectedTemplate && (
            <div className="px-3 pt-2 sm:px-4">
              <DocumentOnboardingCard
                onSelectTemplate={() => {
                  setShowOnboarding(false);
                  setSidebarOpen(true);
                  setActiveTab('templates');
                }}
                onBlankDocument={() => {
                  setShowOnboarding(false);
                  if (editor) {
                    editor.commands.setContent({ type: 'doc', content: [{ type: 'paragraph' }] });
                  }
                  setSidebarOpen(false);
                }}
                onInspectDocument={() => {
                  setShowOnboarding(false);
                  setSidebarOpen(true);
                  setActiveTab('audit');
                }}
                onDismiss={() => setShowOnboarding(false)}
              />
            </div>
          )}
          <A4Canvas editor={editor} />
        </main>
      </div>
      <StatusBar wordCount={wordCount} paragraphCount={paragraphCount} healthScore={healthScore} issueCount={issueCount}
        activeProfile={activeProfile} profileName={activeProfile} onProfileChange={setProfile} onOpenAudit={() => { setSidebarOpen(true); setActiveTab('audit'); }} />
      {aiDraftingWizardOpen && (
        <AiDraftingWizardModal
          onClose={() => setAiDraftingWizardOpen(false)}
          onApply={handleApplyDraftingWizard}
          returnFocusRef={aiDraftingTriggerRef}
        />
      )}
    </div>
  );
}

function createLocalDocumentId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  } catch {
    // Fall back to a per-document identifier when secure random IDs are unavailable.
  }
  return `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function replaceRecoverySnapshot(snapshots: RecoverySnapshot[], next: RecoverySnapshot): RecoverySnapshot[] {
  return mergeRecoverySnapshots(snapshots, [next]);
}

function mergeRecoverySnapshots(...groups: RecoverySnapshot[][]): RecoverySnapshot[] {
  const byKey = new Map<string, RecoverySnapshot>();
  for (const snapshots of groups) {
    for (const snapshot of snapshots) {
      byKey.set(`${snapshot.localDocumentId}:${snapshot.revision}`, snapshot);
    }
  }
  return [...byKey.values()].sort((left, right) => right.updatedAt - left.updatedAt);
}

function recoveryFailureMessage(reason: RecoveryFailureReason): string {
  switch (reason) {
    case 'unavailable': return 'Local recovery is unavailable in this browser.';
    case 'quota': return 'Local recovery storage is full. Free browser storage space or save a copy to Drive.';
    case 'too-large': return 'This document is too large for local recovery.';
    case 'invalid': return 'This local recovery copy could not be validated.';
    case 'storage': return 'Local recovery is temporarily unavailable.';
  }
}
