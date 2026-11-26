import { handleMemoryResourceItem } from '@/memory/api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = async (request: Request, { params }: { params: Promise<{ category: string; id: string }> }) => {
  const { category, id } = await params;
  return handleMemoryResourceItem(request, category, id);
};

export const PUT = async (request: Request, { params }: { params: Promise<{ category: string; id: string }> }) => {
  const { category, id } = await params;
  return handleMemoryResourceItem(request, category, id);
};

export const PATCH = async (request: Request, { params }: { params: Promise<{ category: string; id: string }> }) => {
  const { category, id } = await params;
  return handleMemoryResourceItem(request, category, id);
};

export const DELETE = async (request: Request, { params }: { params: Promise<{ category: string; id: string }> }) => {
  const { category, id } = await params;
  return handleMemoryResourceItem(request, category, id);
};
