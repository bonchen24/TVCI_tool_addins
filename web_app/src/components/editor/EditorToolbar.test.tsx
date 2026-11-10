import React from 'react';
import { createEvent, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Editor } from '@tiptap/core';
import { describe, expect, it, vi } from 'vitest';
import { coreEditorExtensions } from '@/editor/extensions';
import { EditorToolbar } from './EditorToolbar';

function createEditor(content = '<p>Văn bản cần định dạng</p>') {
  return new Editor({ extensions: coreEditorExtensions, content });
}

function setToolbarMeasurements(toolbar: HTMLElement, clientWidth: number, scrollWidth: number) {
  Object.defineProperties(toolbar, {
    clientWidth: { configurable: true, value: clientWidth },
    scrollWidth: { configurable: true, value: scrollWidth },
  });
}

describe('EditorToolbar', () => {
  it('exposes labelled groups, keyboard-scroll support, tooltips, and clear defaults', () => {
    const editor = createEditor();
    const { unmount } = render(<EditorToolbar editor={editor} />);

    const toolbar = screen.getByRole('region', { name: 'Thanh công cụ soạn thảo' });
    expect(toolbar).toHaveAttribute('tabindex', '0');
    expect(toolbar.className).toContain('overflow-x-auto');
    expect(screen.getByTestId('editor-toolbar-content').className).toContain('flex-nowrap');
    expect(screen.getByRole('group', { name: 'Hoàn tác và làm lại' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Phông chữ và cỡ chữ' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Kiểu chữ' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Căn lề' })).toBeInTheDocument();

    const boldButton = screen.getByRole('button', { name: 'In đậm' });
    expect(boldButton).toHaveAttribute('aria-pressed', 'false');
    expect(boldButton).toHaveAttribute('title', 'In đậm (Ctrl+B)');
    expect(screen.getByRole('button', { name: 'Hoàn tác' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Làm lại' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Chuẩn Thân bài NĐ30' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Căn đều 2 bên' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Gạch ngang chữ' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Thêm' }));

    expect(screen.getByRole('group', { name: 'Lệnh khác' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Giãn dòng và thụt đầu dòng' })).toBeInTheDocument();
    expect(screen.getByLabelText('Phông chữ')).toHaveValue('Times New Roman');
    expect(screen.getByLabelText('Cỡ chữ')).toHaveValue('13');
    expect(screen.getByLabelText('Giãn dòng')).toHaveValue('1.2');
    expect(screen.getByLabelText('Thụt đầu dòng')).toHaveValue('10');

    unmount();
    editor.destroy();
  });

  it('keeps the editor selection while applying each font, text-style, alignment, and paragraph command', () => {
    const editor = createEditor();
    editor.commands.setTextSelection({ from: 1, to: 5 });
    editor.commands.focus();
    const { unmount } = render(<EditorToolbar editor={editor} />);

    fireEvent.change(screen.getByLabelText('Phông chữ'), { target: { value: 'Arial' } });
    expect(editor.getAttributes('paragraph').fontFamily).toBe('Arial');
    fireEvent.change(screen.getByLabelText('Cỡ chữ'), { target: { value: '14' } });
    expect(editor.getAttributes('paragraph').fontSize).toBe(14);
    for (const [name, mark] of [
      ['In đậm', 'bold'],
      ['In nghiêng', 'italic'],
      ['Gạch chân', 'underline'],
    ]) {
      const button = screen.getByRole('button', { name });
      const mouseDown = createEvent.mouseDown(button);
      fireEvent(button, mouseDown);
      expect(mouseDown.defaultPrevented).toBe(true);
      fireEvent.click(button);
      expect(editor.isActive(mark)).toBe(true);
      expect(button).toHaveAttribute('aria-pressed', 'true');
      expect(editor.state.selection.from).toBe(1);
      expect(editor.state.selection.to).toBe(5);
    }

    fireEvent.click(screen.getByRole('button', { name: 'Thêm' }));
    const strikeButton = screen.getByRole('button', { name: 'Gạch ngang chữ' });
    fireEvent.mouseDown(strikeButton);
    fireEvent.click(strikeButton);
    expect(editor.isActive('strike')).toBe(true);
    expect(strikeButton).toHaveAttribute('aria-pressed', 'true');
    expect(editor.state.selection.from).toBe(1);
    expect(editor.state.selection.to).toBe(5);

    for (const [name, alignment] of [
      ['Căn trái', 'left'],
      ['Căn đều 2 bên', 'justify'],
    ]) {
      const button = screen.getByRole('button', { name });
      fireEvent.mouseDown(button);
      fireEvent.click(button);
      expect(editor.getAttributes('paragraph').textAlign).toBe(alignment);
      expect(button).toHaveAttribute('aria-pressed', 'true');
      expect(editor.state.selection.from).toBe(1);
      expect(editor.state.selection.to).toBe(5);
    }

    fireEvent.click(screen.getByRole('button', { name: 'Thêm' }));
    for (const [name, alignment] of [
      ['Căn giữa', 'center'],
      ['Căn phải', 'right'],
    ]) {
      const button = screen.getByRole('button', { name });
      fireEvent.mouseDown(button);
      fireEvent.click(button);
      expect(editor.getAttributes('paragraph').textAlign).toBe(alignment);
      expect(button).toHaveAttribute('aria-pressed', 'true');
      expect(editor.state.selection.from).toBe(1);
      expect(editor.state.selection.to).toBe(5);
    }

    fireEvent.change(screen.getByLabelText('Giãn dòng'), { target: { value: '1.5' } });
    expect(editor.getAttributes('paragraph').lineSpacing).toBe(1.5);
    fireEvent.change(screen.getByLabelText('Thụt đầu dòng'), { target: { value: '12.7' } });
    expect(editor.getAttributes('paragraph').firstLineIndentMm).toBe(12.7);

    unmount();
    editor.destroy();
  });

  it('keeps undo, redo, and the administrative reset command available', () => {
    const editor = createEditor('<p>Văn bản</p>');
    editor.commands.setTextSelection({ from: 1, to: 8 });
    editor.commands.focus();
    const plainHtml = editor.getHTML();
    const { unmount } = render(<EditorToolbar editor={editor} />);

    const boldButton = screen.getByRole('button', { name: 'In đậm' });
    fireEvent.mouseDown(boldButton);
    fireEvent.click(boldButton);
    expect(editor.isActive('bold')).toBe(true);
    const boldHtml = editor.getHTML();
    const undoButton = screen.getByRole('button', { name: 'Hoàn tác' });
    fireEvent.mouseDown(undoButton);
    fireEvent.click(undoButton);
    expect(editor.getHTML()).toBe(plainHtml);
    const redoButton = screen.getByRole('button', { name: 'Làm lại' });
    fireEvent.mouseDown(redoButton);
    fireEvent.click(redoButton);
    expect(editor.getHTML()).toBe(boldHtml);

    const standardButton = screen.getByRole('button', { name: 'Chuẩn Thân bài NĐ30' });
    fireEvent.mouseDown(standardButton);
    fireEvent.click(standardButton);
    const attrs = editor.getAttributes('paragraph');
    expect(attrs.fontFamily).toBe('Times New Roman');
    expect(attrs.fontSize).toBe(13);
    expect(attrs.textAlign).toBe('justify');
    expect(attrs.lineSpacing).toBe(1.2);
    expect(attrs.firstLineIndentMm).toBe(10);
    expect(editor.isActive('bold')).toBe(false);

    unmount();
    editor.destroy();
  });

  it('retains the spell-check callback, issue count, and loading state', () => {
    const editor = createEditor();
    const onSpellcheck = vi.fn();
    const { unmount } = render(
      <EditorToolbar editor={editor} onSpellcheck={onSpellcheck} spellcheckIssueCount={2} spellcheckLoading />,
    );

    const spellcheck = screen.getByRole('button', { name: 'Kiểm tra chính tả' });
    expect(spellcheck).toHaveAttribute('aria-busy', 'true');
    expect(within(spellcheck).getByText('2')).toBeInTheDocument();
    fireEvent.click(spellcheck);
    expect(onSpellcheck).toHaveBeenCalledTimes(1);

    unmount();
    editor.destroy();
  });

  it('opens an unclipped additional-commands panel and restores focus after Escape', async () => {
    const user = userEvent.setup();
    const editor = createEditor();
    const { unmount } = render(<EditorToolbar editor={editor} />);
    const moreButton = screen.getByRole('button', { name: 'Thêm' });

    expect(moreButton).toHaveAttribute('aria-expanded', 'false');
    moreButton.focus();
    await user.keyboard('{Enter}');

    const menu = screen.getByRole('group', { name: 'Lệnh khác' });
    expect(moreButton).toHaveAttribute('aria-expanded', 'true');
    expect(menu.parentElement).toBe(document.body);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Gạch ngang chữ' }));

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('group', { name: 'Lệnh khác' })).not.toBeInTheDocument();
    expect(moreButton).toHaveAttribute('aria-expanded', 'false');
    expect(document.activeElement).toBe(moreButton);

    unmount();
    editor.destroy();
  });

  it('closes the additional-commands panel on an outside click', () => {
    const editor = createEditor();
    const { unmount } = render(<EditorToolbar editor={editor} />);
    const moreButton = screen.getByRole('button', { name: 'Thêm' });
    fireEvent.click(moreButton);

    expect(screen.getByRole('group', { name: 'Lệnh khác' })).toBeInTheDocument();
    fireEvent.mouseDown(document.body);

    expect(screen.queryByRole('group', { name: 'Lệnh khác' })).not.toBeInTheDocument();
    expect(moreButton).toHaveAttribute('aria-expanded', 'false');

    unmount();
    editor.destroy();
  });

  it('shows labelled scroll controls only while the toolbar content overflows', () => {
    const editor = createEditor();
    const { unmount } = render(<EditorToolbar editor={editor} onSpellcheck={vi.fn()} />);
    const toolbar = screen.getByRole('region', { name: 'Thanh công cụ soạn thảo' });

    expect(screen.queryByRole('button', { name: 'Cuộn thanh công cụ sang trái' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cuộn thanh công cụ sang phải' })).not.toBeInTheDocument();

    setToolbarMeasurements(toolbar, 320, 320);
    fireEvent(window, new Event('resize'));
    expect(screen.queryByRole('button', { name: 'Cuộn thanh công cụ sang trái' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cuộn thanh công cụ sang phải' })).not.toBeInTheDocument();

    setToolbarMeasurements(toolbar, 320, 720);
    fireEvent(window, new Event('resize'));

    const leftArrow = screen.getByRole('button', { name: 'Cuộn thanh công cụ sang trái' });
    const rightArrow = screen.getByRole('button', { name: 'Cuộn thanh công cụ sang phải' });
    expect(leftArrow).toBeDisabled();
    expect(rightArrow).toBeEnabled();
    expect(leftArrow).toHaveAttribute('aria-controls', 'editor-toolbar-content');
    expect(screen.getByRole('button', { name: 'Chuẩn Thân bài NĐ30' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Kiểm tra chính tả' })).toBeInTheDocument();

    setToolbarMeasurements(toolbar, 720, 720);
    fireEvent(window, new Event('resize'));
    expect(screen.queryByRole('button', { name: 'Cuộn thanh công cụ sang trái' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cuộn thanh công cụ sang phải' })).not.toBeInTheDocument();

    unmount();
    editor.destroy();
  });

  it('supports keyboard activation of the visible scroll controls', async () => {
    const user = userEvent.setup();
    const editor = createEditor();
    const { unmount } = render(<EditorToolbar editor={editor} />);
    const toolbar = screen.getByRole('region', { name: 'Thanh công cụ soạn thảo' });
    setToolbarMeasurements(toolbar, 320, 720);
    fireEvent(window, new Event('resize'));

    const rightArrow = screen.getByRole('button', { name: 'Cuộn thanh công cụ sang phải' });
    rightArrow.focus();
    expect(document.activeElement).toBe(rightArrow);
    await user.keyboard('{Enter}');

    expect(toolbar.scrollLeft).toBeGreaterThan(0);

    unmount();
    editor.destroy();
  });

  it('scrolls by arrow click, updates endpoint disabled states, and preserves editor selection', () => {
    const editor = createEditor();
    editor.commands.setTextSelection({ from: 1, to: 5 });
    editor.commands.focus();
    const { unmount } = render(<EditorToolbar editor={editor} />);
    const toolbar = screen.getByRole('region', { name: 'Thanh công cụ soạn thảo' });
    setToolbarMeasurements(toolbar, 320, 720);
    fireEvent(window, new Event('resize'));

    const leftArrow = screen.getByRole('button', { name: 'Cuộn thanh công cụ sang trái' });
    const rightArrow = screen.getByRole('button', { name: 'Cuộn thanh công cụ sang phải' });
    expect(leftArrow).toBeDisabled();
    expect(rightArrow).toBeEnabled();
    expect(rightArrow.tabIndex).toBe(0);
    expect(rightArrow.className).toContain('focus-visible:ring-2');

    const mouseDown = createEvent.mouseDown(rightArrow);
    fireEvent(rightArrow, mouseDown);
    expect(mouseDown.defaultPrevented).toBe(true);
    fireEvent.click(rightArrow);
    expect(toolbar.scrollLeft).toBeGreaterThan(0);
    expect(editor.state.selection.from).toBe(1);
    expect(editor.state.selection.to).toBe(5);
    expect(leftArrow).toBeEnabled();

    toolbar.scrollLeft = 400;
    fireEvent.scroll(toolbar);
    expect(leftArrow).toBeEnabled();
    expect(rightArrow).toBeDisabled();

    fireEvent.click(leftArrow);
    expect(toolbar.scrollLeft).toBeLessThan(400);
    expect(rightArrow).toBeEnabled();

    unmount();
    editor.destroy();
  });
});
