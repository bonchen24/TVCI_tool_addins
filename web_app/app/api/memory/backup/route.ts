import { handleMemoryBackup } from '@/memory/api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = (request: Request) => handleMemoryBackup(request);
export const POST = (request: Request) => handleMemoryBackup(request);
export const DELETE = (request: Request) => handleMemoryBackup(request);
