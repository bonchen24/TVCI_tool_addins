'use client';

import React from 'react';
import { EditorContent, Editor } from '@tiptap/react';

const MIN_ZOOM = 75;
const MAX_ZOOM = 125;
const ZOOM_STEP = 25;

export interface A4CanvasProps {
  editor: Editor | null;
  className?: string;
  showMarginGuides?: boolean;
}

export const A4Canvas: React.FC<A4CanvasProps> = ({
  editor,
  className = '',
  showMarginGuides = false,
}) => {
  const [zoomLevel, setZoomLevel] = React.useState(100);

  if (!editor) {
    return (
      <div className="flex items-center justify-center h-full text-slate-400 text-sm">
        Đang khởi tạo trình soạn thảo...
      </div>
    );
  }

  return (
    <div className="a4-canvas-layout flex min-h-0 flex-1 flex-col">
      <div className="a4-zoom-area no-print w-full min-w-0 bg-slate-50">
        <div className="a4-zoom-controls no-print" role="group" aria-label="Điều khiển mức thu phóng">
          <button
            type="button"
            className="a4-zoom-button"
            aria-label="Thu nhỏ"
            onClick={() => setZoomLevel((current) => Math.max(MIN_ZOOM, current - ZOOM_STEP))}
            disabled={zoomLevel === MIN_ZOOM}
          >
            −
          </button>
          <button
            type="button"
            className="a4-zoom-button a4-zoom-reset"
            aria-label="Đặt lại mức thu phóng"
            onClick={() => setZoomLevel(100)}
            disabled={zoomLevel === 100}
          >
            Đặt lại
          </button>
          <output
            className="a4-zoom-status"
            role="status"
            aria-label={`Mức thu phóng ${zoomLevel}%`}
            aria-live="polite"
            aria-atomic="true"
          >
            {zoomLevel}%
          </output>
          <button
            type="button"
            className="a4-zoom-button"
            aria-label="Phóng to"
            onClick={() => setZoomLevel((current) => Math.min(MAX_ZOOM, current + ZOOM_STEP))}
            disabled={zoomLevel === MAX_ZOOM}
          >
            +
          </button>
        </div>
        <p
          className="max-w-full whitespace-normal break-words px-4 pb-2 text-right text-xs leading-snug text-slate-600"
          role="note"
        >
          Chế độ soạn thảo A4; vị trí ngắt trang có thể khác khi xuất DOCX
        </p>
      </div>

      <div
        className={`a4-canvas-scroll-container bg-slate-200/70 overflow-auto py-8 px-4 flex-1 min-h-0 ${className}`}
        data-testid="a4-canvas-container"
      >
        <div className="a4-canvas-stage">
          {/* A4 Paper Sheet */}
          <div
            data-testid="a4-sheet"
            className={`a4-sheet bg-white text-slate-900 shadow-xl transition-shadow relative box-border ${
              showMarginGuides ? 'margin-guides-active' : ''
            }`}
            style={{
              '--a4-zoom': zoomLevel / 100,
              width: '210mm',
              minHeight: '297mm',
              paddingTop: '20mm',
              paddingBottom: '20mm',
              paddingLeft: '30mm',
              paddingRight: '15mm',
              fontFamily: '"Times New Roman", Times, serif',
            } as React.CSSProperties}
          >
            {/* Visual Margin Guides (optional) */}
            {showMarginGuides && (
              <div
                className="absolute pointer-events-none border border-dashed border-indigo-300/60"
                style={{
                  top: '20mm',
                  bottom: '20mm',
                  left: '30mm',
                  right: '15mm',
                }}
              />
            )}

            {/* Tiptap Editor Content */}
            <EditorContent
              editor={editor}
              className="tiptap-a4-editor-content focus:outline-none min-h-[257mm]"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
