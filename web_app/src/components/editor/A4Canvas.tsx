'use client';

import React from 'react';
import { EditorContent, Editor } from '@tiptap/react';

const MIN_ZOOM = 75;
const MAX_ZOOM = 125;
const ZOOM_STEP = 25;
const A4_WIDTH_PX = (210 * 96) / 25.4;
const A4_HEIGHT_PX = (297 * 96) / 25.4;
const FIT_EDGE_GUARD_PX = 1;
const MOBILE_CANVAS_WIDTH_PX = 640;

type ZoomMode = 'preset' | 'fit-width' | 'fit-page';

interface CanvasSize {
  width: number;
  height: number;
}

const getDisplayedZoom = (mode: ZoomMode, presetZoom: number, canvasSize: CanvasSize) => {
  if (mode === 'preset') return presetZoom / 100;

  const fitWidth = canvasSize.width > 0
    ? Math.max(0.01, (canvasSize.width - FIT_EDGE_GUARD_PX) / A4_WIDTH_PX)
    : 1;

  if (mode === 'fit-width' || canvasSize.height <= 0) return fitWidth;

  const fitHeight = Math.max(0.01, (canvasSize.height - FIT_EDGE_GUARD_PX) / A4_HEIGHT_PX);
  return Math.min(fitWidth, fitHeight);
};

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
  const [zoomMode, setZoomMode] = React.useState<ZoomMode>('preset');
  const [canvasSize, setCanvasSize] = React.useState<CanvasSize>({ width: 0, height: 0 });
  const canvasContainerRef = React.useRef<HTMLDivElement>(null);
  const hasInitializedCanvasSize = React.useRef(false);
  const hasManuallySelectedZoom = React.useRef(false);

  React.useEffect(() => {
    const container = canvasContainerRef.current;
    if (!editor || !container || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries.find(({ target }) => target === container);
      if (!entry) return;

      const nextSize = {
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      };
      setCanvasSize(nextSize);

      if (!hasInitializedCanvasSize.current) {
        hasInitializedCanvasSize.current = true;
        if (!hasManuallySelectedZoom.current && nextSize.width > 0 && nextSize.width <= MOBILE_CANVAS_WIDTH_PX) {
          setZoomMode('fit-width');
        }
      }
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, [editor]);

  const displayedZoom = getDisplayedZoom(zoomMode, zoomLevel, canvasSize);
  const displayedZoomPercent = Math.round(displayedZoom * 100);

  const selectZoomMode = (mode: ZoomMode) => {
    hasManuallySelectedZoom.current = true;
    setZoomMode(mode);
  };

  const selectPresetZoom = (updateZoom: (current: number) => number) => {
    hasManuallySelectedZoom.current = true;
    setZoomMode('preset');
    setZoomLevel(updateZoom);
  };

  const resetZoom = () => {
    hasManuallySelectedZoom.current = true;
    setZoomMode('preset');
    setZoomLevel(100);
  };

  if (!editor) {
    return (
      <div className="flex items-center justify-center h-full text-slate-400 text-sm">
        Đang khởi tạo trình soạn thảo...
      </div>
    );
  }

  return (
    <div className="a4-canvas-layout flex min-h-0 flex-1 flex-col">
      <div
        className={`a4-canvas-scroll-container bg-slate-200/60 overflow-auto py-4 px-3 sm:px-4 flex-1 min-h-0 ${className}`}
        ref={canvasContainerRef}
        data-testid="a4-canvas-container"
      >
        <div className="a4-canvas-stage">
          {/* A4 Paper Sheet */}
          <div
            data-testid="a4-sheet"
            className={`a4-sheet bg-white text-slate-900 shadow-a4 transition-shadow relative box-border ${
              showMarginGuides ? 'margin-guides-active' : ''
            }`}
            style={{
              '--a4-zoom': displayedZoom,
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
                className="absolute pointer-events-none border border-dashed border-primary-300/60"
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

      <div className="a4-zoom-area no-print w-full min-w-0">
        <p
          className="hidden min-w-0 truncate text-xs text-slate-500 md:block"
          role="note"
        >
          Chế độ soạn thảo A4; vị trí ngắt trang có thể khác khi xuất DOCX
        </p>
        <div className="a4-zoom-controls no-print flex-wrap" role="group" aria-label="Điều khiển mức thu phóng">
          <button
            type="button"
            className="a4-zoom-button"
            aria-label="Thu nhỏ"
            onClick={() => selectPresetZoom((current) => Math.max(MIN_ZOOM, current - ZOOM_STEP))}
            disabled={zoomLevel === MIN_ZOOM}
          >
            −
          </button>
          <output
            className="a4-zoom-status"
            role="status"
            aria-label={`Mức thu phóng ${displayedZoomPercent}%`}
            aria-live="polite"
            aria-atomic="true"
          >
            {displayedZoomPercent}%
          </output>
          <button
            type="button"
            className="a4-zoom-button"
            aria-label="Phóng to"
            onClick={() => selectPresetZoom((current) => Math.min(MAX_ZOOM, current + ZOOM_STEP))}
            disabled={zoomLevel === MAX_ZOOM}
          >
            +
          </button>
          <button
            type="button"
            className="a4-zoom-button a4-zoom-reset whitespace-nowrap aria-pressed:bg-primary-50 aria-pressed:border-primary-500 aria-pressed:text-primary-700"
            aria-pressed={zoomMode === 'fit-width'}
            onClick={() => selectZoomMode('fit-width')}
          >
            Vừa chiều rộng
          </button>
          <button
            type="button"
            className="a4-zoom-button a4-zoom-reset whitespace-nowrap aria-pressed:bg-primary-50 aria-pressed:border-primary-500 aria-pressed:text-primary-700"
            aria-pressed={zoomMode === 'fit-page'}
            onClick={() => selectZoomMode('fit-page')}
          >
            Vừa trang
          </button>
          <button
            type="button"
            className="a4-zoom-button a4-zoom-reset whitespace-nowrap"
            aria-label="Đặt lại mức thu phóng"
            onClick={resetZoom}
            disabled={zoomMode === 'preset' && zoomLevel === 100}
          >
            Đặt lại
          </button>
        </div>
      </div>
    </div>
  );
};
