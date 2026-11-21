import { NextResponse } from 'next/server';
import { discoverAvailableModels } from '@/ai/model-discovery';
import { protectedApiResponse } from '@/auth/access-control';
import type { RealAiProviderName } from '@/ai/drafting-wizard';

export async function POST(request: Request) {
  const authError = protectedApiResponse(request);
  if (authError) return authError;

  try {
    const body = await request.json() as { provider?: string; apiKey?: string };
    const provider = body.provider as RealAiProviderName;
    if (provider !== 'openai' && provider !== 'gemini') {
      return NextResponse.json({ error: 'Nhà cung cấp không hợp lệ.' }, { status: 400 });
    }
    const apiKey = body.apiKey?.trim();
    if (!apiKey) {
      return NextResponse.json({ error: 'Chưa nhập khóa API.' }, { status: 400 });
    }

    const result = await discoverAvailableModels(provider, apiKey);
    return NextResponse.json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Không thể lấy danh sách mô hình từ API.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
