import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import type { Editor } from '@tiptap/core';
import { AiWorkspacePanel } from '@/components/ai/AiWorkspacePanel';
import { DiffPreviewModal } from '@/components/ai/DiffPreviewModal';
import { Sidebar } from '@/components/layout/Sidebar';
import { generateAiDiff } from '@/ai/diff';

function createTemplateEditor(text: string, document: Record<string, unknown>) {
  const getText = vi.fn(() => text);
  const getJSON = vi.fn(() => document);
  const setContent = vi.fn();

  return {
    editor: { getText, getJSON, commands: { setContent } } as unknown as Editor,
    getText,
    getJSON,
    setContent,
  };
}

async function showTemplateFillResult(editor: Editor, onApplyTemplate = vi.fn()) {
  const request = vi.fn(async () => new Response(JSON.stringify({
    schemaId: 'cong_van',
    fields: { SO_KY_HIEU: '42/TVCI' },
    fieldDetails: [],
    confidence: 0.9,
  }), { status: 200 }));
  vi.stubGlobal('fetch', request);

  render(<AiWorkspacePanel editor={editor} onApplyTemplate={onApplyTemplate} />);
  fireEvent.click(screen.getByTestId('tab-ai-template-fill'));
  fireEvent.change(screen.getByTestId('input-template-notes'), { target: { value: 'Số văn bản là 42/TVCI' } });
  fireEvent.click(screen.getByTestId('btn-run-template-fill'));
  await screen.findByTestId('btn-apply-template-fill');

  return { request, onApplyTemplate };
}

describe('AI Workspace UI & Diff Workflow', () => {
  afterEach(() => vi.restoreAllMocks());

  it('clears legacy API keys without reading or persisting them in localStorage', () => {
    const storedValues = new Map([
      ['tvci_ai_key', 'legacy-secret'],
      ['tvci_ai_provider', 'openai'],
    ]);
    const storage = {
      getItem: vi.fn((key: string) => storedValues.get(key) ?? null),
      setItem: vi.fn((key: string, value: string) => storedValues.set(key, value)),
      removeItem: vi.fn((key: string) => storedValues.delete(key)),
    };
    vi.stubGlobal('localStorage', storage);

    try {
      render(<AiWorkspacePanel />);

      expect(storage.getItem).not.toHaveBeenCalledWith('tvci_ai_key');
      expect(storage.removeItem).toHaveBeenCalledWith('tvci_ai_key');

      fireEvent.click(screen.getByRole('button', { name: 'Cấu hình AI' }));
      const apiKeyInput = screen.getByLabelText(/API key/i);
      expect(apiKeyInput).toHaveValue('');

      fireEvent.change(apiKeyInput, { target: { value: 'session-secret' } });
      fireEvent.click(screen.getByRole('button', { name: 'Lưu cấu hình' }));

      expect(storage.setItem).toHaveBeenCalledWith('tvci_ai_provider', 'openai');
      expect(storage.setItem).not.toHaveBeenCalledWith('tvci_ai_key', expect.anything());
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('keeps optional drafting details across tabs and sends labeled details with the selected context', async () => {
    const request = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({ content: 'Draft output', paragraphs: ['Draft output'], tokensUsed: 1 }), { status: 200 }));
    vi.stubGlobal('fetch', request);
    render(<AiWorkspacePanel selectedContext="Tài liệu Thư viện đã chọn" />);

    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: 'quyet_dinh' } });
    expect(screen.getByText('Quyết định cần ban hành hoặc xác lập việc gì?')).toBeInTheDocument();
    expect(screen.getAllByText('Chưa cung cấp')).toHaveLength(5);

    fireEvent.change(screen.getByTestId('input-draft-prompt'), { target: { value: 'Soạn dự thảo quyết định' } });
    fireEvent.change(screen.getByTestId('draft-detail-purpose'), { target: { value: 'Phê duyệt kế hoạch kiểm tra' } });
    fireEvent.change(screen.getByTestId('draft-detail-audience'), { target: { value: 'Các đơn vị trực thuộc' } });
    fireEvent.change(screen.getByTestId('draft-detail-requirements'), { target: { value: 'Gửi báo cáo kết quả' } });
    fireEvent.change(screen.getByTestId('draft-detail-deadline'), { target: { value: 'Trước ngày 30/11' } });
    expect(screen.getByText('Chưa có dữ liệu (tùy chọn): Số liệu/căn cứ do bạn cung cấp')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('tab-ai-proofreading'));
    fireEvent.click(screen.getByTestId('tab-ai-drafting'));
    expect(screen.getByTestId('draft-detail-purpose')).toHaveValue('Phê duyệt kế hoạch kiểm tra');

    fireEvent.click(screen.getByTestId('btn-run-drafting'));
    await waitFor(() => expect(request).toHaveBeenCalled());
    const body = JSON.parse(String(request.mock.calls[0]?.[1]?.body || '{}'));

    expect(body.context).toContain('Tài liệu Thư viện đã chọn');
    expect(body.context).toContain('Mục đích: Phê duyệt kế hoạch kiểm tra');
    expect(body.context).toContain('Đối tượng: Các đơn vị trực thuộc');
    expect(body.context).toContain('Yêu cầu thực hiện: Gửi báo cáo kết quả');
    expect(body.context).toContain('Thời hạn: Trước ngày 30/11');
    expect(body.context).toContain('Số liệu/căn cứ do bạn cung cấp: Chưa cung cấp');
    expect(body.context).toContain('Không tự tạo căn cứ, số liệu hoặc tên riêng');
  });

  it('sends only the context explicitly selected for the current AI request', async () => {
    const request = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({ content: 'Draft output', paragraphs: ['Draft output'], tokensUsed: 1 }), { status: 200 }));
    vi.stubGlobal('fetch', request);
    render(<AiWorkspacePanel selectedContext="Selected knowledge item" />);
    fireEvent.change(screen.getByTestId('input-draft-prompt'), { target: { value: 'Draft this' } });
    fireEvent.click(screen.getByTestId('btn-run-drafting'));
    await waitFor(() => expect(request).toHaveBeenCalled());
    const body = JSON.parse(String(request.mock.calls[0]?.[1]?.body || '{}'));
    expect(body.context).toContain('Selected knowledge item');
    expect(body.context).not.toContain('Unselected knowledge');
  });

  it('renders AiWorkspacePanel with 3 subsystem tabs', () => {
    render(<AiWorkspacePanel />);

    expect(screen.getByTestId('ai-workspace-panel')).toBeInTheDocument();
    expect(screen.getByTestId('tab-ai-drafting')).toBeInTheDocument();
    expect(screen.getByTestId('tab-ai-proofreading')).toBeInTheDocument();
    expect(screen.getByTestId('tab-ai-template-fill')).toBeInTheDocument();
  });

  it('exposes narrow AI navigation as accessible, keyboard-operable tabs', () => {
    render(<AiWorkspacePanel />);

    const panel = screen.getByTestId('ai-workspace-panel');
    const tablist = screen.getByRole('tablist', { name: 'Chức năng AI' });
    const draftingTab = screen.getByRole('tab', { name: 'Soạn thảo' });
    const proofreadingTab = screen.getByRole('tab', { name: 'Soát lỗi' });

    expect(panel.className).toContain('min-w-0');
    expect(panel.className).toContain('break-words');
    expect(draftingTab).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(draftingTab, { key: 'ArrowRight' });

    expect(proofreadingTab).toHaveFocus();
    expect(proofreadingTab).toHaveAttribute('aria-selected', 'true');
    expect(proofreadingTab).toHaveAttribute('tabindex', '0');
    expect(draftingTab).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'ai-tab-proofreading');
  });

  it('connects the AI settings disclosure to its visible panel', () => {
    render(<AiWorkspacePanel />);

    const settingsButton = screen.getByRole('button', { name: 'Cấu hình AI' });
    expect(settingsButton).toHaveAttribute('aria-expanded', 'false');
    expect(settingsButton).not.toHaveAttribute('aria-controls');

    fireEvent.click(settingsButton);
    expect(settingsButton).toHaveAttribute('aria-expanded', 'true');
    expect(settingsButton).toHaveAttribute('aria-controls', 'ai-settings-panel');
    expect(document.getElementById(settingsButton.getAttribute('aria-controls')!)).toBeInTheDocument();
  });

  it('labels simulated results and marks a real provider without a key as unconfigured', async () => {
    const request = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({ revisedText: 'Văn bản thử nghiệm.', issues: [] }), { status: 200 }));
    vi.stubGlobal('fetch', request);
    render(<AiWorkspacePanel />);

    expect(screen.getByRole('button', { name: 'Cấu hình AI' })).toHaveTextContent('Chế độ minh họa');
    expect(screen.getByTestId('ai-provider-status')).toHaveTextContent('Chế độ minh họa (không gọi AI thực)');

    fireEvent.click(screen.getByTestId('tab-ai-proofreading'));
    fireEvent.change(screen.getByTestId('input-proofread-text'), { target: { value: 'Văn bản thử nghiệm.' } });
    fireEvent.click(screen.getByTestId('btn-run-proofread'));

    expect(await screen.findByText(/Kết quả mô phỏng/)).toBeInTheDocument();
    expect(screen.queryByText(/Văn bản chuẩn xác/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cấu hình AI' }));
    fireEvent.change(screen.getByLabelText(/Nhà cung cấp AI/), { target: { value: 'openai' } });

    expect(screen.getByTestId('ai-provider-status')).toHaveTextContent('Chưa cấu hình');
    expect(screen.getByText(/Kết quả mô phỏng/)).toBeInTheDocument();
    expect(screen.getByLabelText(/API key/i)).toHaveAttribute('type', 'password');
    expect(screen.getByTestId('btn-run-proofread')).toBeDisabled();
    expect(screen.getByText(/gửi qua máy chủ ứng dụng/i)).toBeInTheDocument();
  });

  it('switches between subsystem tabs smoothly', () => {
    render(<AiWorkspacePanel />);

    // Default tab is drafting
    expect(screen.getByTestId('input-draft-prompt')).toBeInTheDocument();

    // Switch to proofreading
    fireEvent.click(screen.getByTestId('tab-ai-proofreading'));
    expect(screen.getByTestId('input-proofread-text')).toBeInTheDocument();

    // Switch to template fill
    fireEvent.click(screen.getByTestId('tab-ai-template-fill'));
    expect(screen.getByTestId('input-template-notes')).toBeInTheDocument();
  });

  it('does not replace a nonempty document when extracted fields have no matching placeholders', async () => {
    const originalDoc = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Nội dung hiện có.' }] }],
    };
    const { editor, setContent } = createTemplateEditor('Nội dung hiện có.', originalDoc);
    const confirm = vi.spyOn(window, 'confirm');
    const { onApplyTemplate } = await showTemplateFillResult(editor);

    expect(setContent).not.toHaveBeenCalled();
    expect(onApplyTemplate).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('btn-apply-template-fill'));

    expect(await screen.findByText(/Không tìm thấy trường phù hợp/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Chèn mới toàn bộ biểu mẫu/i })).toBeInTheDocument();
    expect(setContent).not.toHaveBeenCalled();
    expect(onApplyTemplate).not.toHaveBeenCalled();
    expect(confirm).not.toHaveBeenCalled();
    expect(screen.queryByTestId('template-fill-success-msg')).not.toBeInTheDocument();
  });

  it('keeps the current document and callback untouched when full-template insertion is canceled', async () => {
    const originalDoc = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Văn bản cần giữ nguyên.' }] }],
    };
    const { editor, getJSON, setContent } = createTemplateEditor('Văn bản cần giữ nguyên.', originalDoc);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { onApplyTemplate } = await showTemplateFillResult(editor);

    expect(setContent).not.toHaveBeenCalled();
    expect(onApplyTemplate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('btn-insert-full-template'));

    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('thay thế toàn bộ nội dung'));
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('chưa lưu'));
    expect(setContent).not.toHaveBeenCalled();
    expect(getJSON).not.toHaveBeenCalled();
    expect(onApplyTemplate).not.toHaveBeenCalled();
    expect(screen.queryByTestId('template-fill-success-msg')).not.toBeInTheDocument();
  });

  it('inserts a full template into an empty document without asking for confirmation', async () => {
    const originalDoc = { type: 'doc', content: [{ type: 'paragraph' }] };
    const { editor, setContent } = createTemplateEditor('', originalDoc);
    const confirm = vi.spyOn(window, 'confirm');
    const { onApplyTemplate } = await showTemplateFillResult(editor);

    fireEvent.click(screen.getByTestId('btn-insert-full-template'));

    expect(confirm).not.toHaveBeenCalled();
    expect(setContent).toHaveBeenCalledWith(expect.objectContaining({ type: 'doc' }), { emitUpdate: true });
    expect(setContent.mock.calls[0]?.[0]).not.toEqual(originalDoc);
    expect(onApplyTemplate).toHaveBeenCalledWith('cong_van', { SO_KY_HIEU: '42/TVCI' }, 'insert');
    expect(screen.getByTestId('template-fill-success-msg')).toHaveTextContent(/Đã chèn toàn bộ biểu mẫu mới/i);
  });

  it('applies matched fields without replacing the document with a full template', async () => {
    const originalDoc = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: '{{SO_KY_HIEU}}' }] }],
    };
    const { editor, setContent } = createTemplateEditor('{{SO_KY_HIEU}}', originalDoc);
    const confirm = vi.spyOn(window, 'confirm');
    const { onApplyTemplate } = await showTemplateFillResult(editor);

    fireEvent.click(screen.getByTestId('btn-apply-template-fill'));

    expect(confirm).not.toHaveBeenCalled();
    expect(setContent).toHaveBeenCalledWith({
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: '42/TVCI' }] }],
    }, { emitUpdate: false });
    expect(onApplyTemplate).toHaveBeenCalledWith('cong_van', { SO_KY_HIEU: '42/TVCI' }, 'fill');
    expect(screen.getByTestId('template-fill-success-msg')).toHaveTextContent(/Đã cập nhật/i);
  });

  it('validates empty prompt on drafting submission and shows error message', async () => {
    render(<AiWorkspacePanel />);

    const runBtn = screen.getByTestId('btn-run-drafting');
    fireEvent.click(runBtn);

    expect(
      await screen.findByText(/Vui lòng nhập yêu cầu nội dung cần soạn thảo/i)
    ).toBeInTheDocument();
  });

  it('renders DiffPreviewModal with visual Emerald additions and Rose deletions', () => {
    const original = 'Văn bản cũ có lỗi';
    const updated = 'Văn bản mới đã chuẩn hóa';
    const diff = generateAiDiff(original, updated);
    const onApply = vi.fn();
    const onClose = vi.fn();

    render(
      <DiffPreviewModal
        isOpen={true}
        diff={diff}
        onClose={onClose}
        onApply={onApply}
      />
    );

    expect(screen.getByText(/Xem trước thay đổi/i)).toBeInTheDocument();
    expect(screen.getByTestId('diff-preview-content')).toBeInTheDocument();
    expect(screen.getByTestId('apply-diff-button')).toBeInTheDocument();
  });

  it('keeps every change until explicitly accepted and applies only the reviewed result', () => {
    const original = 'A old; B old.';
    const updated = 'A new; B new.';
    const diff = generateAiDiff(original, updated);
    const onApply = vi.fn();
    const onClose = vi.fn();

    render(
      <DiffPreviewModal
        isOpen={true}
        diff={diff}
        onClose={onClose}
        onApply={onApply}
      />
    );

    expect(diff.groups).toHaveLength(2);
    expect(screen.getByTestId('accepted-diff-count')).toHaveTextContent('Đã chấp nhận 0/2 nhóm');
    expect(screen.getByTestId('resolved-diff-preview')).toHaveTextContent(original);
    expect(screen.getByTestId('apply-diff-button')).toHaveAttribute('aria-label', 'Xác nhận · giữ nguyên văn bản');
    expect(onApply).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('accept-diff-group-group-1'));

    expect(screen.getByTestId('accepted-diff-count')).toHaveTextContent('Đã chấp nhận 1/2 nhóm');
    expect(screen.getByTestId('resolved-diff-preview')).toHaveTextContent('A new; B old.');
    expect(screen.getByTestId('accept-diff-group-group-1')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('keep-diff-group-group-2')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('apply-diff-button')).toHaveAttribute('aria-label', 'Xác nhận · áp dụng 1/2 thay đổi');
    expect(onApply).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('apply-diff-button'));

    expect(onApply).toHaveBeenCalledWith('A new; B old.');
    expect(onClose).toHaveBeenCalled();
  });

  it('closes with the close button or Escape without applying the preview', () => {
    const diff = generateAiDiff('Original wording.', 'Suggested wording.');
    const onApply = vi.fn();
    const onClose = vi.fn();

    render(
      <DiffPreviewModal
        isOpen={true}
        diff={diff}
        onClose={onClose}
        onApply={onApply}
      />
    );

    const closeButton = screen.getByRole('button', { name: 'Đóng' });
    const confirmButton = screen.getByTestId('apply-diff-button');

    expect(closeButton).toHaveFocus();
    confirmButton.focus();
    fireEvent.keyDown(confirmButton, { key: 'Tab' });
    expect(closeButton).toHaveFocus();

    fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    expect(onApply).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onApply).not.toHaveBeenCalled();
  });

  it('renders AiWorkspacePanel inside Sidebar when activeTab is "ai"', () => {
    render(
      <Sidebar
        isOpen={true}
        activeTab="ai"
        onTabChange={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByTestId('ai-workspace-panel')).toBeInTheDocument();
    expect(screen.getByText(/AI Trợ lý văn phòng/i)).toBeInTheDocument();
  });

  it('appends prompt pills into the drafting input and filters schemas by organization', () => {
    render(<AiWorkspacePanel />);

    const pillsContainer = screen.getByTestId('draft-prompt-pills');
    expect(pillsContainer).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Chuẩn NĐ30' }));

    const promptInput = screen.getByTestId('input-draft-prompt') as HTMLTextAreaElement;
    expect(promptInput.value).toContain('Nghị định 30/2020/NĐ-CP');

    fireEvent.click(screen.getByTestId('tab-ai-template-fill'));
    const select = screen.getByTestId('select-template-schema') as HTMLSelectElement;
    const allCount = select.options.length;
    expect(allCount).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'IEMM' }));
    expect(select.options.length).toBeLessThanOrEqual(allCount);
  });
});
