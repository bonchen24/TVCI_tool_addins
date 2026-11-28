'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Lock, User, Loader2, ArrowRight, FileEdit } from 'lucide-react';

export function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Không thể đăng nhập.');
      router.push(result.user.mustChangePassword ? '/account' : '/');
      router.refresh();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function loginAsGuest() {
    window.location.assign('/');
  }

  return (
    <div className="space-y-5">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="login-username" className="block text-xs font-semibold text-slate-700">
            Tên đăng nhập
          </label>
          <div className="group relative mt-1.5 flex items-center">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 transition-colors group-focus-within:text-primary-600">
              <User size={17} aria-hidden="true" />
            </div>
            <input
              id="login-username"
              name="username"
              required
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Nhập tên tài khoản"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-primary-600 focus:ring-2 focus:ring-primary-500/20"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700">
              Mật khẩu
            </label>
            <a
              href="/recover"
              className="cursor-pointer text-xs font-medium text-primary-700 transition-colors hover:text-primary-800 hover:underline focus-visible:outline-none focus-visible:underline"
            >
              Khôi phục tài khoản
            </a>
          </div>
          <div className="group relative mt-1.5 flex items-center">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 transition-colors group-focus-within:text-primary-600">
              <Lock size={17} aria-hidden="true" />
            </div>
            <input
              id="login-password"
              name="password"
              required
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Nhập mật khẩu"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-primary-600 focus:ring-2 focus:ring-primary-500/20"
            />
            <button
              type="button"
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((visible) => !visible)}
              className="cursor-pointer absolute right-1 flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              {showPassword ? (
                <EyeOff aria-hidden="true" size={17} />
              ) : (
                <Eye aria-hidden="true" size={17} />
              )}
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="cursor-pointer flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-700 active:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
        >
          {busy ? (
            <>
              <Loader2 className="animate-spin" size={17} aria-hidden="true" />
              <span>Đang đăng nhập…</span>
            </>
          ) : (
            <>
              <span>Đăng nhập</span>
              <ArrowRight size={16} aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <div className="relative flex items-center justify-center">
        <div className="w-full border-t border-slate-200" />
        <span className="absolute bg-white px-3 text-[11px] font-medium text-slate-500">hoặc</span>
      </div>

      <div className="space-y-1.5 text-center">
        <button
          type="button"
          onClick={loginAsGuest}
          disabled={busy}
          className="cursor-pointer flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-primary-200 bg-primary-50/70 px-4 text-sm font-semibold text-primary-800 transition-colors hover:bg-primary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
        >
          <FileEdit size={16} aria-hidden="true" className="text-primary-700" />
          <span>Dùng ngay không cần đăng nhập</span>
        </button>
        <p className="text-[11px] text-slate-500">
          Chế độ khách · Lưu dữ liệu cục bộ trên trình duyệt
        </p>
      </div>

      <div className="border-t border-slate-200 pt-4 text-center text-xs text-slate-600">
        Chưa có tài khoản?{' '}
        <a
          href="/register"
          className="cursor-pointer font-semibold text-primary-700 hover:text-primary-800 hover:underline focus-visible:outline-none focus-visible:underline"
        >
          Tạo tài khoản
        </a>
      </div>
    </div>
  );
}
