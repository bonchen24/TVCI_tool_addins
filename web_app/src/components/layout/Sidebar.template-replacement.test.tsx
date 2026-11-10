import React from 'react';
import type { Editor } from '@tiptap/core';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Sidebar } from './Sidebar';

afterEach(() => {
  vi.restoreAllMocks();
});

function renderTemplateSidebar(editor: Editor, onApplyTemplate = vi.fn()) {
  return {
    onApplyTemplate,
    ...render(
      <Sidebar
        isOpen
        activeTab="templates"
        onTabChange={vi.fn()}
        onClose={vi.fn()}
        editor={editor}
        onApplyTemplate={onApplyTemplate}
      />,
    ),
  };
}

function selectOfficialTemplate() {
  fireEvent.click(screen.getByTestId('template-card-tvci-cv'));
}

describe('Sidebar full-template replacement confirmation', () => {
  it('uses user-facing action names with a short explanation of each result', () => {
    const editor = { isEmpty: true, commands: { setContent: vi.fn() } } as unknown as Editor;
    renderTemplateSidebar(editor);
    selectOfficialTemplate();

    expect(screen.getByRole('button', { name: /Tạo văn bản theo mẫu/ })).toBeVisible();
    expect(screen.getByText('Tạo tài liệu mới theo mẫu đã xác minh.')).toBeVisible();
    expect(screen.getByRole('button', { name: /Điền vào văn bản hiện tại/ })).toBeVisible();
    expect(screen.getByText('Chỉ cập nhật các trường đã nhập, giữ nguyên bố cục hiện tại.')).toBeVisible();
  });

  it('uses the mobile viewport and a scrolling panel for the drawer', () => {
    const editor = { isEmpty: true, commands: { setContent: vi.fn() } } as unknown as Editor;
    const { container } = renderTemplateSidebar(editor);
    const sidebar = container.querySelector('#workspace-sidebar');
    const panel = container.querySelector('#workspace-panel');

    expect(sidebar).toHaveClass('top-[5.5rem]', 'bottom-0', 'h-[calc(100dvh-5.5rem)]', 'xl:static');
    expect(panel).toHaveClass('flex-1', 'overflow-y-auto');
    expect(container.innerHTML).not.toContain('max-h-[440px]');
  });

  it('selects verified templates with Tab and Enter or Space without inserting into the document', async () => {
    const setContent = vi.fn();
    const editor = { isEmpty: true, commands: { setContent } } as unknown as Editor;
    const onApplyTemplate = vi.fn();
    const user = userEvent.setup();
    renderTemplateSidebar(editor, onApplyTemplate);

    const firstTemplateCard = screen.getByTestId('template-card-tvci-cv');
    expect(firstTemplateCard.tagName).toBe('BUTTON');
    expect(firstTemplateCard).toHaveAttribute('type', 'button');
    expect(firstTemplateCard).toHaveAccessibleName();
    expect(firstTemplateCard).toHaveClass('focus-visible:ring-2');
    expect(firstTemplateCard.querySelector('div, p')).toBeNull();

    for (let i = 0; i < 30 && document.activeElement !== firstTemplateCard; i += 1) {
      await user.tab();
    }
    expect(firstTemplateCard).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('button', { name: /Tạo văn bản theo mẫu/ })).toBeVisible();
    expect(setContent).not.toHaveBeenCalled();
    expect(onApplyTemplate).not.toHaveBeenCalled();

    await user.click(screen.getByText('Danh sách mẫu'));
    const secondTemplateCard = screen.getByTestId('template-card-tvci-cv');
    for (let i = 0; i < 30 && document.activeElement !== secondTemplateCard; i += 1) {
      await user.tab();
    }
    expect(secondTemplateCard).toHaveFocus();
    await user.keyboard(' ');

    expect(screen.getByRole('button', { name: /Tạo văn bản theo mẫu/ })).toBeVisible();
    expect(setContent).not.toHaveBeenCalled();
    expect(onApplyTemplate).not.toHaveBeenCalled();
  });

  it('leaves the document and success feedback untouched when replacement is canceled', () => {
    const setContent = vi.fn();
    const editor = { isEmpty: false, commands: { setContent } } as unknown as Editor;
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { onApplyTemplate } = renderTemplateSidebar(editor);
    selectOfficialTemplate();

    fireEvent.click(screen.getByRole('button', { name: /Tạo văn bản theo mẫu/ }));

    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('Thay thế toàn bộ nội dung'));
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('chưa lưu'));
    expect(setContent).not.toHaveBeenCalled();
    expect(onApplyTemplate).not.toHaveBeenCalled();
    expect(screen.queryByText(/Đã chèn toàn bộ biểu mẫu/)).not.toBeInTheDocument();
  });

  it('replaces the document and reports success after replacement is confirmed', () => {
    const setContent = vi.fn();
    const editor = { isEmpty: false, commands: { setContent } } as unknown as Editor;
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { onApplyTemplate } = renderTemplateSidebar(editor);
    selectOfficialTemplate();

    fireEvent.click(screen.getByRole('button', { name: /Tạo văn bản theo mẫu/ }));

    expect(setContent).toHaveBeenCalledWith(expect.any(Object), { emitUpdate: true });
    expect(onApplyTemplate).toHaveBeenCalledWith('tvci-cv', expect.any(Object), 'insert');
    expect(screen.getByText(/Đã chèn toàn bộ biểu mẫu/)).toBeInTheDocument();
  });
});

describe('Sidebar template issue date', () => {
  it('keeps an untouched date empty and inserts the existing date placeholder', () => {
    const setContent = vi.fn();
    const editor = { isEmpty: true, commands: { setContent } } as unknown as Editor;
    const onApplyTemplate = vi.fn();
    const { container } = renderTemplateSidebar(editor, onApplyTemplate);

    selectOfficialTemplate();

    const dateInput = container.querySelector<HTMLInputElement>('input[type="date"]');
    expect(dateInput).not.toBeNull();
    expect(dateInput).toHaveValue('');
    expect(screen.getByText(/Xem trước:/).textContent).toContain('ngày ... tháng ... năm ...');

    fireEvent.click(screen.getByRole('button', { name: /Tạo văn bản theo mẫu/ }));

    expect(onApplyTemplate).toHaveBeenCalledWith(
      'tvci-cv',
      expect.objectContaining({ NGAY_BAN_HANH: '' }),
      'insert',
    );
    expect(JSON.stringify(setContent.mock.calls[0][0])).toContain('[Địa danh], ngày ... tháng ... năm ...');
    expect(JSON.stringify(setContent.mock.calls[0][0])).not.toContain('2026-09-29');
  });

  it('previews and inserts the exact date selected by the user', () => {
    const setContent = vi.fn();
    const editor = { isEmpty: true, commands: { setContent } } as unknown as Editor;
    const onApplyTemplate = vi.fn();
    const { container } = renderTemplateSidebar(editor, onApplyTemplate);

    selectOfficialTemplate();

    const dateInput = container.querySelector<HTMLInputElement>('input[type="date"]');
    expect(dateInput).not.toBeNull();
    fireEvent.change(dateInput!, { target: { value: '2025-04-09' } });

    expect(dateInput).toHaveValue('2025-04-09');
    expect(screen.getByText(/Xem trước:/).textContent).toContain('[Địa danh], ngày 09 tháng 4 năm 2025');

    fireEvent.click(screen.getByRole('button', { name: /Tạo văn bản theo mẫu/ }));

    expect(onApplyTemplate).toHaveBeenCalledWith(
      'tvci-cv',
      expect.objectContaining({ NGAY_BAN_HANH: '[Địa danh], ngày 09 tháng 4 năm 2025' }),
      'insert',
    );
    expect(JSON.stringify(setContent.mock.calls[0][0])).toContain('[Địa danh], ngày 09 tháng 4 năm 2025');
  });
});
