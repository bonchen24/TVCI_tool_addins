import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Header, type HeaderProps } from './Header';

function renderHeader(overrides: Partial<HeaderProps> = {}) {
  const props: HeaderProps = {
    documentTitle: 'Dự thảo văn bản quan trọng',
    isSaved: true,
    sidebarOpen: true,
    username: 'nguyen.van.a',
    role: 'user',
    driveConnected: true,
    onTitleChange: vi.fn(),
    onToggleSidebar: vi.fn(),
    onNewDocument: vi.fn(),
    onImportDocx: vi.fn(),
    onExportDocx: vi.fn(),
    onOpenSettings: vi.fn(),
    onOpenAiDrafting: vi.fn(),
    onSaveToDrive: vi.fn(),
    onSaveAsToDrive: vi.fn(),
    onOpenDrive: vi.fn(),
    onLogout: vi.fn(),
    ...overrides,
  };

  return { ...render(<Header {...props} />), props };
}

describe('Header responsive actions', () => {
  it('keeps the document title flexible and export prominent at narrow widths', () => {
    renderHeader();

    const header = document.querySelector('header')!;
    const title = screen.getByTestId('header-title-container');
    const exportButton = screen.getByRole('button', { name: 'Xuất DOCX' });

    expect(header.className).toContain('flex-col');
    expect(header.className).toContain('lg:flex-row');
    expect(title.className).toContain('min-w-0');
    expect(title.querySelector('button')!.className).toContain('truncate');
    expect(screen.getByTestId('header-action-group').className).toContain('w-full');
    expect(screen.getByTestId('header-export-label')).toBeVisible();
    expect(exportButton.className).toContain('h-9');
    expect(screen.getByTestId('header-save-status').getAttribute('aria-label')).toBe('Đã lưu vào Drive');
  });

  it('opens the Tệp menu and runs the selected action', () => {
    const { props } = renderHeader();

    fireEvent.click(screen.getByRole('button', { name: 'Tệp' }));

    const menu = screen.getByRole('menu', { name: 'Tệp' });
    expect(menu).toBeVisible();
    expect(screen.getByTestId('header-new-document')).toBeVisible();
    expect(screen.getByTestId('header-import-docx')).toBeVisible();
    expect(screen.getByTestId('header-open-drive')).toBeVisible();
    expect(screen.getByTestId('header-save-as-drive')).toBeVisible();
    expect(screen.getByTestId('header-settings')).toBeVisible();

    fireEvent.click(screen.getByTestId('header-new-document'));

    expect(props.onNewDocument).toHaveBeenCalledOnce();
    expect(screen.queryByRole('menu', { name: 'Tệp' })).not.toBeInTheDocument();
  });

  it.each([
    ['header-import-docx', 'onImportDocx'],
    ['header-open-drive', 'onOpenDrive'],
    ['header-save-as-drive', 'onSaveAsToDrive'],
    ['header-settings', 'onOpenSettings'],
  ] as const)('runs the %s menu action', (testId, callbackName) => {
    const { props } = renderHeader();
    fireEvent.click(screen.getByRole('button', { name: 'Tệp' }));

    fireEvent.click(screen.getByTestId(testId));

    expect(props[callbackName]).toHaveBeenCalledOnce();
  });

  it('closes the Tệp menu on Escape and returns focus to its trigger', () => {
    renderHeader();
    const trigger = screen.getByRole('button', { name: 'Tệp' });
    fireEvent.click(trigger);

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('menu', { name: 'Tệp' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('closes the Tệp menu when clicking outside it', () => {
    renderHeader();
    fireEvent.click(screen.getByRole('button', { name: 'Tệp' }));

    fireEvent.pointerDown(document.body);

    expect(screen.queryByRole('menu', { name: 'Tệp' })).not.toBeInTheDocument();
  });

  it('keeps Drive save and export actions available in the header', () => {
    const { props } = renderHeader();

    fireEvent.click(screen.getByRole('button', { name: 'Lưu vào Drive' }));
    fireEvent.click(screen.getByRole('button', { name: 'Xuất DOCX' }));

    expect(props.onSaveToDrive).toHaveBeenCalledOnce();
    expect(props.onExportDocx).toHaveBeenCalledOnce();
  });

  it('opens AI drafting from a prominent workspace action', () => {
    const onOpenAiDrafting = vi.fn();
    renderHeader({ onOpenAiDrafting });

    expect(screen.getByTestId('header-ai-drafting')).toHaveTextContent('Soạn AI');
    fireEvent.click(screen.getByRole('button', { name: 'Soạn thảo AI' }));

    expect(onOpenAiDrafting).toHaveBeenCalledOnce();
  });

  it('keeps the OAuth connection link available when Drive is disconnected', () => {
    renderHeader({ driveConnected: false });

    expect(screen.getByRole('link', { name: 'Kết nối Google Drive để lưu' })).toHaveAttribute('href', '/api/drive/connect');
    expect(screen.queryByRole('button', { name: 'Lưu vào Drive' })).not.toBeInTheDocument();
  });

  it('keeps account, sidebar, rename, and export callbacks wired', () => {
    const { props } = renderHeader();

    fireEvent.click(screen.getByRole('button', { name: 'Xuất DOCX' }));
    fireEvent.click(screen.getByRole('button', { name: /Tài khoản nguyen\.van\.a/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Đăng xuất/ }));
    fireEvent.click(screen.getByRole('button', { name: /bảng công cụ/i }));
    fireEvent.click(screen.getByTestId('header-title-container').querySelector('button')!);
    const titleInput = screen.getByDisplayValue('Dự thảo văn bản quan trọng');
    fireEvent.change(titleInput, { target: { value: 'Văn bản đã đổi tên' } });
    fireEvent.keyDown(titleInput, { key: 'Enter' });

    expect(props.onExportDocx).toHaveBeenCalledOnce();
    expect(props.onLogout).toHaveBeenCalledOnce();
    expect(props.onToggleSidebar).toHaveBeenCalledOnce();
    expect(props.onTitleChange).toHaveBeenCalledWith('Văn bản đã đổi tên');
  });
});
