import { isGuestSession, protectedApiResponse, sessionFromRequest } from '@/auth/access-control';
import { getDatabase } from '@/db/client';
import type { DatabaseLike } from '@/db/schema';
import type { MemoryCategory, UserMemorySettings } from './types';
import {
  deleteMemoryResource,
  exportMemoryBackup,
  getMemorySettings,
  importMemoryBackup,
  listMemoryResources,
  readMemoryResource,
  renameMemoryResource,
  saveMemoryResource,
  saveMemorySettings,
  updateMemoryResource,
  wipeAllMemoryData,
} from './store';
import type { ResourceEntry } from './types';

const MAX_RESOURCE_BODY_CHARS = 2_000_000;
const MAX_BACKUP_BODY_CHARS = 5_000_000;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

const publicResource = (resource: ResourceEntry) => ({
  fileId: resource.fileId,
  category: resource.category,
  title: resource.title,
  createdAt: resource.createdAt,
  updatedAt: resource.updatedAt,
  schemaVersion: resource.schemaVersion,
  ...(resource.tags?.length ? { tags: resource.tags } : {}),
  ...(resource.docType ? { docType: resource.docType } : {}),
  ...(resource.sourceFormat ? { sourceFormat: resource.sourceFormat } : {}),
});

function categoryFromPath(value: string): MemoryCategory | null {
  return value === 'documents' || value === 'templates' || value === 'knowledge' || value === 'references'
    ? value
    : null;
}

async function readBody(request: Request, maxChars = MAX_RESOURCE_BODY_CHARS): Promise<Record<string, unknown>> {
  const raw = await request.text();
  if (raw.length > maxChars) throw new Error('Dữ liệu tải lên vượt quá kích thước cho phép.');
  const value: unknown = raw ? JSON.parse(raw) : null;
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Dữ liệu yêu cầu không hợp lệ.');
  return value as Record<string, unknown>;
}

function resourceInput(body: Record<string, unknown>) {
  if (typeof body.title !== 'string' || !body.title.trim() || body.title.length > 120 || body.content === undefined) {
    return null;
  }
  if (Array.isArray(body.tags) && !body.tags.every((tag) => typeof tag === 'string')) return null;
  return {
    title: body.title,
    content: body.content,
    ...(Array.isArray(body.tags) ? { tags: body.tags as string[] } : {}),
    ...(typeof body.docType === 'string' ? { docType: body.docType } : {}),
    ...(typeof body.sourceFormat === 'string'
      ? { sourceFormat: body.sourceFormat as ResourceEntry['sourceFormat'] }
      : {}),
  };
}

function requireRegisteredMemoryUser(request: Request, db: DatabaseLike) {
  const denied = protectedApiResponse(request, db);
  if (denied) return { errorResponse: denied as Response, userId: '' };
  const session = sessionFromRequest(request, db)!;
  if (isGuestSession(session)) {
    return {
      errorResponse: json({ success: false, error: 'Chế độ Khách lưu dữ liệu cục bộ trên trình duyệt này.' }, 403),
      userId: '',
    };
  }
  return { errorResponse: null, userId: session.id };
}

export async function handleMemoryResourceCollection(
  request: Request,
  categoryName: string,
  db: DatabaseLike = getDatabase()
): Promise<Response> {
  const { errorResponse, userId } = requireRegisteredMemoryUser(request, db);
  if (errorResponse) return errorResponse;

  const category = categoryFromPath(categoryName);
  if (!category) return json({ success: false, error: 'Danh mục bộ nhớ không hợp lệ.' }, 404);

  try {
    if (request.method === 'GET') {
      const search = new URL(request.url).searchParams.get('search') || '';
      const resources = await listMemoryResources(userId, category, search, db);
      return json({ success: true, resources: resources.map(publicResource) });
    }
    if (request.method !== 'POST') return json({ success: false, error: 'Method not allowed.' }, 405);

    const input = resourceInput(await readBody(request));
    if (
      !input ||
      ((category === 'knowledge' || category === 'references') &&
        (typeof input.content !== 'string' || !input.content.trim()))
    ) {
      return json({ success: false, error: 'Cần nhập đầy đủ tiêu đề và nội dung.' }, 400);
    }

    const resource = await saveMemoryResource(userId, category, input, db);
    return json({ success: true, resource: publicResource(resource) }, 201);
  } catch (error) {
    return json({ success: false, error: (error as Error).message || 'Không thể truy cập kho dữ liệu.' }, 400);
  }
}

export async function handleMemoryResourceItem(
  request: Request,
  categoryName: string,
  fileId: string,
  db: DatabaseLike = getDatabase()
): Promise<Response> {
  const { errorResponse, userId } = requireRegisteredMemoryUser(request, db);
  if (errorResponse) return errorResponse;

  const category = categoryFromPath(categoryName);
  if (!category) return json({ success: false, error: 'Danh mục bộ nhớ không hợp lệ.' }, 404);

  try {
    if (request.method === 'GET') {
      const resource = await readMemoryResource(userId, category, fileId, db);
      return json({ success: true, resource });
    }
    if (request.method === 'PUT') {
      const input = resourceInput(await readBody(request));
      if (!input) return json({ success: false, error: 'Cần nhập đầy đủ tiêu đề và nội dung.' }, 400);
      const resource = await updateMemoryResource(userId, category, fileId, input, db);
      return json({ success: true, resource: publicResource(resource) });
    }
    if (request.method === 'PATCH') {
      const body = await readBody(request);
      if (typeof body.title !== 'string' || !body.title.trim()) {
        return json({ success: false, error: 'Tiêu đề mới không được để trống.' }, 400);
      }
      await renameMemoryResource(userId, category, fileId, body.title, db);
      return json({ success: true });
    }
    if (request.method === 'DELETE') {
      const body = await readBody(request);
      if (body.confirmed !== true) {
        return json({ success: false, error: 'Cần xác nhận trước khi xóa mục này.' }, 400);
      }
      await deleteMemoryResource(userId, category, fileId, db);
      return json({ success: true });
    }
    return json({ success: false, error: 'Method not allowed.' }, 405);
  } catch (error) {
    const message = (error as Error).message || 'Không thể xử lý mục dữ liệu.';
    const status = message === 'Resource not found.' ? 404 : 400;
    return json({ success: false, error: message }, status);
  }
}

export async function handleMemorySettings(
  request: Request,
  db: DatabaseLike = getDatabase()
): Promise<Response> {
  const { errorResponse, userId } = requireRegisteredMemoryUser(request, db);
  if (errorResponse) return errorResponse;

  try {
    if (request.method === 'GET') {
      const settings = await getMemorySettings(userId, db);
      return json({ success: true, settings });
    }
    if (request.method === 'PUT') {
      const body = await readBody(request);
      const settings = await saveMemorySettings(userId, body as Partial<UserMemorySettings>, db);
      return json({ success: true, settings });
    }
    return json({ success: false, error: 'Method not allowed.' }, 405);
  } catch (error) {
    return json({ success: false, error: (error as Error).message || 'Không thể lưu thiết lập cá nhân.' }, 400);
  }
}

export async function handleMemoryBackup(
  request: Request,
  db: DatabaseLike = getDatabase()
): Promise<Response> {
  const { errorResponse, userId } = requireRegisteredMemoryUser(request, db);
  if (errorResponse) return errorResponse;

  try {
    if (request.method === 'GET') {
      const backup = await exportMemoryBackup(userId, db);
      return json(backup);
    }
    if (request.method === 'POST') {
      const body = await readBody(request, MAX_BACKUP_BODY_CHARS);
      const summary = await importMemoryBackup(userId, body, db);
      return json({ success: true, ...summary });
    }
    if (request.method === 'DELETE') {
      const body = await readBody(request);
      if (body.confirmed !== true) {
        return json({ success: false, error: 'Cần xác nhận trước khi xóa toàn bộ bộ nhớ cá nhân.' }, 400);
      }
      await wipeAllMemoryData(userId, db);
      return json({ success: true });
    }
    return json({ success: false, error: 'Method not allowed.' }, 405);
  } catch (error) {
    return json({ success: false, error: (error as Error).message || 'Không thể xử lý sao lưu dữ liệu.' }, 400);
  }
}
