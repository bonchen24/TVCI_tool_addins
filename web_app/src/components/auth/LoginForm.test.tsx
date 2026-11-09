import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LoginForm } from './LoginForm';
import { LoginExperience } from './LoginExperience';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

describe('LoginForm placeholders', () => {
  it('keeps both accessible field labels and uses the readable placeholder color', () => {
    render(<LoginForm />);

    const username = screen.getByLabelText('Tên đăng nhập');
    const password = screen.getByLabelText('Mật khẩu');

    expect(username).toHaveAttribute('placeholder', 'Nhập tên tài khoản');
    expect(username).toHaveClass('placeholder:text-slate-400');
    expect(password).toHaveAttribute('placeholder', 'Nhập mật khẩu');
    expect(password).toHaveClass('placeholder:text-slate-400');
    expect(screen.getByRole('button', { name: 'Đăng nhập nhanh bằng tài khoản khách' })).toBeInTheDocument();
  });
});

describe('LoginExperience', () => {
  it('keeps the brand visible, uses readable footer text, and describes standards support without a certification claim', () => {
    render(<LoginExperience />);

    expect(screen.getAllByRole('group', { name: 'Logo IEMM và TVCI' })).toHaveLength(2);
    expect(screen.getByRole('complementary', { name: 'Thông tin sản phẩm TVCI' })).toHaveClass('min-h-screen', 'lg:py-8');
    expect(screen.getByText('Hỗ trợ rà soát thể thức văn bản theo Nghị định 30/2020/NĐ-CP')).toBeInTheDocument();
    expect(screen.getByText('HỖ TRỢ RÀ SOÁT')).toBeInTheDocument();
    expect(screen.queryByText('ĐÃ XÁC THỰC')).not.toBeInTheDocument();
    expect(screen.getByText(/Bản quyền © 2026/).parentElement).toHaveClass('text-slate-400');
  });
});
