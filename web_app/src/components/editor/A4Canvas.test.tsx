import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Editor } from '@tiptap/core';
import { afterEach, describe, expect, it } from 'vitest';
import { coreEditorExtensions } from '@/editor/extensions';
import { A4Canvas } from './A4Canvas';

describe('A4Canvas zoom controls', () => {
  afterEach(cleanup);

  it('exposes the A4 pagination disclaimer as an accessible note outside the sheet', () => {
    const editor = new Editor({
      extensions: coreEditorExtensions,
      content: '<p>Văn bản giữ nguyên</p>',
    });
    const originalDocument = editor.getJSON();

    render(<A4Canvas editor={editor} />);

    const note = screen.getByRole('note');

    expect(note).toHaveTextContent(
      'Chế độ soạn thảo A4; vị trí ngắt trang có thể khác khi xuất DOCX',
    );
    expect(screen.getByTestId('a4-sheet')).not.toContainElement(note);
    expect(editor.getJSON()).toEqual(originalDocument);

    editor.destroy();
  });

  it('changes only the displayed zoom between 75%, 100%, and 125%', () => {
    const editor = new Editor({
      extensions: coreEditorExtensions,
      content: '<p>Văn bản giữ nguyên</p>',
    });
    const originalDocument = editor.getJSON();

    render(<A4Canvas editor={editor} />);

    const sheet = screen.getByTestId('a4-sheet');
    const zoomStatus = screen.getByRole('status');

    expect(zoomStatus).toHaveTextContent('100%');
    expect(sheet).toHaveStyle({ width: '210mm', minHeight: '297mm', paddingLeft: '30mm', paddingRight: '15mm' });

    fireEvent.click(screen.getByRole('button', { name: 'Phóng to' }));
    expect(zoomStatus).toHaveTextContent('125%');
    expect(sheet.style.getPropertyValue('--a4-zoom')).toBe('1.25');
    expect(screen.getByRole('button', { name: 'Phóng to' })).toBeDisabled();
    expect(editor.getJSON()).toEqual(originalDocument);

    fireEvent.click(screen.getByRole('button', { name: 'Thu nhỏ' }));
    expect(zoomStatus).toHaveTextContent('100%');
    expect(sheet.style.getPropertyValue('--a4-zoom')).toBe('1');
    fireEvent.click(screen.getByRole('button', { name: 'Thu nhỏ' }));
    expect(zoomStatus).toHaveTextContent('75%');
    expect(sheet.style.getPropertyValue('--a4-zoom')).toBe('0.75');
    expect(editor.getJSON()).toEqual(originalDocument);
    expect(screen.getByRole('button', { name: 'Thu nhỏ' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Đặt lại mức thu phóng' }));
    expect(zoomStatus).toHaveTextContent('100%');
    expect(sheet.style.getPropertyValue('--a4-zoom')).toBe('1');
    expect(editor.getJSON()).toEqual(originalDocument);

    expect(screen.getByRole('group', { name: 'Điều khiển mức thu phóng' })).toHaveClass('no-print');
    editor.destroy();
  });
});
