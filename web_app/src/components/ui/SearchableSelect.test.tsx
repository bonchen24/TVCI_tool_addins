import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { SearchableSelect } from './SearchableSelect';

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

describe('SearchableSelect', () => {
  it('finds accented Vietnamese options from an unaccented, case-insensitive query', async () => {
    const user = userEvent.setup();
    render(<SearchableSelect value="" onChange={vi.fn()} options={['Hà Nội', 'Hải Phòng']} />);

    const input = screen.getByRole('combobox');
    await user.click(input);
    await user.type(input, 'HA NOI');

    expect(screen.getByRole('option', { name: 'Hà Nội' })).toBeVisible();
    expect(screen.queryByRole('option', { name: 'Hải Phòng' })).not.toBeInTheDocument();
  });

  it('selects a filtered option with the keyboard', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<SearchableSelect value="" onChange={onChange} options={['Hà Nội', 'Hải Phòng']} />);

    const input = screen.getByRole('combobox');
    await user.click(input);
    await user.type(input, 'ha noi');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onChange).toHaveBeenCalledWith('Hà Nội');
  });

  it('does not offer a custom value by default for catalog options', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<SearchableSelect value="" onChange={onChange} options={['Hà Nội']} />);

    const input = screen.getByRole('combobox');
    await user.click(input);
    await user.type(input, 'Gia Lai');

    expect(screen.queryByRole('button', { name: /Dùng giá trị mới/i })).not.toBeInTheDocument();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('accepts a custom value when the field policy allows it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SearchableSelect
        value=""
        onChange={onChange}
        options={['Hà Nội']}
        allowCustomValue
      />,
    );

    const input = screen.getByRole('combobox');
    await user.click(input);
    await user.type(input, 'Gia Lai');
    await user.click(screen.getByRole('button', { name: /Dùng giá trị mới/i }));

    expect(onChange).toHaveBeenCalledWith('Gia Lai');
  });

  it('continues displaying a saved value after it disappears from refreshed options', () => {
    render(
      <SearchableSelect
        value="Quảng Ninh"
        onChange={vi.fn()}
        options={['Hà Nội']}
      />,
    );

    expect(screen.getByRole('combobox')).toHaveValue('Quảng Ninh');
  });
});
