import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { VietnameseDatePicker } from './VietnameseDatePicker';

describe('VietnameseDatePicker', () => {
  it('displays saved ISO dates as dd/mm/yyyy without local timezone conversion', () => {
    render(<VietnameseDatePicker value="2026-03-08" onChange={vi.fn()} />);

    expect(screen.getByPlaceholderText('dd/mm/yyyy')).toHaveValue('08/03/2026');
  });

  it('formats direct numeric entry as dd/mm/yyyy', () => {
    const onChange = vi.fn();
    render(<VietnameseDatePicker value="" onChange={onChange} />);

    const input = screen.getByPlaceholderText('dd/mm/yyyy');
    fireEvent.change(input, { target: { value: '08012026' } });

    expect(input).toHaveValue('08/01/2026');
    expect(onChange).toHaveBeenCalledWith('08/01/2026');
  });

  it('rejects impossible dates without committing them to form state', () => {
    const onChange = vi.fn();
    render(<VietnameseDatePicker value="" onChange={onChange} />);

    fireEvent.change(screen.getByPlaceholderText('dd/mm/yyyy'), {
      target: { value: '31/02/2026' },
    });

    expect(screen.getByText(/Ngày không hợp lệ/i)).toBeVisible();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('accepts leap day only in a leap year', () => {
    const onChange = vi.fn();
    const { rerender } = render(<VietnameseDatePicker value="" onChange={onChange} />);
    const input = screen.getByPlaceholderText('dd/mm/yyyy');

    fireEvent.change(input, { target: { value: '29/02/2024' } });
    expect(onChange).toHaveBeenLastCalledWith('29/02/2024');

    onChange.mockClear();
    rerender(<VietnameseDatePicker value="" onChange={onChange} />);
    fireEvent.change(screen.getByPlaceholderText('dd/mm/yyyy'), {
      target: { value: '29/02/2025' },
    });
    expect(screen.getByText(/Ngày không hợp lệ/i)).toBeVisible();
    expect(onChange).not.toHaveBeenCalled();
  });
});
