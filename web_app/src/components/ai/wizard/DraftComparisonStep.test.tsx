import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DraftComparisonStep } from './DraftComparisonStep';

describe('Task 04: DraftComparisonStep', () => {
  it('distinguishes AI draft vs manual draft, copies draft, toggles diff, and triggers regenerate', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    const onRegenerate = vi.fn();
    const { rerender } = render(
      <DraftComparisonStep
        sourceText="Ngày tiếp nhận hồ sơ: 19/01/2021. Thiết bị EURO-415CBG."
        body="Kính gửi Quý đơn vị, hồ sơ tiếp nhận ngày 19/01/2021 đối với thiết bị EURO-415CBG."
        usedAiForInitial
        canRegenerate
        loading={false}
        onRegenerate={onRegenerate}
      />
    );

    expect(screen.getAllByText('Nội dung nguồn').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Bản thảo AI').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/EURO-415CBG/)).toHaveLength(2);

    // Copy draft
    fireEvent.click(screen.getByRole('button', { name: /Sao chép/i }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(
      'Kính gửi Quý đơn vị, hồ sơ tiếp nhận ngày 19/01/2021 đối với thiết bị EURO-415CBG.'
    ));
    expect(screen.getByText(/Đã sao chép/i)).toBeVisible();

    // Toggle diff
    const diffBtn = screen.getByRole('button', { name: /Hiển thị khác biệt/i });
    expect(diffBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(diffBtn);
    expect(diffBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('step3-diff-view')).toBeVisible();

    // Regenerate
    fireEvent.click(screen.getByRole('button', { name: /Tạo lại bản thảo/i }));
    expect(onRegenerate).toHaveBeenCalledOnce();

    // Manual mode label
    rerender(
      <DraftComparisonStep
        sourceText="Nội dung nguồn gốc"
        body="Nội dung nguồn gốc"
        usedAiForInitial={false}
        canRegenerate={false}
        loading={false}
        onRegenerate={onRegenerate}
      />
    );
    expect(screen.getAllByText('Bản soạn thủ công').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: /Tạo lại bản thảo/i })).toBeDisabled();
  });

  it('supports switching mobile comparison tabs between source and draft', () => {
    render(
      <DraftComparisonStep
        sourceText="Văn bản nguồn ban đầu"
        body="Bản thảo do AI biên tập"
        usedAiForInitial
        canRegenerate
        loading={false}
        onRegenerate={vi.fn()}
      />
    );

    const sourceTab = screen.getByRole('tab', { name: /Nội dung nguồn/i });
    const draftTab = screen.getByRole('tab', { name: /Bản thảo AI/i });
    expect(draftTab).toHaveAttribute('aria-selected', 'true');

    fireEvent.click(sourceTab);
    expect(sourceTab).toHaveAttribute('aria-selected', 'true');
    expect(draftTab).toHaveAttribute('aria-selected', 'false');
  });
});
