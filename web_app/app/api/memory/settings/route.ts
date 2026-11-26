import { handleMemorySettings } from '@/memory/api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = (request: Request) => handleMemorySettings(request);
export const PUT = (request: Request) => handleMemorySettings(request);
