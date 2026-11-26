import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DraftRefinementStep } from './DraftRefinementStep';
import { DraftVersionHistory } from './DraftVersionHistory';
import { resolveCandidateFullText } from '@/ai/drafting-wizard';

describe('Task 05: DraftRefinementStep and DraftVersionHistory', () => {
  it('renders 65-70% editor layout, collapsed history by default, and full AI toolkit', () => {
    const onRunAction = vi.fn();
    render(
      <DraftRefinementStep
        body={'Đoạn 1 giữ nguyên.\nĐoạn 2 cần sửa.\nĐoạn 3 giữ nguyên.'}
        style="formal"
        customStyle=""
        instruction=""
        candidate={null}
        history={[
          { id: 'v1', content: 'Phiên bản cũ 1', label: 'Trước lần AI viết lại', createdAt: 1700000000000 },
        ]}
        selectedRange={{ start: 18, end: 33 }}
        hasRealKey
        loading={false}
        pendingStepTarget={null}
        onChangeBody={vi.fn()}
        onChangeStyle={vi.fn()}
        onChangeCustomStyle={vi.fn()}
        onChangeInstruction={vi.fn()}
        onSelectRange={vi.fn()}
        onRunAction={onRunAction}
        onRunProofread={vi.fn()}
        onAcceptCandidate={vi.fn()}
        onRejectCandidate={vi.fn()}
        onUndo={vi.fn()}
        onRestoreVersion={vi.fn()}
        onResolvePendingNavigation={vi.fn()}
        onError={vi.fn()}
      />
    );

    const grid = screen.getByTestId('step4-refinement-grid');
    expect(grid.className).toContain('lg:grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)]');

    // History details collapsed by default
    const historyDetails = screen.getByTestId('draft-version-history');
    expect(historyDetails).not.toHaveAttribute('open');

    // AI action buttons
    fireEvent.click(screen.getByRole('button', { name: /Viết lại toàn bộ/i }));
    expect(onRunAction).toHaveBeenCalledWith('rewrite_all');

    fireEvent.click(screen.getByRole('button', { name: /Viết lại đoạn đang chọn/i }));
    expect(onRunAction).toHaveBeenCalledWith('rewrite_selection');

    fireEvent.click(screen.getByRole('button', { name: /Rút gọn/i }));
    expect(onRunAction).toHaveBeenCalledWith('shorten');

    fireEvent.click(screen.getByRole('button', { name: /Diễn đạt rõ ràng hơn/i }));
    expect(onRunAction).toHaveBeenCalledWith('clarify');
  });

  it('preserves surrounding paragraphs deterministically when resolving selection candidate', () => {
    const body = 'Đoạn 1 cố định.\nĐoạn 2 hơi dài dòng.\nĐoạn 3 cố định.';
    const start = body.indexOf('Đoạn 2 hơi dài dòng.');
    const end = start + 'Đoạn 2 hơi dài dòng.'.length;

    const fullResolved = resolveCandidateFullText(body, {
      text: 'Đoạn 2 đã được rút gọn súc tích.',
      mode: 'selection',
      selectionRange: { start, end },
      originalSelection: 'Đoạn 2 hơi dài dòng.',
    });

    expect(fullResolved).toBe('Đoạn 1 cố định.\nĐoạn 2 đã được rút gọn súc tích.\nĐoạn 3 cố định.');
  });

  it('shows independent candidate diff, proofread issues, and pending navigation guard', () => {
    const onAccept = vi.fn();
    const onReject = vi.fn();
    const onResolveNav = vi.fn();

    render(
      <DraftRefinementStep
        body="Nội dung gốc có lỗi sử lý."
        style="formal"
        customStyle=""
        instruction=""
        candidate={{
          text: 'Nội dung gốc có lỗi xử lý.',
          mode: 'proofread',
          label: 'Kiểm tra chính tả',
          issues: [
            {
              category: 'spelling',
              original: 'sử lý',
              replacement: 'xử lý',
              explanation: 'Dùng "xử lý" đúng chính tả.',
            },
          ],
        }}
        history={[]}
        selectedRange={null}
        hasRealKey
        loading={false}
        pendingStepTarget={5}
        onChangeBody={vi.fn()}
        onChangeStyle={vi.fn()}
        onChangeCustomStyle={vi.fn()}
        onChangeInstruction={vi.fn()}
        onSelectRange={vi.fn()}
        onRunAction={vi.fn()}
        onRunProofread={vi.fn()}
        onAcceptCandidate={onAccept}
        onRejectCandidate={onReject}
        onUndo={vi.fn()}
        onRestoreVersion={vi.fn()}
        onResolvePendingNavigation={onResolveNav}
        onError={vi.fn()}
      />
    );

    expect(screen.getByRole('textbox', { name: 'Bản AI đề xuất' })).toHaveValue('Nội dung gốc có lỗi xử lý.');
    expect(screen.getByText(/Dùng "xử lý" đúng chính tả/i)).toBeVisible();

    // Pending navigation prompt
    expect(screen.getByText(/đề xuất AI chưa xử lý/i)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: /Chấp nhận & tiếp tục/i }));
    expect(onResolveNav).toHaveBeenCalledWith('accept');

    fireEvent.click(screen.getByRole('button', { name: /Từ chối/i }));
    expect(onReject).toHaveBeenCalledOnce();
  });

  it('restores a version from DraftVersionHistory on click', () => {
    const onRestore = vi.fn();
    render(
      <DraftVersionHistory
        history={[
          { id: 'v1', content: 'Nội dung cũ 1', label: 'Chỉnh sửa vòng 1', createdAt: 1700000000000 },
        ]}
        onRestore={onRestore}
      />
    );

    const details = screen.getByTestId('draft-version-history');
    expect(details).not.toHaveAttribute('open');
    fireEvent.click(screen.getByText(/Lịch sử phiên bản/i));
    fireEvent.click(screen.getByRole('button', { name: /Khôi phục bản này/i }));
    expect(onRestore).toHaveBeenCalledWith(0);
  });
});
