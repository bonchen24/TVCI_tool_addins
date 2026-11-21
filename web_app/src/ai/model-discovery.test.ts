import { describe, expect, it } from 'vitest';
import {
  discoverAvailableModels,
  pickPreferredModel,
  rankGeminiModels,
} from './model-discovery';

describe('AI model discovery subsystem', () => {
  it('discovers OpenAI models and filters out non-text models', async () => {
    const fakeFetch: typeof fetch = async (input, init) => {
      expect(String(input)).toBe('https://api.openai.com/v1/models');
      expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer sk-test-key');
      return new Response(JSON.stringify({
        data: [
          { id: 'text-embedding-3-small' },
          { id: 'gpt-4o' },
          { id: 'dall-e-3' },
          { id: 'gpt-4o-mini' },
          { id: 'whisper-1' },
        ],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };

    const result = await discoverAvailableModels('openai', 'sk-test-key', fakeFetch);
    expect(result.models).toEqual(['gpt-4o-mini', 'gpt-4o']);
    expect(result.recommended).toBe('gpt-4o-mini');
  });

  it('discovers Gemini models and keeps only generateContent models', async () => {
    const fakeFetch: typeof fetch = async (input, init) => {
      expect(String(input)).toBe('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000');
      expect((init?.headers as Record<string, string>)['x-goog-api-key']).toBe('gem-test-key');
      return new Response(JSON.stringify({
        models: [
          { name: 'models/gemini-2.0-flash', supportedGenerationMethods: ['generateContent'] },
          { name: 'models/gemini-embedding-001', supportedGenerationMethods: ['embedContent'] },
          { name: 'models/gemini-1.5-pro', supportedGenerationMethods: ['generateContent'] },
          { name: 'models/imagen-3', supportedGenerationMethods: ['generateImages'] },
        ],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };

    const result = await discoverAvailableModels('gemini', 'gem-test-key', fakeFetch);
    expect(result.models).toContain('gemini-2.0-flash');
    expect(result.models).toContain('gemini-1.5-pro');
    expect(result.models).not.toContain('gemini-embedding-001');
    expect(result.models).not.toContain('imagen-3');
    expect(result.recommended).toBe('gemini-2.0-flash');
  });

  it('ranks Gemini models placing stable flash before preview/pro', () => {
    const models = [
      'gemini-1.5-flash',
      'gemini-2.0-flash',
      'gemini-1.5-pro',
      'gemini-2.5-flash-preview',
    ];
    const ranked = rankGeminiModels(models);
    expect(ranked[0]).toBe('gemini-2.0-flash');
    expect(pickPreferredModel('gemini', models)).toBe('gemini-2.0-flash');
  });

  it('handles empty API key or API errors gracefully', async () => {
    await expect(discoverAvailableModels('openai', '')).rejects.toThrow('Chưa nhập API key');

    const failingFetch: typeof fetch = async () => {
      return new Response(JSON.stringify({
        error: { message: 'Incorrect API key provided' },
      }), { status: 401 });
    };

    await expect(discoverAvailableModels('openai', 'invalid-key', failingFetch))
      .rejects.toThrow('Incorrect API key provided');
  });
});
