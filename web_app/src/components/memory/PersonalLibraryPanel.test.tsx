import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PersonalLibraryPanel } from './PersonalLibraryPanel';

describe('PersonalLibraryPanel', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => store.set(key, String(value)),
        removeItem: (key: string) => store.delete(key),
        clear: () => store.clear(),
      },
    });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  it('supports Guest local drafts, common templates link, and clear local data without Google Drive', async () => {
    const onOpenCommonTemplates = vi.fn();
    const onClearGuestData = vi.fn();

    render(
      <PersonalLibraryPanel
        isGuest={true}
        currentDocument={{ title: 'Dự thảo Khách', content: { type: 'doc', content: [] } }}
        onOpenCommonTemplates={onOpenCommonTemplates}
        onClearGuestData={onClearGuestData}
      />
    );

    expect(screen.getByTestId('personal-library-panel')).toBeInTheDocument();
    expect(screen.queryByText(/Kết nối Google Drive/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Mở Biểu mẫu chung/i }));
    expect(onOpenCommonTemplates).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole('button', { name: 'Lưu bản nháp trên thiết bị' }));
    expect(await screen.findByText('Dự thảo Khách')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Xóa bản nháp & dữ liệu cục bộ/i }));
    await waitFor(() => expect(onClearGuestData).toHaveBeenCalledOnce());
  });

  it('loads and saves registered user memory resources via /api/memory/resources/*', async () => {
    const resources: Array<{ fileId: string; category: string; title: string; updatedAt: string; createdAt: string; schemaVersion: number }> = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.startsWith('/api/memory/resources/knowledge') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body));
        const created = {
          fileId: 'k-1',
          category: 'knowledge',
          title: body.title,
          createdAt: '2026-11-27T00:00:00.000Z',
          updatedAt: '2026-11-27T00:00:00.000Z',
          schemaVersion: 1,
        };
        resources.push(created);
        return Response.json({ success: true, resource: created }, { status: 201 });
      }
      if (url.startsWith('/api/memory/resources/')) {
        return Response.json({ resources }, { status: 200 });
      }
      return Response.json({ success: true }, { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<PersonalLibraryPanel isGuest={false} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Tri thức' }));

    fireEvent.change(screen.getByLabelText('Tiêu đề tri thức'), { target: { value: 'Quy chuẩn thể thức NĐ30' } });
    fireEvent.change(screen.getByLabelText('Nội dung tri thức'), { target: { value: 'Thể thức quốc hiệu tiêu ngữ.' } });
    fireEvent.click(screen.getByRole('button', { name: /Lưu/i }));

    await waitFor(() => expect(screen.getByText('Quy chuẩn thể thức NĐ30')).toBeInTheDocument());
  });
});
