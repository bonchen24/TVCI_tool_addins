import { beforeEach, describe, expect, it, vi } from 'vitest';

const { handleMemoryResourceCollection, handleMemoryResourceItem, adminSetStatus, adminIssueRecovery } = vi.hoisted(() => ({
  handleMemoryResourceCollection: vi.fn(),
  handleMemoryResourceItem: vi.fn(),
  adminSetStatus: vi.fn(),
  adminIssueRecovery: vi.fn(),
}));

vi.mock('@/memory/api', () => ({ handleMemoryResourceCollection, handleMemoryResourceItem }));
vi.mock('@/auth/admin-api', () => ({ adminSetStatus, adminIssueRecovery }));

import * as memoryCollectionRoute from '@app/api/memory/resources/[category]/route';
import * as memoryItemRoute from '@app/api/memory/resources/[category]/[id]/route';
import * as adminStatusRoute from '@app/api/admin/users/[id]/route';
import * as adminRecoveryRoute from '@app/api/admin/users/[id]/recovery/route';

describe('Next 15 async route params', () => {
  const request = new Request('http://local/api/test');
  const context = (params: Record<string, string>) => ({ params: Promise.resolve(params) }) as any;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('resolves category params for memory resource collection methods', async () => {
    await memoryCollectionRoute.GET(request, context({ category: 'templates' }));
    await memoryCollectionRoute.POST(request, context({ category: 'templates' }));

    expect(handleMemoryResourceCollection.mock.calls).toEqual([
      [request, 'templates'],
      [request, 'templates'],
    ]);
  });

  it('resolves category and id params for memory resource item methods', async () => {
    await memoryItemRoute.GET(request, context({ category: 'templates', id: 'doc-1' }));
    await memoryItemRoute.PUT(request, context({ category: 'templates', id: 'doc-1' }));
    await memoryItemRoute.PATCH(request, context({ category: 'templates', id: 'doc-1' }));
    await memoryItemRoute.DELETE(request, context({ category: 'templates', id: 'doc-1' }));

    expect(handleMemoryResourceItem.mock.calls).toEqual([
      [request, 'templates', 'doc-1'],
      [request, 'templates', 'doc-1'],
      [request, 'templates', 'doc-1'],
      [request, 'templates', 'doc-1'],
    ]);
  });

  it('resolves user id params for the admin status route', async () => {
    await adminStatusRoute.PATCH(request, context({ id: 'user-1' }));

    expect(adminSetStatus).toHaveBeenCalledWith(request, 'user-1');
  });

  it('resolves user id params for the admin recovery route', async () => {
    await adminRecoveryRoute.POST(request, context({ id: 'user-1' }));

    expect(adminIssueRecovery).toHaveBeenCalledWith(request, 'user-1');
  });
});
