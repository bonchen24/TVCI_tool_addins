import React from 'react';
import type { JSONContent } from '@tiptap/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { importDocx } from '@/docx';
import EditorWorkspace from './EditorWorkspace';

const harness = vi.hoisted(() => ({
  exportDocx: vi.fn(async () => new Blob(['docx'])),
  downloadDocx: vi.fn(),
}));
const recoveryHarness = vi.hoisted(() => ({
  list: vi.fn(),
  get: vi.fn(),
  put: vi.fn(),
  remove: vi.fn(),
}));
let accountDictionaryWords: string[] = [];

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock('@/docx', () => ({
  importDocx: vi.fn(),
  exportDocx: harness.exportDocx,
  downloadDocx: harness.downloadDocx,
}));
vi.mock('@/editor/recovery-store', () => ({
  createRecoveryStore: () => ({
    list: recoveryHarness.list,
    get: recoveryHarness.get,
    put: recoveryHarness.put,
    remove: recoveryHarness.remove,
  }),
}));
vi.mock('@/hooks/useDocumentAudit', () => ({
  useDocumentAudit: () => ({ healthScore: 100, issueCount: 0, issues: [], activeProfile: 'test', setProfile: vi.fn(), reevaluate: vi.fn() }),
}));
vi.mock('@/spellcheck/dictionary', () => ({
  getVietnameseDictionary: async () => ({
    has: (word: string) => word.toLocaleLowerCase('vi') === 'bản',
    suggest: (word: string) => word.toLocaleLowerCase('vi') === 'bảnn' ? ['bản'] : [],
  }),
}));
vi.mock('@/components/layout/Header', () => ({
  Header: ({ documentTitle, isGuest, isSaved, onTitleChange, onExportDocx, onSaveDocument, onSaveAsDocument, onOpenAiDrafting }: { documentTitle: string; isGuest?: boolean; isSaved: boolean; onTitleChange: (title: string) => void; onExportDocx: () => void; onSaveDocument: () => void; onSaveAsDocument: () => void; onOpenAiDrafting?: () => void }) => (
    <div>
      <output data-testid="document-title">{documentTitle}</output>
      <output data-testid="library-mode">{isGuest ? 'guest-local' : 'account-memory'}</output>
      <output data-testid="saved-state">{isSaved ? 'saved' : 'unsaved'}</output>
      <button type="button" data-testid="save-as-document" onClick={onSaveAsDocument}>Save copy</button>
      <button type="button" data-testid="change-title" onClick={() => onTitleChange('Draft title.docx')}>Change title</button>
      <button type="button" data-testid="export-docx" onClick={onExportDocx}>Xuất DOCX</button>
      <button type="button" data-testid="save-document" onClick={onSaveDocument}>Lưu tài liệu</button>
      <button type="button" data-testid="open-ai-drafting" onClick={() => onOpenAiDrafting?.()}>Soạn thảo AI</button>
    </div>
  ),
}));
vi.mock('@/components/editor/A4Canvas', () => ({
  A4Canvas: ({ editor }: { editor: import('@tiptap/core').Editor | null }) => (
    <div>
      <button type="button" data-testid="insert-spellcheck-test" onClick={() => editor?.commands.setContent('<p>Bảnn</p>')}>Chèn văn bản kiểm thử</button>
      <button type="button" data-testid="edit-document" onClick={() => editor?.commands.insertContent('!')}>Sửa văn bản kiểm thử</button>
      <button type="button" onClick={() => {
        editor?.commands.setContent('<p><strong>bold</strong> plain</p>');
        editor?.commands.setTextSelection({ from: 1, to: 5 });
      }}>Prepare formatting selection</button>
      <button type="button" onClick={() => editor?.commands.setTextSelection(6)}>Move formatting selection</button>
      <output data-testid="editor-text">{editor?.getText()}</output>
    </div>
  ),
}));
vi.mock('@/components/layout/Sidebar', () => ({
  Sidebar: ({
    spellcheckIssues = [],
    activeTab,
    onApplySpellcheckSuggestion,
    onIgnoreSpellcheckIssue,
    onAddSpellcheckTerm,
    onOpenDriveDocument,
    onApplyPersonalTemplate,
    selectedContextItems = [],
    onSelectedContextItemsChange,
  }: {
    spellcheckIssues: Array<{ id: string; text: string; suggestions: string[] }>;
    activeTab: string;
    onApplySpellcheckSuggestion: (issue: { id: string; text: string; suggestions: string[] }, suggestion: string) => void;
    onIgnoreSpellcheckIssue: (issue: { id: string; text: string; suggestions: string[] }) => void;
    onAddSpellcheckTerm: (issue: { id: string; text: string; suggestions: string[] }) => void;
    onOpenDriveDocument: (resource: import('@/memory/types').ResourceEntry) => void;
    onApplyPersonalTemplate: (resource: import('@/memory/types').ResourceEntry) => void;
    selectedContextItems: import('@/memory/types').ResourceEntry[];
    onSelectedContextItemsChange: (items: import('@/memory/types').ResourceEntry[]) => void;
  }) => (
    <section aria-label="Spellcheck results" data-active-tab={activeTab}>
      <output data-testid="selected-references">{selectedContextItems.map((item) => item.fileId).join(',')}</output>
      <button type="button" data-testid="select-reference" onClick={() => onSelectedContextItemsChange([{
        fileId: 'reference-1', category: 'knowledge', title: 'Reference', createdAt: '', updatedAt: '', schemaVersion: 1,
      }])}>Select reference</button>
      <button type="button" data-testid="open-saved-document" onClick={() => onOpenDriveDocument({
        fileId: 'doc-2', category: 'documents', title: 'Saved library document', createdAt: '', updatedAt: '', schemaVersion: 1,
        content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Library document content' }] }] },
      })}>Open saved document</button>
      <button type="button" data-testid="open-other-saved-document" onClick={() => onOpenDriveDocument({
        fileId: 'doc-3', category: 'documents', title: 'Other library document', createdAt: '', updatedAt: '', schemaVersion: 1,
        content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Other document content' }] }] },
      })}>Open other saved document</button>
      <button type="button" data-testid="apply-personal-template" onClick={() => onApplyPersonalTemplate({
        fileId: 'template-1', category: 'templates', title: 'Personal template', createdAt: '', updatedAt: '', schemaVersion: 1,
        content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Template content' }] }] },
      })}>Apply personal template</button>
      {spellcheckIssues.map((issue) => <article key={issue.id}>
        <span>{issue.text}</span>
        {issue.suggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => onApplySpellcheckSuggestion(issue, suggestion)}>{suggestion}</button>)}
        <button type="button" onClick={() => onIgnoreSpellcheckIssue(issue)}>Bỏ qua một lần</button>
        <button type="button" onClick={() => onAddSpellcheckTerm(issue)}>Thêm vào từ điển</button>
      </article>)}
    </section>
  ),
}));
vi.mock('@/components/layout/StatusBar', () => ({ StatusBar: () => null }));

describe('EditorWorkspace spell-check integration', () => {
  beforeEach(() => {
    harness.exportDocx.mockClear();
    harness.downloadDocx.mockClear();
    vi.mocked(importDocx).mockReset();
    recoveryHarness.list.mockReset().mockResolvedValue({ ok: true, value: [] });
    recoveryHarness.get.mockReset().mockResolvedValue({ ok: true, value: null });
    recoveryHarness.put.mockReset().mockImplementation(async (_userId, snapshot) => ({ ok: true, value: snapshot }));
    recoveryHarness.remove.mockReset().mockResolvedValue({ ok: true, value: true });
    accountDictionaryWords = [];
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === '/api/memory/settings') {
        return new Response(JSON.stringify({
          success: true,
          settings: {
            profile: { fullName: '', jobTitle: '', department: '', organization: '', defaultLocation: '', defaultSymbolPrefix: '', commonRecipients: [] },
            writingStyle: { defaultTone: 'formal', customInstruction: '', presentationNotes: '' },
            preferences: { useProfileInAi: false, useKnowledgeInAi: false, defaultRuleProfile: 'tvci-standard' },
            updatedAt: '2026-10-02T00:00:00.000Z',
          },
        }), { status: 200 });
      }
      if (url.startsWith('/api/memory/resources/knowledge?')) return new Response(JSON.stringify({ resources: [] }), { status: 200 });
      if (url === '/api/spellcheck/dictionary') {
        if (init?.method === 'POST') {
          const payload = JSON.parse(String(init.body)) as { term: string };
          accountDictionaryWords = [...accountDictionaryWords, payload.term];
        }
        if (init?.method === 'DELETE') {
          const payload = JSON.parse(String(init.body)) as { term: string };
          accountDictionaryWords = accountDictionaryWords.filter((term) => term !== payload.term);
        }
        return new Response(JSON.stringify({ success: true, words: accountDictionaryWords }), { status: 200 });
      }
      return new Response(JSON.stringify({ success: true, resource: { fileId: 'doc-1' } }), { status: 200 });
    }));
  });

  it('opens AI drafting from the workspace and keeps the reviewed draft when overwrite is declined', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);
    await waitFor(() => expect(screen.getByTestId('editor-text')).toBeInTheDocument());
    fireEvent.click(screen.getByTestId('edit-document'));
    fireEvent.click(screen.getByTestId('open-ai-drafting'));

    expect(screen.getByRole('dialog', { name: 'Trợ lý soạn thảo văn bản' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: /Công văn TVCI chuẩn/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Nội dung nguồn' }), { target: { value: 'Kính gửi: Công ty A\nKính gửi: Trung tâm B' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục soạn thủ công' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hiệu chỉnh bản thảo' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Bản nháp nội dung' }), { target: { value: 'Nội dung đã duyệt trong wizard.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra và hoàn thiện văn bản' }));
    fireEvent.click(screen.getByRole('button', { name: 'Đưa vào văn bản A4' }));

    expect(confirmSpy).toHaveBeenCalledOnce();
    expect(screen.getByRole('dialog', { name: 'Trợ lý soạn thảo văn bản' })).toBeVisible();
    expect(screen.getByTestId('editor-text')).toHaveTextContent('!');
    expect(screen.getByText('Nội dung đã duyệt trong wizard.')).toBeVisible();

    confirmSpy.mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: 'Đưa vào văn bản A4' }));

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Trợ lý soạn thảo văn bản' })).not.toBeInTheDocument());
    expect(screen.getByTestId('editor-text')).toHaveTextContent('Công ty A');
    expect(screen.getByTestId('editor-text')).toHaveTextContent('Trung tâm B');
    expect(screen.getByTestId('editor-text')).toHaveTextContent('Nội dung đã duyệt trong wizard.');
    expect(screen.getByTestId('export-docx')).toBeInTheDocument();
    confirmSpy.mockRestore();
  });

  it('refreshes formatting state after a selection-only editor transaction', async () => {
    render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);
    await waitFor(() => expect(screen.getByTitle(/Ctrl\+B/)).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: 'Prepare formatting selection' }));
    const boldButton = screen.getByTitle(/Ctrl\+B/);
    await waitFor(() => expect(boldButton).toHaveClass('bg-primary-50'));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 500));
    });

    fireEvent.click(screen.getByRole('button', { name: 'Move formatting selection' }));
    await waitFor(() => expect(boldButton).not.toHaveClass('bg-primary-50'));
  });

  it('scans the whole document on request and only changes text after a chosen suggestion', async () => {
    render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Chèn văn bản kiểm thử' }));

    expect(screen.getByTestId('editor-text')).toHaveTextContent('Bảnn');
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra chính tả' }));

    await waitFor(() => expect(screen.getByLabelText('Spellcheck results')).toHaveAttribute('data-active-tab', 'spellcheck'));
    await screen.findByRole('button', { name: 'bản' });
    expect(screen.getByTestId('editor-text')).toHaveTextContent('Bảnn');
    fireEvent.click(screen.getByRole('button', { name: 'bản' }));
    await waitFor(() => expect(screen.getByTestId('editor-text')).toHaveTextContent('bản'));
  });

  it('ignores a finding once until text changes and persists only a chosen dictionary term', async () => {
    render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Chèn văn bản kiểm thử' }));
    await screen.findByRole('button', { name: 'Thêm vào từ điển' });
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra chính tả' }));

    fireEvent.click(screen.getByRole('button', { name: 'Bỏ qua một lần' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Bỏ qua một lần' })).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Sửa văn bản kiểm thử' }));
    await screen.findByRole('button', { name: 'Thêm vào từ điển' });

    fireEvent.click(screen.getByRole('button', { name: 'Thêm vào từ điển' }));
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/spellcheck/dictionary', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ term: 'Bảnn' }),
    })));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Bỏ qua một lần' })).not.toBeInTheDocument());
  });

  it('asks before export and library save when spelling findings remain, then honors the answer', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Chèn văn bản kiểm thử' }));

    fireEvent.click(screen.getByRole('button', { name: 'Xuất DOCX' }));
    await waitFor(() => expect(confirm).toHaveBeenCalled());
    expect(confirm.mock.calls.at(-1)?.[0]).toContain('nghi ngờ chính tả');
    expect(harness.exportDocx).not.toHaveBeenCalled();

    confirm.mockImplementation(() => true);
    fireEvent.click(screen.getByRole('button', { name: 'Xuất DOCX' }));
    await waitFor(() => expect(harness.downloadDocx).toHaveBeenCalledTimes(1));

    confirm.mockClear();
    confirm.mockImplementation(() => false);
    fireEvent.click(screen.getByTestId('save-document'));
    await waitFor(() => expect(confirm).toHaveBeenCalled());
    expect(confirm.mock.calls.at(-1)?.[0]).toContain('lưu');
    expect(fetch).not.toHaveBeenCalledWith('/api/memory/resources/documents', expect.anything());

    confirm.mockImplementation(() => true);
    fireEvent.click(screen.getByTestId('save-document'));
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/memory/resources/documents', expect.objectContaining({ method: 'POST' })));
    confirm.mockRestore();
  });

  it('keeps local export unsaved and preserves the saved document id for the next save', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => {});
    render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);
    await waitFor(() => expect(screen.getByTestId('saved-state')).toHaveTextContent(/^unsaved$/));
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/memory/settings'));

    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByTestId('save-document'));
    await waitFor(() => expect(screen.getByTestId('saved-state')).toHaveTextContent(/^saved$/));
    expect(fetch).toHaveBeenCalledWith('/api/memory/resources/documents', expect.objectContaining({ method: 'POST' }));

    fireEvent.click(screen.getByTestId('edit-document'));
    await waitFor(() => expect(screen.getByTestId('saved-state')).toHaveTextContent(/^unsaved$/));
    fireEvent.click(screen.getByTestId('insert-spellcheck-test'));

    confirm.mockReturnValue(false);
    fireEvent.click(screen.getByTestId('export-docx'));
    await waitFor(() => expect(confirm).toHaveBeenCalled());
    expect(harness.exportDocx).not.toHaveBeenCalled();
    expect(screen.getByTestId('saved-state')).toHaveTextContent(/^unsaved$/);

    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByTestId('export-docx'));
    await waitFor(() => expect(harness.downloadDocx).toHaveBeenCalledTimes(1));
    expect(screen.getByTestId('saved-state')).toHaveTextContent(/^unsaved$/);

    harness.exportDocx.mockRejectedValueOnce(new Error('export failed'));
    fireEvent.click(screen.getByTestId('export-docx'));
    await waitFor(() => expect(alert).toHaveBeenCalled());
    expect(screen.getByTestId('saved-state')).toHaveTextContent(/^unsaved$/);

    fireEvent.click(screen.getByTestId('save-document'));
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/memory/resources/documents/doc-1', expect.objectContaining({ method: 'PUT' })));
    await waitFor(() => expect(screen.getByTestId('saved-state')).toHaveTextContent(/^saved$/));
    confirm.mockRestore();
    alert.mockRestore();
  });

  it('allows only one rapid library save across save variants and releases the guard after an error', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/memory/settings'));

    const fetchMock = vi.mocked(fetch);
    const fallbackFetch = fetchMock.getMockImplementation();
    let resolveFirstSave!: (response: Response) => void;
    const firstSave = new Promise<Response>((resolve) => { resolveFirstSave = resolve; });
    let saveAttempts = 0;
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input) === '/api/memory/resources/documents') {
        saveAttempts += 1;
        if (saveAttempts === 1) return firstSave;
        return new Response(JSON.stringify({ success: true, resource: { fileId: 'doc-1' } }), { status: 200 });
      }
      return fallbackFetch!(input, init);
    });

    fireEvent.click(screen.getByTestId('save-document'));
    fireEvent.click(screen.getByTestId('save-as-document'));
    await waitFor(() => expect(saveAttempts).toBe(1));
    expect(fetchMock.mock.calls.filter(([input]) => String(input) === '/api/memory/resources/documents')).toHaveLength(1);

    resolveFirstSave(new Response(JSON.stringify({ error: 'Library save failed' }), { status: 503 }));
    await screen.findByText('Library save failed');
    const documentTitle = screen.getByTestId('document-title').textContent ?? '';
    expect(document.querySelector('[aria-live="polite"]')?.textContent).toBe('Library save failed');

    fireEvent.click(screen.getByTestId('save-document'));
    await waitFor(() => expect(saveAttempts).toBe(2));
    await waitFor(() => expect(document.querySelector('[aria-live="polite"]')?.textContent).toContain(documentTitle));
    expect(fetchMock.mock.calls.filter(([input]) => String(input) === '/api/memory/resources/documents')).toHaveLength(2);
    confirm.mockRestore();
  });

  it('confirms before replacing a changed draft, preserves it on cancel, and skips confirmation when unchanged', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/memory/settings'));

    fireEvent.click(screen.getByTestId('open-saved-document'));
    await waitFor(() => expect(screen.getByTestId('editor-text')).toHaveTextContent('Library document content'));
    expect(confirm).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('open-other-saved-document'));
    await waitFor(() => expect(screen.getByTestId('editor-text')).toHaveTextContent('Other document content'));
    expect(confirm).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('edit-document'));
    fireEvent.click(screen.getByTestId('change-title'));
    fireEvent.click(screen.getByTestId('select-reference'));
    await waitFor(() => expect(screen.getByTestId('saved-state')).toHaveTextContent(/^unsaved$/));
    const draftText = screen.getByTestId('editor-text').textContent;

    fireEvent.click(screen.getByTestId('open-saved-document'));
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(confirm.mock.calls[0][0]).toMatch(/thay thế/i);
    expect(screen.getByTestId('editor-text').textContent).toBe(draftText);
    expect(screen.getByTestId('document-title')).toHaveTextContent('Draft title.docx');
    expect(screen.getByTestId('saved-state')).toHaveTextContent(/^unsaved$/);
    expect(screen.getByTestId('selected-references')).toHaveTextContent('reference-1');

    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByTestId('save-document'));
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/memory/resources/documents/doc-3', expect.objectContaining({ method: 'PUT' })));

    fireEvent.click(screen.getByTestId('edit-document'));
    fireEvent.click(screen.getByTestId('apply-personal-template'));
    await waitFor(() => expect(screen.getByTestId('editor-text')).toHaveTextContent('Template content'));
    expect(confirm.mock.calls.at(-1)?.[0]).toMatch(/thay thế/i);
    expect(screen.getByTestId('document-title')).toHaveTextContent('Personal template - Bản mới');
    expect(screen.getByTestId('selected-references')).toBeEmptyDOMElement();

    fireEvent.click(screen.getByTestId('save-document'));
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/memory/resources/documents', expect.objectContaining({ method: 'POST' })));
    confirm.mockRestore();
  });

  it('asks before importing a DOCX over a dirty saved document and preserves it when declined', async () => {
    const importedContent: JSONContent = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Imported DOCX content' }] }],
    };
    vi.mocked(importDocx).mockResolvedValue(importedContent);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);

    try {
      render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);
      fireEvent.click(screen.getByTestId('open-saved-document'));
      await waitFor(() => expect(screen.getByTestId('editor-text')).toHaveTextContent('Library document content'));
      fireEvent.click(screen.getByTestId('edit-document'));
      await waitFor(() => expect(screen.getByTestId('saved-state')).toHaveTextContent(/^unsaved$/));

      const currentText = screen.getByTestId('editor-text').textContent;
      const currentTitle = screen.getByTestId('document-title').textContent;
      fireEvent.change(getDocxFileInput(), { target: { files: [makeDocxFile('Replacement.docx')] } });

      expect(confirm).toHaveBeenCalledTimes(1);
      expect(confirm.mock.calls[0][0]).toMatch(/thay thế/i);
      expect(importDocx).not.toHaveBeenCalled();
      expect(screen.getByTestId('editor-text').textContent).toBe(currentText);
      expect(screen.getByTestId('document-title').textContent).toBe(currentTitle);
      expect(screen.getByTestId('saved-state')).toHaveTextContent(/^unsaved$/);

      confirm.mockReturnValue(true);
      fireEvent.click(screen.getByTestId('save-document'));
      await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/memory/resources/documents/doc-2', expect.objectContaining({ method: 'PUT' })));
    } finally {
      confirm.mockRestore();
    }
  });

  it('imports a DOCX without confirmation when the editor is clean', async () => {
    const importedContent: JSONContent = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Clean DOCX import' }] }],
    };
    vi.mocked(importDocx).mockResolvedValue(importedContent);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);

    try {
      render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);
      fireEvent.change(getDocxFileInput(), { target: { files: [makeDocxFile('Clean.docx')] } });

      await waitFor(() => expect(screen.getByTestId('editor-text')).toHaveTextContent('Clean DOCX import'));
      expect(importDocx).toHaveBeenCalledTimes(1);
      expect(confirm).not.toHaveBeenCalled();
      expect(screen.getByTestId('document-title')).toHaveTextContent('Clean.docx');
      expect(screen.getByTestId('saved-state')).toHaveTextContent(/^unsaved$/);
    } finally {
      confirm.mockRestore();
    }
  });

  it('does not overwrite edits made while a DOCX is being imported', async () => {
    const importedContent: JSONContent = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Stale DOCX content' }] }],
    };
    let finishImport!: (content: JSONContent) => void;
    const pendingImport = new Promise<JSONContent>((resolve) => { finishImport = resolve; });
    vi.mocked(importDocx).mockReturnValue(pendingImport);
    const confirm = vi.spyOn(window, 'confirm');

    try {
      render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);
      const initialTitle = screen.getByTestId('document-title').textContent;
      fireEvent.change(getDocxFileInput(), { target: { files: [makeDocxFile('Stale.docx')] } });
      await waitFor(() => expect(importDocx).toHaveBeenCalledTimes(1));

      fireEvent.click(screen.getByTestId('edit-document'));
      const editedText = screen.getByTestId('editor-text').textContent;
      await act(async () => {
        finishImport(importedContent);
        await pendingImport;
      });

      expect(screen.getByTestId('editor-text').textContent).toBe(editedText);
      expect(screen.getByTestId('document-title').textContent).toBe(initialTitle);
      expect(screen.getByTestId('saved-state')).toHaveTextContent(/^unsaved$/);
      expect(confirm).not.toHaveBeenCalled();
    } finally {
      confirm.mockRestore();
    }
  });

  it('warns on beforeunload only for dirty drafts, keeps warning during Drive save and after export, and removes the listener on unmount', async () => {
    const addListener = vi.spyOn(window, 'addEventListener');
    const removeListener = vi.spyOn(window, 'removeEventListener');
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const view = render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);
    const listenerCalls = (calls: typeof addListener.mock.calls) => calls.filter(([type]) => type === 'beforeunload');
    const dispatchBeforeUnload = () => {
      const event = new Event('beforeunload', { cancelable: true }) as BeforeUnloadEvent;
      const preventDefault = vi.spyOn(event, 'preventDefault');
      window.dispatchEvent(event);
      return { event, preventDefault };
    };

    try {
      await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/memory/settings'));
      expect(listenerCalls(addListener.mock.calls)).toHaveLength(0);
      expect(dispatchBeforeUnload().event.defaultPrevented).toBe(false);

      fireEvent.click(screen.getByTestId('edit-document'));
      fireEvent.click(screen.getByTestId('edit-document'));
      await waitFor(() => expect(screen.getByTestId('saved-state')).toHaveTextContent(/^unsaved$/));
      await waitFor(() => expect(listenerCalls(addListener.mock.calls)).toHaveLength(1));
      const dirtyEvent = dispatchBeforeUnload();
      expect(dirtyEvent.event.defaultPrevented).toBe(true);
      expect(dirtyEvent.event.returnValue).toBeFalsy();
      expect(dirtyEvent.preventDefault).toHaveBeenCalledTimes(1);

      const fetchMock = vi.mocked(fetch);
      const fallbackFetch = fetchMock.getMockImplementation();
      let resolveSave!: (response: Response) => void;
      const pendingSave = new Promise<Response>((resolve) => { resolveSave = resolve; });
      fetchMock.mockImplementation(async (input, init) => {
        if (String(input) === '/api/memory/resources/documents') return pendingSave;
        return fallbackFetch!(input, init);
      });

      fireEvent.click(screen.getByTestId('save-document'));
      await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/memory/resources/documents', expect.objectContaining({ method: 'POST' })));
      expect(dispatchBeforeUnload().event.defaultPrevented).toBe(true);

      resolveSave(new Response(JSON.stringify({ success: true, resource: { fileId: 'doc-1' } }), { status: 200 }));
      await waitFor(() => expect(screen.getByTestId('saved-state')).toHaveTextContent(/^saved$/));
      await waitFor(() => expect(listenerCalls(removeListener.mock.calls)).toHaveLength(1));
      expect(dispatchBeforeUnload().event.defaultPrevented).toBe(false);

      fireEvent.click(screen.getByTestId('edit-document'));
      await waitFor(() => expect(screen.getByTestId('saved-state')).toHaveTextContent(/^unsaved$/));
      await waitFor(() => expect(listenerCalls(addListener.mock.calls)).toHaveLength(2));
      fireEvent.click(screen.getByTestId('export-docx'));
      await waitFor(() => expect(harness.downloadDocx).toHaveBeenCalledTimes(1));
      expect(screen.getByTestId('saved-state')).toHaveTextContent(/^unsaved$/);
      expect(dispatchBeforeUnload().event.defaultPrevented).toBe(true);

      view.unmount();
      expect(listenerCalls(removeListener.mock.calls)).toHaveLength(2);
      expect(dispatchBeforeUnload().event.defaultPrevented).toBe(false);
    } finally {
      view.unmount();
      confirm.mockRestore();
      addListener.mockRestore();
      removeListener.mockRestore();
    }
  });

  it('offers listed local recovery snapshots on mount without restoring them automatically', async () => {
    const snapshot = makeRecoverySnapshot({ localDocumentId: 'recovery-a', title: 'Recovered draft.docx', revision: 4 });
    recoveryHarness.list.mockResolvedValue({ ok: true, value: [snapshot] });

    render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);

    expect(await screen.findByRole('region', { name: 'Khôi phục bản nháp cục bộ' })).toBeInTheDocument();
    expect(screen.getByText('Recovered draft.docx')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Khôi phục Recovered draft.docx' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bỏ qua Recovered draft.docx' })).toBeInTheDocument();
    expect(recoveryHarness.list).toHaveBeenCalledWith('writer');
    expect(screen.getByTestId('editor-text')).not.toHaveTextContent('Recovered content');
  });

  it('restores a chosen snapshot as an unsaved local draft and discards only the selected snapshot', async () => {
    const restored = makeRecoverySnapshot({ localDocumentId: 'recovery-a', title: 'Recovered draft.docx', revision: 4 });
    const discarded = makeRecoverySnapshot({ localDocumentId: 'recovery-b', title: 'Old draft.docx', revision: 2 });
    recoveryHarness.list.mockResolvedValue({ ok: true, value: [restored, discarded] });
    recoveryHarness.get.mockResolvedValue({ ok: true, value: restored });

    render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Khôi phục Recovered draft.docx' }));

    await waitFor(() => expect(screen.getByTestId('editor-text')).toHaveTextContent('Recovered content'));
    expect(screen.getByTestId('document-title')).toHaveTextContent('Recovered draft.docx');
    expect(screen.getByTestId('saved-state')).toHaveTextContent(/^unsaved$/);
    expect(recoveryHarness.get).toHaveBeenCalledWith('writer', 'recovery-a', 4);

    fireEvent.click(screen.getByRole('button', { name: 'Bỏ qua Old draft.docx' }));
    await waitFor(() => expect(recoveryHarness.remove).toHaveBeenCalledWith('writer', 'recovery-b', 2));
    expect(screen.queryByText('Old draft.docx')).not.toBeInTheDocument();
    expect(screen.getByTestId('editor-text')).toHaveTextContent('Recovered content');
  });

  it('asks before restoring over a dirty editor and preserves the editor when the user declines', async () => {
    const snapshot = makeRecoverySnapshot({ localDocumentId: 'recovery-a', title: 'Recovered draft.docx', revision: 6 });
    recoveryHarness.list.mockResolvedValue({ ok: true, value: [snapshot] });
    recoveryHarness.get.mockResolvedValue({ ok: true, value: snapshot });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);

    fireEvent.click(screen.getByTestId('edit-document'));
    const editedText = screen.getByTestId('editor-text').textContent;
    fireEvent.click(await screen.findByRole('button', { name: 'Khôi phục Recovered draft.docx' }));
    expect(confirm).toHaveBeenCalledWith(expect.stringMatching(/thay thế/i));
    expect(screen.getByTestId('editor-text').textContent).toBe(editedText);

    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: 'Khôi phục Recovered draft.docx' }));
    await waitFor(() => expect(screen.getByTestId('editor-text')).toHaveTextContent('Recovered content'));
    expect(screen.getByTestId('saved-state')).toHaveTextContent(/^unsaved$/);
    confirm.mockRestore();
  });

  it('does not apply a recovery result after the active saved document changes during loading', async () => {
    const snapshot = makeRecoverySnapshot({ localDocumentId: 'recovery-a', title: 'Recovered draft.docx', revision: 3 });
    recoveryHarness.list.mockResolvedValue({ ok: true, value: [snapshot] });
    let finishRecovery!: (result: { ok: true; value: typeof snapshot }) => void;
    recoveryHarness.get.mockImplementation(() => new Promise((resolve) => { finishRecovery = resolve; }));
    render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Khôi phục Recovered draft.docx' }));
    fireEvent.click(screen.getByTestId('open-saved-document'));
    await waitFor(() => expect(screen.getByTestId('editor-text')).toHaveTextContent('Library document content'));

    await act(async () => finishRecovery({ ok: true, value: snapshot }));

    expect(screen.getByTestId('editor-text')).toHaveTextContent('Library document content');
    expect(screen.getByTestId('document-title')).toHaveTextContent('Saved library document');
    expect(await screen.findByRole('status', { name: 'Trạng thái khôi phục' })).toHaveTextContent(/đã thay đổi trong lúc tải/i);
  });

  it('debounces meaningful dirty titles and writes increasing recovery revisions for the active local document', async () => {
    render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);
    await waitFor(() => expect(recoveryHarness.list).toHaveBeenCalledWith('writer'));
    expect(recoveryHarness.put).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('change-title'));
    await waitFor(() => expect(recoveryHarness.put).toHaveBeenCalledTimes(1), { timeout: 2500 });
    fireEvent.click(screen.getByTestId('edit-document'));
    await waitFor(() => expect(recoveryHarness.put).toHaveBeenCalledTimes(2), { timeout: 2500 });

    const first = recoveryHarness.put.mock.calls[0];
    const second = recoveryHarness.put.mock.calls[1];
    expect(first[0]).toBe('writer');
    expect(first[1]).toMatchObject({ title: 'Draft title.docx' });
    expect(second[1].localDocumentId).toBe(first[1].localDocumentId);
    expect(second[1].revision).toBeGreaterThan(first[1].revision);
  });

  it('clears the pending recovery debounce timer when the editor unmounts', async () => {
    const clearTimeout = vi.spyOn(window, 'clearTimeout');
    const view = render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);

    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/memory/settings'));
    fireEvent.click(screen.getByTestId('edit-document'));
    view.unmount();

    expect(clearTimeout).toHaveBeenCalled();
    expect(recoveryHarness.put).not.toHaveBeenCalled();
    clearTimeout.mockRestore();
  });

  it('reports local storage quota failures in the inline recovery UI without crashing', async () => {
    recoveryHarness.put.mockResolvedValue({ ok: false, reason: 'quota' });
    render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);

    fireEvent.click(screen.getByTestId('edit-document'));

    expect(await screen.findByRole('status', { name: 'Trạng thái khôi phục' })).toHaveTextContent(/đã đầy/i);
    expect(screen.getByTestId('editor-text')).toBeInTheDocument();
  });

  it('shows compact feedback when browser recovery storage is unavailable', async () => {
    recoveryHarness.list.mockResolvedValue({ ok: false, reason: 'unavailable' });
    render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);

    expect(await screen.findByRole('status', { name: 'Trạng thái khôi phục' })).toHaveTextContent(/không hỗ trợ lưu khôi phục cục bộ/i);
    expect(screen.getByTestId('editor-text')).toBeInTheDocument();
  });

  it('keeps recovery snapshots after a failed library save and prunes only matching saved revisions after success', async () => {
    const restored = makeRecoverySnapshot({ localDocumentId: 'recovery-a', title: 'Recovered draft.docx', revision: 2 });
    const older = makeRecoverySnapshot({ localDocumentId: 'recovery-a', title: 'Older version.docx', revision: 1 });
    const newer = makeRecoverySnapshot({ localDocumentId: 'recovery-a', title: 'Newer version.docx', revision: 99 });
    const otherDocument = makeRecoverySnapshot({ localDocumentId: 'recovery-b', title: 'Other document.docx', revision: 2 });
    let latestSnapshot = restored;
    recoveryHarness.list.mockResolvedValue({ ok: true, value: [restored, older, newer, otherDocument] });
    recoveryHarness.get.mockImplementation(async (_userId, _localDocumentId, revision) => ({
      ok: true,
      value: revision === restored.revision ? restored : revision === latestSnapshot.revision ? latestSnapshot : null,
    }));
    recoveryHarness.put.mockImplementation(async (_userId, snapshot) => {
      latestSnapshot = { ...snapshot, updatedAt: Date.now(), schemaVersion: 1 };
      return { ok: true, value: latestSnapshot };
    });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Khôi phục Recovered draft.docx' }));
    await waitFor(() => expect(screen.getByTestId('editor-text')).toHaveTextContent('Recovered content'));
    await waitFor(() => expect(recoveryHarness.put).toHaveBeenCalled());

    const fetchMock = vi.mocked(fetch);
    const fallbackFetch = fetchMock.getMockImplementation();
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input) === '/api/memory/resources/documents') return new Response(JSON.stringify({ error: 'Library unavailable' }), { status: 503 });
      return fallbackFetch!(input, init);
    });
    fireEvent.click(screen.getByTestId('save-document'));
    await screen.findByText('Library unavailable');
    expect(recoveryHarness.remove).not.toHaveBeenCalled();

    fetchMock.mockImplementation(async (input, init) => {
      if (String(input) === '/api/memory/resources/documents') return new Response(JSON.stringify({ success: true, resource: { fileId: 'saved-copy' } }), { status: 200 });
      return fallbackFetch!(input, init);
    });
    fireEvent.click(screen.getByTestId('save-document'));
    await waitFor(() => expect(screen.getByTestId('saved-state')).toHaveTextContent(/^saved$/));
    await waitFor(() => expect(recoveryHarness.remove).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith('/api/memory/resources/documents', expect.objectContaining({ method: 'POST' }));

    const removedKeys = recoveryHarness.remove.mock.calls.map((call) => call.slice(0, 3));
    expect(removedKeys).toEqual([['writer', 'recovery-a', latestSnapshot.revision]]);
    expect(removedKeys).not.toContainEqual(['writer', 'recovery-a', 1]);
    expect(removedKeys).not.toContainEqual(['writer', 'recovery-a', 2]);
    expect(removedKeys).not.toContainEqual(['writer', 'recovery-a', 99]);
    expect(removedKeys).not.toContainEqual(['writer', 'recovery-b', 2]);
    confirm.mockRestore();
  });

  it('handles a corrupted snapshot that disappears during explicit restore', async () => {
    const snapshot = makeRecoverySnapshot({ localDocumentId: 'recovery-a', title: 'Corrupt draft.docx', revision: 8 });
    recoveryHarness.list.mockResolvedValue({ ok: true, value: [snapshot] });
    recoveryHarness.get.mockResolvedValue({ ok: true, value: null });
    render(<EditorWorkspace user={{ username: 'writer', role: 'user' }} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Khôi phục Corrupt draft.docx' }));

    expect(await screen.findByRole('status', { name: 'Trạng thái khôi phục' })).toHaveTextContent(/không còn tồn tại|bị hỏng/i);
    expect(screen.getByTestId('editor-text')).not.toHaveTextContent('Recovered content');
  });
});

function makeRecoverySnapshot(overrides: { localDocumentId?: string; title?: string; revision?: number } = {}) {
  return {
    localDocumentId: overrides.localDocumentId ?? 'recovery-document',
    title: overrides.title ?? 'Recovered draft.docx',
    content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Recovered content' }] }] },
    revision: overrides.revision ?? 1,
    updatedAt: Date.now(),
    schemaVersion: 1,
    sourceDriveFileId: 'source-drive-file',
  };
}

function getDocxFileInput(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error('DOCX file input was not rendered');
  return input;
}

function makeDocxFile(name: string): File {
  const file = new File(['docx content'], name, { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  Object.defineProperty(file, 'arrayBuffer', { value: vi.fn().mockResolvedValue(new ArrayBuffer(0)) });
  return file;
}
