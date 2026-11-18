'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Download,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Sparkles,
  Save,
  Settings,
  Upload,
  UserRound,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export interface HeaderProps {
  documentTitle: string;
  isSaved: boolean;
  sidebarOpen: boolean;
  username: string;
  role: 'user' | 'superadmin';
  driveConnected: boolean;
  onTitleChange: (newTitle: string) => void;
  onToggleSidebar: () => void;
  onNewDocument: () => void;
  onImportDocx: () => void;
  onExportDocx: () => void;
  onOpenSettings: () => void;
  onOpenAiDrafting?: () => void;
  onSaveToDrive: () => void;
  onSaveAsToDrive: () => void;
  onOpenDrive: () => void;
  onLogout: () => void;
  sidebarToggleRef?: React.Ref<HTMLButtonElement>;
  aiDraftingTriggerRef?: React.Ref<HTMLButtonElement>;
}

export function Header({
  documentTitle,
  isSaved,
  sidebarOpen,
  username,
  role,
  driveConnected,
  onTitleChange,
  onToggleSidebar,
  onNewDocument,
  onImportDocx,
  onExportDocx,
  onOpenSettings,
  onOpenAiDrafting,
  onSaveToDrive,
  onSaveAsToDrive,
  onOpenDrive,
  onLogout,
  sidebarToggleRef,
  aiDraftingTriggerRef,
}: HeaderProps) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState(documentTitle);
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const fileMenuRef = useRef<HTMLDivElement>(null);
  const fileMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const accountMenuTriggerRef = useRef<HTMLButtonElement>(null);

  const handleTitleSubmit = () => {
    setEditingTitle(false);
    if (tempTitle.trim()) onTitleChange(tempTitle.trim());
    else setTempTitle(documentTitle);
  };

  useEffect(() => {
    if (fileMenuOpen) {
      fileMenuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    }
  }, [fileMenuOpen]);

  useEffect(() => {
    if (!fileMenuOpen && !accountMenuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && !fileMenuRef.current?.contains(target)) setFileMenuOpen(false);
      if (target instanceof Node && !accountMenuRef.current?.contains(target)) setAccountMenuOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (fileMenuOpen) {
          event.stopPropagation();
          setFileMenuOpen(false);
          fileMenuTriggerRef.current?.focus();
        } else if (accountMenuOpen) {
          event.stopPropagation();
          setAccountMenuOpen(false);
          accountMenuTriggerRef.current?.focus();
        }
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [fileMenuOpen, accountMenuOpen]);

  const handleFileMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const items = Array.from(fileMenuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    if (!items.length) return;

    event.preventDefault();
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    const nextIndex = event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? items.length - 1
        : (currentIndex + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items[nextIndex]?.focus();
  };

  const runFileAction = (action: () => void) => {
    setFileMenuOpen(false);
    action();
  };

  const saveStatus = !driveConnected
    ? { label: 'Chỉ trong phiên', variant: 'warning' as const, Icon: AlertCircle }
    : isSaved
      ? { label: 'Đã lưu vào Drive', variant: 'success' as const, Icon: CheckCircle2 }
      : { label: 'Chưa lưu', variant: 'warning' as const, Icon: AlertCircle };

  return (
    <header className="relative z-20 flex min-h-[4rem] shrink-0 flex-col justify-center gap-1.5 overflow-visible border-b border-slate-200 bg-white px-2 py-1.5 shadow-2xs sm:px-3 lg:min-h-0 lg:h-11 lg:flex-row lg:items-center lg:justify-between lg:gap-2 lg:py-0">
      <div className="flex min-w-0 w-full items-center gap-1 sm:gap-3 lg:flex-1">
        <div className="hidden shrink-0 items-center gap-1 border-r-0 pr-0 sm:flex sm:gap-2 lg:border-r lg:border-slate-200 lg:pr-2.5">
          <img src="/brand/iemm.jpg" alt="Logo IEMM" width={399} height={392} className="h-6 w-6 shrink-0 object-contain sm:h-7 sm:w-7" />
          <img src="/brand/tvci.png" alt="Logo TVCI" width={250} height={147} className="h-4 w-7 shrink-0 object-contain sm:h-5 sm:w-8" />
          <div className="hidden min-w-0 flex-col md:flex">
            <span className="whitespace-nowrap text-xs font-semibold leading-none tracking-tight text-slate-800">Văn bản và thể chế</span>
            <span className="hidden text-[10px] font-medium text-slate-400 lg:block">Nghị định 30/2020</span>
          </div>
        </div>

        <div data-testid="header-title-container" className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden sm:gap-2">
          {editingTitle ? (
            <input
              type="text"
              value={tempTitle}
              autoFocus
              onChange={(event) => setTempTitle(event.target.value)}
              onBlur={handleTitleSubmit}
              onKeyDown={(event) => {
                if (event.key === 'Enter') handleTitleSubmit();
                if (event.key === 'Escape') {
                  setTempTitle(documentTitle);
                  setEditingTitle(false);
                }
              }}
              className="h-8 w-full min-w-0 rounded border border-primary-400 bg-white px-2 py-0.5 text-xs font-medium text-slate-900 outline-none ring-1 ring-primary-400"
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                setTempTitle(documentTitle);
                setEditingTitle(true);
              }}
              title="Nhấn để đổi tên tài liệu"
              className="block min-w-0 max-w-full truncate rounded px-2 py-1 text-left text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              {documentTitle}
            </button>
          )}
          <Badge data-testid="header-save-status" variant={saveStatus.variant} title={saveStatus.label} aria-label={saveStatus.label} className="shrink-0 px-1.5 py-0.5 text-[10px] sm:px-2">
            <saveStatus.Icon className="h-3 w-3" />
            <span className="hidden sm:inline">{saveStatus.label}</span>
          </Badge>
        </div>
      </div>

      <div data-testid="header-action-group" className="flex w-full min-w-0 items-center justify-between gap-1 lg:ml-auto lg:w-auto lg:shrink-0 lg:justify-end lg:gap-1">
        <div className="flex min-w-0 items-center gap-1">
          <Button
            ref={aiDraftingTriggerRef}
            type="button"
            variant="action"
            size="sm"
            onClick={() => onOpenAiDrafting?.()}
            aria-label="Soạn thảo AI"
            title="Soạn thảo AI"
            data-testid="header-ai-drafting"
            className="h-8 shrink-0 gap-1 px-1.5 text-[11px] font-semibold sm:gap-1.5 sm:px-2.5 sm:text-xs"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span className="sm:hidden">Soạn AI</span>
            <span className="hidden sm:inline">Soạn thảo AI</span>
          </Button>
          <div ref={fileMenuRef} className="relative shrink-0">
            <Button
              ref={fileMenuTriggerRef}
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setFileMenuOpen((open) => !open)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown' && !fileMenuOpen) {
                  event.preventDefault();
                  setFileMenuOpen(true);
                }
              }}
              aria-label="Tệp"
              aria-haspopup="menu"
              aria-expanded={fileMenuOpen}
              aria-controls={fileMenuOpen ? 'header-file-menu' : undefined}
              title="Tệp"
              data-testid="header-file-menu-trigger"
              className="h-8 min-w-8 gap-1 px-2 text-xs"
            >
              <MoreHorizontal className="h-4 w-4" />
              <span>Tệp</span>
              <ChevronDown className="h-3 w-3" />
            </Button>
            {fileMenuOpen && (
              <div
                id="header-file-menu"
                role="menu"
                aria-label="Tệp"
                onKeyDown={handleFileMenuKeyDown}
                className="absolute right-0 top-10 z-50 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl sm:w-56"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runFileAction(onNewDocument)}
                  aria-label="Văn bản mới"
                  title="Tạo văn bản mới"
                  data-testid="header-new-document"
                  className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  <span data-testid="header-new-label">Văn bản mới</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runFileAction(onImportDocx)}
                  aria-label="Nhập DOCX"
                  title="Tải lên tệp DOCX có sẵn"
                  data-testid="header-import-docx"
                  className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  <Upload className="h-4 w-4 shrink-0" />
                  <span data-testid="header-import-label">Nhập DOCX</span>
                </button>
                {driveConnected && (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => runFileAction(onOpenDrive)}
                      aria-label="Mở từ Drive"
                      title="Mở tài liệu từ kho lưu trữ"
                      data-testid="header-open-drive"
                      className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                      <span className="w-4 shrink-0 text-center text-base leading-none">↗</span>
                      Kho tài liệu
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => runFileAction(onSaveAsToDrive)}
                      aria-label="Lưu bản sao"
                      title="Lưu bản sao vào kho lưu trữ"
                      data-testid="header-save-as-drive"
                      className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                      <Save className="h-4 w-4 shrink-0" />
                      Lưu bản sao
                    </button>
                  </>
                )}
                <div role="separator" className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runFileAction(onOpenSettings)}
                  aria-label="Cài đặt"
                  title="Cài đặt"
                  data-testid="header-settings"
                  className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  <Settings className="h-4 w-4 shrink-0" />
                  Cài đặt
                </button>
              </div>
            )}
          </div>

          {driveConnected ? (
            <Button
              type="button"
              variant="secondary"
              size="icon"
              onClick={onSaveToDrive}
              title="Lưu tài liệu vào kho lưu trữ"
              aria-label="Lưu vào Drive"
              data-testid="header-save-to-drive"
              className="h-8 w-8 shrink-0 lg:h-8 lg:w-auto lg:px-2.5 text-xs shadow-2xs"
            >
              <Save className="h-3.5 w-3.5 text-indigo-500" />
              <span className="sr-only lg:not-sr-only lg:inline">Lưu tài liệu</span>
            </Button>
          ) : username === 'khach' ? (
            <button
              type="button"
              onClick={onSaveToDrive}
              aria-label="Lưu trên máy"
              title="Văn bản lưu tự động trên máy này"
              data-testid="header-connect-drive"
              className="inline-flex h-8 min-w-8 shrink-0 items-center justify-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:px-2.5 sm:text-xs shadow-2xs cursor-pointer"
            >
              <Save className="h-3.5 w-3.5 text-slate-500" />
              <span className="hidden lg:inline">Lưu trên máy</span>
            </button>
          ) : (
            /* Keep full-page navigation so the server's OAuth redirect is followed by the browser. */
            /* eslint-disable-next-line @next/next/no-html-link-for-pages */
            <a
              href="/api/drive/connect"
              aria-label="Kết nối Google Drive để lưu"
              title="Kết nối Google Drive để lưu"
              data-testid="header-connect-drive"
              className="inline-flex h-8 min-w-8 shrink-0 items-center justify-center gap-1 rounded-md bg-indigo-600 px-2 text-[11px] font-semibold text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:px-2.5 sm:text-xs shadow-2xs"
            >
              <Save className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Kết nối Google Drive để lưu</span>
            </a>
          )}

          <Button
            type="button"
            variant="action"
            size="md"
            onClick={onExportDocx}
            title="Xuất văn bản ra tệp DOCX"
            aria-label="Xuất DOCX"
            data-testid="header-export-docx"
            className="h-9 shrink-0 whitespace-nowrap px-2.5 text-xs font-semibold shadow-2xs sm:px-3"
          >
            <Download className="h-4 w-4" />
            <span data-testid="header-export-label">Xuất DOCX</span>
          </Button>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <div ref={accountMenuRef} className="relative shrink-0">
            <Button
              ref={accountMenuTriggerRef}
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setAccountMenuOpen((open) => !open)}
              aria-label={`Tài khoản ${username}`}
              aria-haspopup="menu"
              aria-expanded={accountMenuOpen}
              aria-controls={accountMenuOpen ? 'header-account-menu' : undefined}
              className="h-8 w-8 gap-1 lg:h-8 lg:w-auto lg:max-w-36 lg:px-2 text-xs"
            >
              <UserRound className="h-4 w-4 shrink-0" />
              <span className="hidden truncate lg:inline">{username}</span>
              <span className="sr-only">{driveConnected ? 'Kho lưu trữ đã kết nối' : 'Kho lưu trữ chưa kết nối'}</span>
            </Button>
            {accountMenuOpen && (
              <div id="header-account-menu" className="absolute right-0 top-10 z-50 w-52 rounded-xl border border-slate-200 bg-white p-2 shadow-xl" role="menu" aria-label="Menu tài khoản">
                <p className="truncate px-2 py-1 text-xs font-semibold text-slate-700">{username}</p>
                <p className="px-2 pb-2 text-[11px] text-slate-500">Kho lưu trữ: {driveConnected ? 'Đã kết nối (Máy chủ TVCI)' : 'Chưa kết nối'}</p>
                <a role="menuitem" href="/account" className="block rounded-lg px-2 py-2 text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">Tài khoản</a>
                {role === 'superadmin' && <a role="menuitem" href="/admin" className="block rounded-lg px-2 py-2 text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">Quản trị</a>}
                <button role="menuitem" type="button" onClick={onLogout} className="block min-h-9 w-full rounded-lg px-2 py-2 text-left text-sm text-rose-700 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">Đăng xuất</button>
              </div>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            ref={sidebarToggleRef}
            onClick={onToggleSidebar}
            aria-label={sidebarOpen ? 'Ẩn bảng công cụ' : 'Hiện bảng công cụ'}
            aria-expanded={sidebarOpen}
            aria-controls={sidebarOpen ? 'workspace-sidebar' : undefined}
            title={sidebarOpen ? 'Ẩn bảng công cụ' : 'Hiện bảng công cụ'}
            className="h-8 w-8 shrink-0 text-slate-700 hover:bg-slate-100"
          >
            {sidebarOpen ? <PanelLeftClose className="h-4 w-4 text-slate-700" /> : <PanelLeftOpen className="h-4 w-4 text-slate-700" />}
          </Button>
        </div>
      </div>
    </header>
  );
}
