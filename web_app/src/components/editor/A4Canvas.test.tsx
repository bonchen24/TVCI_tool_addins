import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Editor } from '@tiptap/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { coreEditorExtensions } from '@/editor/extensions';
import { A4Canvas } from './A4Canvas';

class MockResizeObserver {
  static instances: MockResizeObserver[] = [];
  private target: Element | null = null;

  constructor(private readonly callback: ResizeObserverCallback) {
    MockResizeObserver.instances.push(this);
  }

  observe = vi.fn((target: Element) => {
    this.target = target;
  });
  unobserve = vi.fn();
  disconnect = vi.fn();

  resize(width: number, height: number) {
    if (!this.target) throw new Error('ResizeObserver must observe an element before resizing');

    this.callback(
      [{ target: this.target, contentRect: { width, height } } as ResizeObserverEntry],
      this as unknown as ResizeObserver,
    );
  }
}

describe('A4Canvas zoom controls', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    MockResizeObserver.instances = [];
  });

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

  it('fits the sheet to the observed width or full page and marks the active mode', async () => {
    vi.stubGlobal('ResizeObserver', MockResizeObserver);
    const editor = new Editor({
      extensions: coreEditorExtensions,
      content: '<p>Văn bản giữ nguyên</p>',
    });
    const originalDocument = editor.getJSON();

    render(<A4Canvas editor={editor} />);

    const observer = MockResizeObserver.instances[0];
    await act(async () => observer.resize(900, 700));

    const sheet = screen.getByTestId('a4-sheet');
    const fitWidthButton = screen.getByRole('button', { name: 'Vừa chiều rộng' });
    const fitPageButton = screen.getByRole('button', { name: 'Vừa trang' });

    fireEvent.click(fitWidthButton);
    expect(fitWidthButton).toHaveAttribute('aria-pressed', 'true');
    expect(fitPageButton).toHaveAttribute('aria-pressed', 'false');
    expect(Number(sheet.style.getPropertyValue('--a4-zoom'))).toBeCloseTo(
      899 / ((210 * 96) / 25.4),
      3,
    );

    fireEvent.click(fitPageButton);
    expect(fitPageButton).toHaveAttribute('aria-pressed', 'true');
    expect(Number(sheet.style.getPropertyValue('--a4-zoom'))).toBeCloseTo(
      Math.min(899 / ((210 * 96) / 25.4), 699 / ((297 * 96) / 25.4)),
      3,
    );

    await act(async () => observer.resize(700, 500));
    expect(Number(sheet.style.getPropertyValue('--a4-zoom'))).toBeCloseTo(
      Math.min(699 / ((210 * 96) / 25.4), 499 / ((297 * 96) / 25.4)),
      3,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Đặt lại mức thu phóng' }));
    expect(screen.getByRole('status')).toHaveTextContent('100%');
    expect(fitPageButton).toHaveAttribute('aria-pressed', 'false');
    expect(Number(sheet.style.getPropertyValue('--a4-zoom'))).toBe(1);
    expect(sheet).toHaveStyle({ width: '210mm', minHeight: '297mm', paddingLeft: '30mm', paddingRight: '15mm' });
    expect(editor.getJSON()).toEqual(originalDocument);

    editor.destroy();
  });

  it('starts in fit-width mode for a mobile-sized canvas', async () => {
    vi.stubGlobal('ResizeObserver', MockResizeObserver);
    const editor = new Editor({ extensions: coreEditorExtensions });

    render(<A4Canvas editor={editor} />);

    await act(async () => MockResizeObserver.instances[0].resize(400, 800));

    expect(screen.getByRole('button', { name: 'Vừa chiều rộng' })).toHaveAttribute('aria-pressed', 'true');
    expect(Number(screen.getByTestId('a4-sheet').style.getPropertyValue('--a4-zoom'))).toBeCloseTo(
      399 / ((210 * 96) / 25.4),
      3,
    );

    editor.destroy();
  });

  it('disconnects the resize observer when the canvas unmounts', () => {
    vi.stubGlobal('ResizeObserver', MockResizeObserver);
    const editor = new Editor({ extensions: coreEditorExtensions });
    const { unmount } = render(<A4Canvas editor={editor} />);
    const observer = MockResizeObserver.instances[0];

    unmount();

    expect(observer.disconnect).toHaveBeenCalledOnce();
    editor.destroy();
  });
});
