import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Sidebar } from './Sidebar';

function renderSidebar() {
  const onTabChange = vi.fn();
  render(
    <Sidebar
      isOpen
      activeTab="spellcheck"
      onTabChange={onTabChange}
      onClose={vi.fn()}
      issueCount={12}
    />,
  );
  return onTabChange;
}

describe('sidebar navigation tabs', () => {
  it('keeps all four primary tab labels on one line with the issue badge out of the label flow', () => {
    renderSidebar();

    const labels = ['Biểu mẫu', 'Rà soát', 'Thư viện', 'AI Trợ lý'];
    labels.forEach((label) => {
      expect(screen.getByText(label, { exact: true })).toHaveClass('whitespace-nowrap');
    });

    const tabBadges = screen.getAllByText('12');
    expect(tabBadges.some((el) => el.className.includes('absolute'))).toBe(true);
  });

  it('changes tabs on click and keeps Arrow, Home, and End navigation', () => {
    const onTabChange = renderSidebar();

    fireEvent.click(screen.getByRole('tab', { name: 'Biểu mẫu' }));
    expect(onTabChange).toHaveBeenLastCalledWith('templates');

    const templatesTab = screen.getByRole('tab', { name: 'Biểu mẫu' });
    fireEvent.keyDown(templatesTab, { key: 'ArrowRight' });
    expect(onTabChange).toHaveBeenLastCalledWith('audit');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Rà soát' }));

    fireEvent.keyDown(screen.getByRole('tab', { name: 'Rà soát' }), { key: 'ArrowLeft' });
    expect(onTabChange).toHaveBeenLastCalledWith('templates');

    fireEvent.keyDown(screen.getByRole('tab', { name: 'Thư viện' }), { key: 'Home' });
    expect(onTabChange).toHaveBeenLastCalledWith('templates');

    fireEvent.keyDown(templatesTab, { key: 'End' });
    expect(onTabChange).toHaveBeenLastCalledWith('ai');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'AI Trợ lý' }));
  });
});
