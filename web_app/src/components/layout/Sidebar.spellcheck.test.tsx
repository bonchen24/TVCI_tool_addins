import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Sidebar } from './Sidebar';
import type { SpellcheckIssue } from '@/spellcheck/types';

const issue: SpellcheckIssue = {
  id: 'spelling:unknown-syllable:1:5:bảnn',
  category: 'spelling',
  ruleId: 'unknown-syllable',
  message: 'Nghi ngờ sai chính tả: “bảnn”.',
  text: 'bảnn',
  from: 1,
  to: 5,
  suggestions: ['bản'],
};

describe('spell-check sidebar navigation', () => {
  it('opens the spelling panel from its tab and keeps suggestion actions connected', () => {
    const onTabChange = vi.fn();
    const onApply = vi.fn();
    const onIgnore = vi.fn();
    const onAddToDictionary = vi.fn();
    render(<Sidebar
      isOpen
      activeTab="spellcheck"
      onTabChange={onTabChange}
      onClose={vi.fn()}
      spellcheckIssues={[issue]}
      userDictionaryWords={[]}
      onSelectSpellcheckIssue={vi.fn()}
      onApplySpellcheckSuggestion={onApply}
      onIgnoreSpellcheckIssue={onIgnore}
      onAddSpellcheckTerm={onAddToDictionary}
      onRemoveSpellcheckTerm={vi.fn()}
    />);

    expect(screen.getByRole('tab', { name: 'Rà soát' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('button', { name: /Chính tả/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Chính tả (1)')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sửa thành “bản”' }));
    const ignoreButton = screen.getByRole('button', { name: 'Bỏ qua' });
    expect(ignoreButton).toHaveTextContent('Bỏ qua');
    expect(screen.getByRole('button', { name: 'Thêm vào từ điển' })).toBeInTheDocument();
    fireEvent.click(ignoreButton);
    expect(onApply).toHaveBeenCalledWith(issue, 'bản');
    expect(onIgnore).toHaveBeenCalledWith(issue);
    expect(onAddToDictionary).not.toHaveBeenCalled();
  });
});
