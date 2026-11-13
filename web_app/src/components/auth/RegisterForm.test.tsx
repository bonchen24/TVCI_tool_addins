import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RegisterForm } from './RegisterForm';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const recoveryCode = 'RECOVERY-CODE-123';
const clipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

async function registerWithRecoveryCode() {
  vi.mocked(fetch).mockResolvedValueOnce(new Response(JSON.stringify({ recoveryCode }), {
    status: 201,
    headers: { 'Content-Type': 'application/json' },
  }));
  render(<RegisterForm />);

  fireEvent.change(screen.getByLabelText('Tên đăng nhập'), { target: { value: 'tester' } });
  fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'long-password-123' } });
  fireEvent.change(screen.getByLabelText('Xác nhận mật khẩu'), { target: { value: 'long-password-123' } });
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));

  await screen.findByTestId('recovery-code');
}

afterEach(() => {
  if (clipboardDescriptor) {
    Object.defineProperty(navigator, 'clipboard', clipboardDescriptor);
  } else {
    Reflect.deleteProperty(navigator, 'clipboard');
  }
  vi.unstubAllGlobals();
});

describe('RegisterForm recovery code copy', () => {
  it('shows copied only after the clipboard write succeeds', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    vi.stubGlobal('fetch', vi.fn());

    await registerWithRecoveryCode();

    const copyButton = screen.getByRole('button', { name: 'Sao chép mã khôi phục' });
    expect(screen.getByTestId('recovery-code')).toHaveTextContent(recoveryCode);

    fireEvent.click(copyButton);

    expect(await screen.findByRole('button', { name: 'Đã sao chép' })).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(recoveryCode);
  });

  it('keeps the code visible and gives manual copy guidance when clipboard write is rejected', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('clipboard denied'));
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    vi.stubGlobal('fetch', vi.fn());

    await registerWithRecoveryCode();
    fireEvent.click(screen.getByRole('button', { name: 'Sao chép mã khôi phục' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Không thể sao chép tự động. Hãy chọn mã khôi phục bên trên và sao chép thủ công.',
    );
    expect(screen.getByTestId('recovery-code')).toHaveTextContent(recoveryCode);
    expect(screen.getByRole('button', { name: 'Sao chép mã khôi phục' })).toBeInTheDocument();
  });

  it('keeps the code visible and gives manual copy guidance when clipboard is unsupported', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    vi.stubGlobal('fetch', vi.fn());

    await registerWithRecoveryCode();
    fireEvent.click(screen.getByRole('button', { name: 'Sao chép mã khôi phục' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Không thể sao chép tự động. Hãy chọn mã khôi phục bên trên và sao chép thủ công.',
    );
    expect(screen.getByTestId('recovery-code')).toHaveTextContent(recoveryCode);
    expect(screen.getByRole('button', { name: 'Sao chép mã khôi phục' })).toBeInTheDocument();
  });
});
