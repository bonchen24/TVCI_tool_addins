import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { StatusBar } from './StatusBar';

describe('status bar audit estimate', () => {
  it('labels scoped estimates and shows invalid scores as neutral unknowns', () => {
    const onOpenAudit = vi.fn();
    const { rerender } = render(
      <StatusBar wordCount={12} paragraphCount={3} healthScore={100} onOpenAudit={onOpenAudit} />
    );

    const scoreButton = screen.getByRole('button');
    expect(scoreButton).toHaveTextContent('Ước tính 100%');
    expect(scoreButton).toHaveAttribute('title', expect.stringContaining('phạm vi kiểm tra'));
    expect(scoreButton).not.toHaveClass('bg-emerald-50');
    fireEvent.click(scoreButton);
    expect(onOpenAudit).toHaveBeenCalledOnce();

    for (const healthScore of [Number.NaN, -1, 101, Number.POSITIVE_INFINITY]) {
      rerender(
        <StatusBar wordCount={12} paragraphCount={3} healthScore={healthScore} onOpenAudit={onOpenAudit} />
      );
      expect(screen.getByRole('button')).toHaveTextContent('Chưa rõ');
      expect(screen.getByRole('button')).not.toHaveClass('bg-emerald-50', 'bg-amber-50', 'bg-rose-50');
    }
  });
});
