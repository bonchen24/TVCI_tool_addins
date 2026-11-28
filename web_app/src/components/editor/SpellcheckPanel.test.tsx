import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SpellcheckPanel } from './SpellcheckPanel';
import type { SpellcheckIssue } from '@/spellcheck/types';

const issues: SpellcheckIssue[] = [
  {
    id: 'spelling:unknown-syllable:5:9:bảnn',
    category: 'spelling',
    ruleId: 'unknown-syllable',
    message: 'Nghi ngờ sai chính tả: “bảnn”.',
    text: 'bảnn',
    from: 5,
    to: 9,
    suggestions: ['bản'],
  },
  {
    id: 'presentation:double-space:10:12:  ',
    category: 'presentation',
    ruleId: 'double-space',
    message: 'Có khoảng trắng kép.',
    text: '  ',
    from: 10,
    to: 12,
    suggestions: [' '],
  },
  {
    id: 'presentation:missing-space-after-punctuation:13:15:,b',
    category: 'presentation',
    ruleId: 'missing-space-after-punctuation',
    message: 'Thiếu khoảng trắng sau dấu câu.',
    text: ',b',
    from: 13,
    to: 15,
    suggestions: [', b'],
  },
];

describe('spell-check findings panel', () => {
  it('shows scan, error, and completed states and disables finding actions while scanning', () => {
    const onSelect = vi.fn();
    const onApply = vi.fn();
    const onIgnore = vi.fn();
    const onAdd = vi.fn();
    const props = {
      issues: [],
      userWords: [],
      onSelectIssue: onSelect,
      onApplySuggestion: onApply,
      onIgnoreOnce: onIgnore,
      onAddToDictionary: onAdd,
      onRemoveFromDictionary: vi.fn(),
    };
    const { rerender } = render(<SpellcheckPanel {...props} isLoading />);

    expect(screen.getByRole('status')).toHaveTextContent('Đang quét chính tả');
    expect(screen.queryByText(/Không phát hiện lỗi/u)).not.toBeInTheDocument();
    expect(screen.queryByText('Đã kiểm tra xong.')).not.toBeInTheDocument();

    rerender(<SpellcheckPanel {...props} error="Không tải được từ điển của tài khoản." />);

    expect(screen.getByRole('alert')).toHaveTextContent('Không tải được từ điển của tài khoản.');
    expect(screen.queryByText(/Không phát hiện lỗi/u)).not.toBeInTheDocument();
    expect(screen.queryByText('Đã kiểm tra xong.')).not.toBeInTheDocument();

    rerender(<SpellcheckPanel {...props} />);

    expect(screen.getByRole('status')).toHaveTextContent('Đã kiểm tra xong.');
    expect(screen.getByRole('status')).toHaveTextContent('Không phát hiện lỗi chính tả');

    rerender(<SpellcheckPanel {...props} issues={issues} isLoading />);

    expect(screen.getByRole('button', { name: 'Đi tới lỗi “bảnn”' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Sửa thành “bản”' })).toBeDisabled();
    expect(screen.getAllByRole('button', { name: 'Bỏ qua' })[0]).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Thêm vào từ điển' })).toBeDisabled();
    expect(screen.getAllByRole('button', { name: 'Thêm vào từ điển' })).toHaveLength(1);
    expect(screen.getByText('Nghi ngờ sai chính tả: “bảnn”.')).toBeInTheDocument();
    expect(screen.getAllByText('Gợi ý thay thế')).toHaveLength(3);
    const guidance = screen.getByRole('complementary');
    expect(guidance).toHaveTextContent(/Gợi ý chỉ mang tính tham khảo/u);
    expect(guidance).toHaveTextContent(/tên riêng và thuật ngữ/iu);
  });

  it('separates spelling from presentation and exposes explicit suggestion actions', () => {
    const onApply = vi.fn();
    const onIgnore = vi.fn();
    const onAdd = vi.fn();
    render(<SpellcheckPanel
      issues={issues}
      userWords={[]}
      onSelectIssue={vi.fn()}
      onApplySuggestion={onApply}
      onIgnoreOnce={onIgnore}
      onAddToDictionary={onAdd}
      onRemoveFromDictionary={vi.fn()}
    />);

    fireEvent.click(screen.getByRole('button', { name: 'Sửa thành “bản”' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sửa thành “Gộp khoảng trắng”' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sửa thành “, b”' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Bỏ qua' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Thêm vào từ điển' }));

    expect(screen.getByText('Chính tả (1)')).toBeInTheDocument();
    expect(screen.getByText('Trình bày/ngữ pháp cơ bản (2)')).toBeInTheDocument();
    expect(onApply).toHaveBeenCalledWith(issues[0], 'bản');
    expect(onApply).toHaveBeenCalledWith(issues[1], ' ');
    expect(onApply).toHaveBeenCalledWith(issues[2], ', b');
    expect(onIgnore).toHaveBeenCalledWith(issues[0]);
    expect(onAdd).toHaveBeenCalledWith(issues[0]);
  });

  it('lets the user navigate to a finding and remove a saved dictionary term', () => {
    const onSelect = vi.fn();
    const onRemove = vi.fn();
    render(<SpellcheckPanel
      issues={issues.slice(0, 1)}
      userWords={['Vinacomin']}
      onSelectIssue={onSelect}
      onApplySuggestion={vi.fn()}
      onIgnoreOnce={vi.fn()}
      onAddToDictionary={vi.fn()}
      onRemoveFromDictionary={onRemove}
    />);

    fireEvent.click(screen.getByRole('button', { name: 'Đi tới lỗi “bảnn”' }));
    fireEvent.click(screen.getByRole('button', { name: 'Xóa Vinacomin khỏi từ điển' }));

    expect(onSelect).toHaveBeenCalledWith(issues[0]);
    expect(onRemove).toHaveBeenCalledWith('Vinacomin');
  });
});
