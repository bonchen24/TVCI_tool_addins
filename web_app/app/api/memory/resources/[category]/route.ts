import { handleMemoryResourceCollection } from '@/memory/api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = async (request: Request, { params }: { params: Promise<{ category: string }> }) => {
  const { category } = await params;
  return handleMemoryResourceCollection(request, category);
};

export const POST = async (request: Request, { params }: { params: Promise<{ category: string }> }) => {
  const { category } = await params;
  return handleMemoryResourceCollection(request, category);
};
