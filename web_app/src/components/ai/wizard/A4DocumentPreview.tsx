'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { JSONContent } from '@tiptap/core';
import { EditorContent, useEditor } from '@tiptap/react';
import { baseEditorExtensions } from '@/editor/extensions';
import { renderDraftingWizardTemplate } from '@/ai/drafting-wizard';
import type { TemplateFormValues } from '@/templates/types';

const A4_WIDTH_PX = (210 * 96) / 25.4;

function extractPlainPreviewLines(node: JSONContent): string[] {
  if (!node) return [];
  if (node.type === 'text' && node.text) return [node.text];
  if (!Array.isArray(node.content)) return [];
  if (node.type === 'paragraph') {
    const line = node.content.map((c) => extractPlainPreviewLines(c).join('')).join('');
    return line ? [line] : [];
  }
  return node.content.flatMap(extractPlainPreviewLines);
}

export interface A4DocumentPreviewProps {
  templateId: string;
  fields: TemplateFormValues;
  body: string;
}

export function A4DocumentPreview({
  templateId,
  fields,
  body,
}: A4DocumentPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  const previewDoc = useMemo(() => {
    try {
      return renderDraftingWizardTemplate(templateId, fields, body);
    } catch {
      return { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: body }] }] } as JSONContent;
    }
  }, [templateId, fields, body]);

  const previewEditor = useEditor({
    extensions: baseEditorExtensions,
    content: previewDoc,
    editable: false,
    immediatelyRender: false,
  });

  useEffect(() => {
    if (!previewEditor) return;
    previewEditor.commands.setContent(previewDoc, { emitUpdate: false });
  }, [previewEditor, previewDoc]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setContainerWidth(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const zoom = containerWidth > 40
    ? Math.min(1, Math.max(0.32, (containerWidth - 28) / A4_WIDTH_PX))
    : 0.65;

  const fallbackLines = useMemo(() => extractPlainPreviewLines(previewDoc), [previewDoc]);

  return (
    <div
      ref={containerRef}
      data-testid="wizard-a4-preview-container"
      className="min-h-0 flex-1 overflow-auto rounded-lg border border-slate-200 bg-slate-200/70 p-3"
    >
      <div className="flex justify-center">
        <div
          data-testid="wizard-a4-preview-sheet"
          className="a4-sheet bg-white text-slate-900 shadow-lg box-border"
          style={{
            '--a4-zoom': zoom,
            width: '210mm',
            minHeight: '297mm',
            paddingTop: '20mm',
            paddingBottom: '20mm',
            paddingLeft: '30mm',
            paddingRight: '15mm',
            fontFamily: '"Times New Roman", Times, serif',
          } as React.CSSProperties}
        >
          {previewEditor ? (
            <EditorContent editor={previewEditor} className="tiptap-a4-editor-content pointer-events-none select-none" />
          ) : (
            <div className="space-y-1.5 font-serif text-[13pt] leading-[1.2] text-slate-900">
              {fallbackLines.map((line, idx) => (
                <p key={idx} className="whitespace-pre-wrap">{line}</p>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
