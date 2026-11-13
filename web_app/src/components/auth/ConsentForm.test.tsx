import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConsentForm } from './ConsentForm';

const { routerPush, routerRefresh } = vi.hoisted(() => ({
  routerPush: vi.fn(),
  routerRefresh: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: routerPush, refresh: routerRefresh }),
}));

describe('ConsentForm submission', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    routerPush.mockReset();
    routerRefresh.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('shows network errors and permits retry', async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new Error('network unavailable'));
    render(<ConsentForm />);

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Chấp nhận và tiếp tục' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Không thể kết nối để ghi nhận chấp thuận. Vui lòng kiểm tra kết nối và thử lại.',
    );
    expect(screen.getByRole('button', { name: 'Chấp nhận và tiếp tục' })).toBeEnabled();
    expect(routerPush).not.toHaveBeenCalled();
    expect(routerRefresh).not.toHaveBeenCalled();

    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));
    fireEvent.click(screen.getByRole('button', { name: 'Chấp nhận và tiếp tục' }));

    await waitFor(() => expect(routerPush).toHaveBeenCalledWith('/'));
    expect(routerRefresh).toHaveBeenCalledTimes(1);
  });

  it('shows a retryable error when the server rejects consent', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 500 }));
    render(<ConsentForm />);

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Chấp nhận và tiếp tục' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Máy chủ chưa ghi nhận chấp thuận. Vui lòng thử lại.',
    );
    expect(screen.getByRole('button', { name: 'Chấp nhận và tiếp tục' })).toBeEnabled();
    expect(routerPush).not.toHaveBeenCalled();
    expect(routerRefresh).not.toHaveBeenCalled();
  });

  it('times out, blocks duplicate submissions, and allows a later retry', async () => {
    vi.useFakeTimers();
    vi.mocked(fetch)
      .mockImplementationOnce((_input, init) => new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    render(<ConsentForm />);

    fireEvent.click(screen.getByRole('checkbox'));
    const submitButton = screen.getByRole('button', { name: 'Chấp nhận và tiếp tục' });
    act(() => {
      fireEvent.click(submitButton);
      fireEvent.click(submitButton);
    });

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Đang gửi…' })).toBeDisabled();

    await act(async () => {
      await vi.runOnlyPendingTimersAsync();
    });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Yêu cầu quá thời gian chờ. Vui lòng thử lại.',
    );
    expect(screen.getByRole('button', { name: 'Chấp nhận và tiếp tục' })).toBeEnabled();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Chấp nhận và tiếp tục' }));
      await Promise.resolve();
    });
    expect(routerPush).toHaveBeenCalledWith('/');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('redirects only after the consent request succeeds', async () => {
    let resolveResponse!: (response: Response) => void;
    vi.mocked(fetch).mockImplementationOnce(() => new Promise((resolve) => {
      resolveResponse = resolve;
    }));
    render(<ConsentForm />);

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Chấp nhận và tiếp tục' }));

    expect(screen.getByRole('button', { name: 'Đang gửi…' })).toBeDisabled();
    expect(routerPush).not.toHaveBeenCalled();
    expect(routerRefresh).not.toHaveBeenCalled();

    await act(async () => {
      resolveResponse(new Response(null, { status: 204 }));
    });

    expect(routerPush).toHaveBeenCalledWith('/');
    expect(routerRefresh).toHaveBeenCalledTimes(1);
  });
});
