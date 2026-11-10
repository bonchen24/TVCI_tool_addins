import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Sidebar } from '@/components/layout/Sidebar';

function renderTemplateSidebar(onApplyTemplate = vi.fn()) {
  return render(
    <Sidebar
      isOpen={true}
      activeTab="templates"
      onTabChange={vi.fn()}
      onClose={vi.fn()}
      onApplyTemplate={onApplyTemplate}
    />
  );
}

describe('Unit: generated verified template Sidebar', () => {
  it('shows the count of generated verified production templates', () => {
    renderTemplateSidebar();

    expect(screen.getByText(/\(20 [^)]*\)/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Tìm kiếm mẫu biểu/i)).toBeInTheDocument();
    expect(screen.queryByTestId('official-template-empty')).not.toBeInTheDocument();
  });

  it('reveals a verified generated record through catalog search', () => {
    renderTemplateSidebar();
    fireEvent.change(screen.getByPlaceholderText(/Tìm kiếm mẫu biểu/i), { target: { value: 'công văn' } });

    expect(screen.getByTestId('template-card-tvci-cv')).toBeInTheDocument();
    expect(screen.queryByTestId('official-template-empty')).not.toBeInTheDocument();
  });

  it('reveals a verified generated record through category filters', () => {
    renderTemplateSidebar();
    fireEvent.click(screen.getByRole('button', { name: 'Quyết định' }));

    expect(screen.getByTestId('template-card-tkv-qd')).toBeInTheDocument();
    expect(screen.queryByTestId('official-template-empty')).not.toBeInTheDocument();
  });

  it('selects and applies a verified generated production template', () => {
    const onApplyTemplate = vi.fn();
    renderTemplateSidebar(onApplyTemplate);

    fireEvent.click(screen.getByTestId('template-card-tvci-cv'));

    fireEvent.click(screen.getByRole('button', { name: /Tạo văn bản theo mẫu/ }));
    expect(screen.getByRole('button', { name: /Điền vào văn bản hiện tại/ })).toBeInTheDocument();
    expect(onApplyTemplate).toHaveBeenCalledWith('tvci-cv', expect.any(Object), 'insert');
  });
});
