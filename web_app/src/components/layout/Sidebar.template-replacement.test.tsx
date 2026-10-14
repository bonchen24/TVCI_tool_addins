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

    expect(screen.getByRole('button', { name: /Tier 1/ })).toBeVisible();
    expect(setContent).not.toHaveBeenCalled();
    expect(onApplyTemplate).not.toHaveBeenCalled();

    await user.click(screen.getByText('Danh sách mẫu'));
    const secondTemplateCard = screen.getByTestId('template-card-tvci-cv');
    for (let i = 0; i < 30 && document.activeElement !== secondTemplateCard; i += 1) {
      await user.tab();
    }
    expect(secondTemplateCard).toHaveFocus();
    await user.keyboard(' ');

    expect(screen.getByRole('button', { name: /Tier 1/ })).toBeVisible();
    expect(setContent).not.toHaveBeenCalled();
    expect(onApplyTemplate).not.toHaveBeenCalled();
  });

  it('leaves the document and success feedback untouched when replacement is canceled', () => {
    const setContent = vi.fn();
    const editor = { isEmpty: false, commands: { setContent } } as unknown as Editor;
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { onApplyTemplate } = renderTemplateSidebar(editor);
    selectOfficialTemplate();

    fireEvent.click(screen.getByRole('button', { name: /Tier 1/ }));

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

    fireEvent.click(screen.getByRole('button', { name: /Tier 1/ }));

    expect(setContent).toHaveBeenCalledWith(expect.any(Object), { emitUpdate: true });
    expect(onApplyTemplate).toHaveBeenCalledWith('tvci-cv', expect.any(Object), 'insert');
    expect(screen.getByText(/Đã chèn toàn bộ biểu mẫu/)).toBeInTheDocument();
  });
});
