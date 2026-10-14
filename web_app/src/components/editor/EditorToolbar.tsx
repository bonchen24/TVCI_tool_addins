'use client';

import React from 'react';
import { Editor } from '@tiptap/react';
import {
  Undo2,
  Redo2,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Indent,
  FoldVertical,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import styles from './EditorToolbar.module.css';

export interface EditorToolbarProps {
  editor: Editor | null;
  onSpellcheck?: () => void;
  spellcheckIssueCount?: number;
  spellcheckLoading?: boolean;
}

const buttonBaseClass =
  'inline-flex min-h-9 min-w-9 items-center justify-center rounded-md text-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600';
const buttonIdleClass = 'hover:bg-slate-100';
const buttonActiveClass = 'border border-indigo-300 bg-indigo-100 text-indigo-800';

function toggleButtonClass(isActive: boolean) {
  return `${buttonBaseClass} ${isActive ? buttonActiveClass : buttonIdleClass}`;
}

export const EditorToolbar: React.FC<EditorToolbarProps> = ({
  editor,
  onSpellcheck,
  spellcheckIssueCount = 0,
  spellcheckLoading = false,
}) => {
  const [, setEditorRevision] = React.useState(0);
  const scrollViewportRef = React.useRef<HTMLDivElement>(null);
  const [scrollState, setScrollState] = React.useState({
    hasOverflow: false,
    isAtStart: true,
    isAtEnd: true,
  });

  const updateScrollState = React.useCallback(() => {
    const viewport = scrollViewportRef.current;
    if (!viewport) return;

    const maxScrollLeft = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    const nextState = {
      hasOverflow: maxScrollLeft > 1,
      isAtStart: viewport.scrollLeft <= 1,
      isAtEnd: maxScrollLeft <= 1 || viewport.scrollLeft >= maxScrollLeft - 1,
    };

    setScrollState((currentState) =>
      currentState.hasOverflow === nextState.hasOverflow &&
      currentState.isAtStart === nextState.isAtStart &&
      currentState.isAtEnd === nextState.isAtEnd
        ? currentState
        : nextState,
    );
  }, []);

  React.useEffect(() => {
    const viewport = scrollViewportRef.current;
    if (!viewport) return;

    const content = viewport.querySelector<HTMLElement>('[data-testid="editor-toolbar-content"]');
    const resizeObserver =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updateScrollState);
    const mutationObserver =
      !resizeObserver && typeof MutationObserver !== 'undefined'
        ? new MutationObserver(updateScrollState)
        : null;

    updateScrollState();
    viewport.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState);

    if (resizeObserver) {
      resizeObserver.observe(viewport);
      if (content) resizeObserver.observe(content);
    } else if (mutationObserver) {
      mutationObserver.observe(content ?? viewport, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }

    return () => {
      viewport.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
    };
  }, [updateScrollState]);

  React.useEffect(() => {
    if (!editor) return;

    const refreshToolbar = () => setEditorRevision((revision) => revision + 1);
    editor.on('transaction', refreshToolbar);
    editor.on('selectionUpdate', refreshToolbar);

    return () => {
      editor.off('transaction', refreshToolbar);
      editor.off('selectionUpdate', refreshToolbar);
    };
  }, [editor]);

  if (!editor) return null;

  const currentAttrs = editor.getAttributes('paragraph') || {};
  const currentFontSize = currentAttrs.fontSize || 13;
  const currentLineSpacing = currentAttrs.lineSpacing || 1.2;
  const currentIndent = currentAttrs.firstLineIndentMm ?? 10;
  const currentFontFamily = currentAttrs.fontFamily || 'Times New Roman';
  const preventBlur = (event: React.MouseEvent<HTMLButtonElement>) => event.preventDefault();
  const scrollToolbar = (direction: -1 | 1) => {
    const viewport = scrollViewportRef.current;
    if (!viewport) return;

    const distance = Math.max(120, Math.round(viewport.clientWidth * 0.8));
    const left = direction * distance;

    if (typeof viewport.scrollBy === 'function') {
      viewport.scrollBy({ left, behavior: 'smooth' });
      return;
    }

    const maxScrollLeft = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    viewport.scrollLeft = Math.min(maxScrollLeft, Math.max(0, viewport.scrollLeft + left));
    updateScrollState();
  };

  return (
    <div
      data-testid="editor-toolbar-frame"
      className={`editor-toolbar ${styles.toolbarFrame} border-b border-slate-200 bg-slate-50/90 shadow-sm sticky top-0 z-30`}
    >
      {scrollState.hasOverflow && (
        <button
          type="button"
          onMouseDown={preventBlur}
          onClick={() => scrollToolbar(-1)}
          aria-label="Cuộn thanh công cụ sang trái"
          aria-controls="editor-toolbar-content"
          disabled={scrollState.isAtStart}
          className={`${buttonBaseClass} min-w-9 ${styles.scrollButton}`}
        >
          <ChevronLeft aria-hidden="true" className="h-5 w-5" />
        </button>
      )}

      <div
        ref={scrollViewportRef}
        data-testid="editor-toolbar"
        role="region"
        aria-label="Thanh công cụ soạn thảo"
        tabIndex={0}
        className={`min-w-0 flex-1 overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 select-none ${styles.scrollViewport}`}
      >
        <div
          id="editor-toolbar-content"
          data-testid="editor-toolbar-content"
          className="flex w-max min-w-full flex-nowrap items-center gap-1.5 px-3 py-1.5"
        >
          <div role="group" aria-label="Hoàn tác và làm lại" className="flex shrink-0 items-center gap-0.5 border-r border-slate-300 pr-1.5">
            <button
              type="button"
              onMouseDown={preventBlur}
              onClick={() => editor.chain().focus().undo().run()}
              disabled={!editor.can().undo()}
              title="Hoàn tác (Ctrl+Z)"
              aria-label="Hoàn tác"
              className={`${buttonBaseClass} ${buttonIdleClass} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent`}
            >
              <Undo2 aria-hidden="true" className="h-4 w-4" />
            </button>
            <button
              type="button"
              onMouseDown={preventBlur}
              onClick={() => editor.chain().focus().redo().run()}
              disabled={!editor.can().redo()}
              title="Làm lại (Ctrl+Y)"
              aria-label="Làm lại"
              className={`${buttonBaseClass} ${buttonIdleClass} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent`}
            >
              <Redo2 aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>

          <div role="group" aria-label="Phông chữ và cỡ chữ" className="flex shrink-0 items-center gap-1.5 border-r border-slate-300 px-1.5 pr-3">
            <select
              value={currentFontFamily}
              onChange={(event) => {
                editor.chain().focus().setParagraphFormatting({ fontFamily: event.target.value }).run();
              }}
              aria-label="Phông chữ"
              title="Phông chữ"
              className="min-h-9 cursor-pointer rounded-md border border-slate-300 bg-white px-2 text-xs font-medium text-slate-800 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              <option value="Times New Roman">Times New Roman</option>
              <option value="Arial">Arial</option>
            </select>

            <select
              value={currentFontSize}
              onChange={(event) => {
                const size = parseInt(event.target.value, 10);
                editor.chain().focus().setFontSize(size).run();
              }}
              aria-label="Cỡ chữ"
              title="Cỡ chữ"
              className="min-h-9 cursor-pointer rounded-md border border-slate-300 bg-white px-2 text-xs font-medium text-slate-800 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              <option value="11">11 pt</option>
              <option value="12">12 pt</option>
              <option value="13">13 pt (Chuẩn)</option>
              <option value="14">14 pt</option>
              <option value="16">16 pt</option>
              <option value="18">18 pt</option>
            </select>
          </div>

          <div role="group" aria-label="Kiểu chữ" className="flex shrink-0 items-center gap-0.5 border-r border-slate-300 px-1 pr-2">
            <button
              type="button"
              onMouseDown={preventBlur}
              onClick={() => editor.chain().focus().toggleBold().run()}
              title="In đậm (Ctrl+B)"
              aria-label="In đậm"
              aria-pressed={editor.isActive('bold')}
              className={toggleButtonClass(editor.isActive('bold'))}
            >
              <Bold aria-hidden="true" className="h-4 w-4" />
            </button>
            <button
              type="button"
              onMouseDown={preventBlur}
              onClick={() => editor.chain().focus().toggleItalic().run()}
              title="In nghiêng (Ctrl+I)"
              aria-label="In nghiêng"
              aria-pressed={editor.isActive('italic')}
              className={toggleButtonClass(editor.isActive('italic'))}
            >
              <Italic aria-hidden="true" className="h-4 w-4" />
            </button>
            <button
              type="button"
              onMouseDown={preventBlur}
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              title="Gạch chân (Ctrl+U)"
              aria-label="Gạch chân"
              aria-pressed={editor.isActive('underline')}
              className={toggleButtonClass(editor.isActive('underline'))}
            >
              <Underline aria-hidden="true" className="h-4 w-4" />
            </button>
            <button
              type="button"
              onMouseDown={preventBlur}
              onClick={() => editor.chain().focus().toggleStrike().run()}
              title="Gạch ngang chữ"
              aria-label="Gạch ngang chữ"
              aria-pressed={editor.isActive('strike')}
              className={toggleButtonClass(editor.isActive('strike'))}
            >
              <Strikethrough aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>

          <div role="group" aria-label="Căn lề" className="flex shrink-0 items-center gap-0.5 border-r border-slate-300 px-1 pr-2">
            <button
              type="button"
              onMouseDown={preventBlur}
              onClick={() => editor.chain().focus().setTextAlign('left').run()}
              title="Căn trái"
              aria-label="Căn trái"
              aria-pressed={editor.isActive({ textAlign: 'left' })}
              className={toggleButtonClass(editor.isActive({ textAlign: 'left' }))}
            >
              <AlignLeft aria-hidden="true" className="h-4 w-4" />
            </button>
            <button
              type="button"
              onMouseDown={preventBlur}
              onClick={() => editor.chain().focus().setTextAlign('center').run()}
              title="Căn giữa"
              aria-label="Căn giữa"
              aria-pressed={editor.isActive({ textAlign: 'center' })}
              className={toggleButtonClass(editor.isActive({ textAlign: 'center' }))}
            >
              <AlignCenter aria-hidden="true" className="h-4 w-4" />
            </button>
            <button
              type="button"
              onMouseDown={preventBlur}
              onClick={() => editor.chain().focus().setTextAlign('right').run()}
              title="Căn phải"
              aria-label="Căn phải"
              aria-pressed={editor.isActive({ textAlign: 'right' })}
              className={toggleButtonClass(editor.isActive({ textAlign: 'right' }))}
            >
              <AlignRight aria-hidden="true" className="h-4 w-4" />
            </button>
            <button
              type="button"
              onMouseDown={preventBlur}
              onClick={() => editor.chain().focus().setTextAlign('justify').run()}
              title="Căn đều 2 bên (Chuẩn NĐ 30)"
              aria-label="Căn đều 2 bên"
              aria-pressed={editor.isActive({ textAlign: 'justify' })}
              className={toggleButtonClass(editor.isActive({ textAlign: 'justify' }))}
            >
              <AlignJustify aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>

          <div role="group" aria-label="Giãn dòng và thụt đầu dòng" className="flex shrink-0 items-center gap-1.5 border-r border-slate-300 px-1 pr-3">
            <label className="flex items-center gap-1 text-slate-600" title="Giãn dòng">
              <FoldVertical aria-hidden="true" className="h-4 w-4" />
              <select
                value={currentLineSpacing}
                onChange={(event) => {
                  const spacing = parseFloat(event.target.value);
                  editor.chain().focus().setLineSpacing(spacing).run();
                }}
                aria-label="Giãn dòng"
                className="min-h-9 cursor-pointer rounded-md border border-slate-300 bg-white px-1.5 text-xs text-slate-800 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              >
                <option value="1.0">1.0</option>
                <option value="1.15">1.15</option>
                <option value="1.2">1.2 (Chuẩn)</option>
                <option value="1.25">1.25</option>
                <option value="1.3">1.3</option>
                <option value="1.5">1.5</option>
              </select>
            </label>

            <label className="flex items-center gap-1 text-slate-600" title="Thụt đầu dòng">
              <Indent aria-hidden="true" className="h-4 w-4" />
              <select
                value={currentIndent}
                onChange={(event) => {
                  const indent = parseFloat(event.target.value);
                  editor.chain().focus().setFirstLineIndent(indent).run();
                }}
                aria-label="Thụt đầu dòng"
                className="min-h-9 cursor-pointer rounded-md border border-slate-300 bg-white px-1.5 text-xs text-slate-800 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              >
                <option value="0">0 mm</option>
                <option value="10">10 mm (NĐ30)</option>
                <option value="12.7">12.7 mm (1/2&quot;)</option>
              </select>
            </label>
          </div>

          <div role="group" aria-label="Chuẩn văn bản" className="flex shrink-0 items-center pl-0.5">
            <button
              type="button"
              onMouseDown={preventBlur}
              onClick={() => {
                editor
                  .chain()
                  .focus()
                  .setParagraph()
                  .unsetBold()
                  .unsetItalic()
                  .unsetUnderline()
                  .unsetStrike()
                  .setTextAlign('justify')
                  .resetToAdministrativeStandard()
                  .run();
              }}
              title="Áp dụng chuẩn thân bài NĐ 30: Times New Roman 13pt, căn đều, thụt dòng 10mm, giãn dòng 1.2"
              aria-label="Chuẩn Thân bài NĐ30"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-indigo-300 bg-indigo-50 px-2.5 text-xs font-semibold text-indigo-800 transition-colors hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-indigo-700" />
              <span>Chuẩn Thân bài NĐ30</span>
            </button>
          </div>

          {onSpellcheck && (
            <div role="group" aria-label="Kiểm tra chính tả" className="flex shrink-0 items-center pl-0.5">
              <button
                type="button"
                onMouseDown={preventBlur}
                onClick={onSpellcheck}
                aria-label="Kiểm tra chính tả"
                title="Quét toàn bộ văn bản và xem các gợi ý chính tả"
                aria-busy={spellcheckLoading}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-indigo-300 bg-indigo-600 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
              >
                <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                <span>Kiểm tra chính tả</span>
                {spellcheckIssueCount > 0 && (
                  <span aria-label={`${spellcheckIssueCount} lỗi chính tả`} className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold text-indigo-800">
                    {spellcheckIssueCount}
                  </span>
                )}
              </button>
            </div>
          )}
          </div>
      </div>

      {scrollState.hasOverflow && (
        <button
          type="button"
          onMouseDown={preventBlur}
          onClick={() => scrollToolbar(1)}
          aria-label="Cuộn thanh công cụ sang phải"
          aria-controls="editor-toolbar-content"
          disabled={scrollState.isAtEnd}
          className={`${buttonBaseClass} min-w-9 ${styles.scrollButton}`}
        >
          <ChevronRight aria-hidden="true" className="h-5 w-5" />
        </button>
      )}
    </div>
  );
};
