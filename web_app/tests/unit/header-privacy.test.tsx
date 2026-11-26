import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Header } from '@/components/layout/Header';

function renderHeader(overrides: Partial<React.ComponentProps<typeof Header>> = {}) {
  return render(<Header
    documentTitle="Current document"
    isSaved={false}
    sidebarOpen
    username="private_user"
    role="user"
    isGuest={false}
    onTitleChange={vi.fn()}
    onToggleSidebar={vi.fn()}
    onNewDocument={vi.fn()}
    onImportDocx={vi.fn()}
    onExportDocx={vi.fn()}
    onOpenSettings={vi.fn()}
    onSaveDocument={vi.fn()}
    onSaveAsDocument={vi.fn()}
    onOpenLibrary={vi.fn()}
    onLogout={vi.fn()}
    {...overrides}
  />);
}

describe('privacy-correct header storage actions', () => {
  it('shows Vietnamese branding logos without losing the export action', () => {
    const onExportDocx = vi.fn();
    renderHeader({ onExportDocx });

    expect(screen.getByText('Văn bản và thể chế')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Logo IEMM' })).toHaveAttribute('src', '/brand/iemm.jpg');
    expect(screen.getByRole('img', { name: 'Logo TVCI' })).toHaveAttribute('src', '/brand/tvci.png');
    expect(screen.getByRole('button', { name: 'Xuất DOCX' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Xuất DOCX' }));
    expect(onExportDocx).toHaveBeenCalledOnce();
  });

  it('offers local save and DOCX export in Guest mode without Google Drive', () => {
    const onExportDocx = vi.fn();
    const onSaveDocument = vi.fn();
    renderHeader({ isGuest: true, username: 'khach', onExportDocx, onSaveDocument });

    expect(screen.queryByRole('link', { name: /Google Drive/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('header-save-local'));
    expect(onSaveDocument).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Xuất DOCX' }));
    expect(onExportDocx).toHaveBeenCalledOnce();
    expect(screen.queryByText(/Kết nối Google Drive/i)).not.toBeInTheDocument();
  });

  it('keeps save visible and offers open and copy actions in the Tệp menu', () => {
    const onSaveDocument = vi.fn();
    const onSaveAsDocument = vi.fn();
    const onOpenLibrary = vi.fn();
    renderHeader({ onSaveDocument, onSaveAsDocument, onOpenLibrary });

    fireEvent.click(screen.getByTestId('header-save-document'));
    fireEvent.click(screen.getByTestId('header-file-menu-trigger'));
    fireEvent.click(screen.getByTestId('header-open-library'));
    fireEvent.click(screen.getByTestId('header-file-menu-trigger'));
    fireEvent.click(screen.getByTestId('header-save-as'));
    expect(onSaveDocument).toHaveBeenCalledOnce();
    expect(onOpenLibrary).toHaveBeenCalledOnce();
    expect(onSaveAsDocument).toHaveBeenCalledOnce();
  });

  it('shows the account identity and provides account and role-appropriate admin links', () => {
    renderHeader({ role: 'superadmin' });
    fireEvent.click(screen.getByRole('button', { name: /private_user/i }));

    expect(screen.getByRole('menuitem', { name: 'Quản lý tài khoản' })).toHaveAttribute('href', '/account');
    expect(screen.getByRole('menuitem', { name: 'Quản trị' })).toHaveAttribute('href', '/admin');
    expect(screen.getByRole('menuitem', { name: 'Đăng xuất' })).toBeInTheDocument();
  });
});
