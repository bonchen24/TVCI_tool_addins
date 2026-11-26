'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, CircleHelp, ExternalLink, KeyRound, LoaderCircle, RotateCcw, X } from 'lucide-react';
import {
  AI_PROVIDER_MODELS,
  type AiModelOption,
  type RealAiProviderName,
} from '@/ai/drafting-wizard';
import {
  isUsableAiApiKey,
  setAiRuntimeApiKey,
  setAiRuntimeDiscoveredModels,
  setAiRuntimeModel,
  setAiRuntimeProvider,
  useAiRuntimeConfig,
} from '@/ai/runtime-config-store';

export interface AiConfigurationPanelProps {
  defaultOpen?: boolean;
  onError?: (message: string | null) => void;
}

export function AiConfigurationPanel({
  defaultOpen = false,
  onError,
}: AiConfigurationPanelProps) {
  const { provider, model, apiKey, discoveredModels } = useAiRuntimeConfig();
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [showApiKeyGuide, setShowApiKeyGuide] = useState(false);
  const [discoveringModels, setDiscoveringModels] = useState(false);
  const [discoveryFeedback, setDiscoveryFeedback] = useState<string | null>(null);
  const discoverAbortRef = useRef<AbortController | null>(null);

  const hasRealKey = isUsableAiApiKey(apiKey);

  const providerKeyInfo = useMemo(() => {
    if (provider === 'gemini') {
      return {
        name: 'Google Gemini',
        shortName: 'Gemini',
        url: 'https://aistudio.google.com/app/apikey',
        freeBadge: 'Miễn phí',
        steps: [
          'Nhấn "Mở trang lấy API key" bên dưới để truy cập Google AI Studio.',
          'Đăng nhập tài khoản Google và nhấn "Create API key".',
          'Sao chép chuỗi khóa và dán vào ô "Khóa API" bên dưới.',
        ],
      };
    }
    return {
      name: 'OpenAI',
      shortName: 'OpenAI',
      url: 'https://platform.openai.com/api-keys',
      freeBadge: '',
      steps: [
        'Nhấn "Mở trang lấy API key" bên dưới để truy cập OpenAI Platform.',
        'Đăng nhập tài khoản OpenAI và mở mục "API keys".',
        'Nhấn "Create new secret key", sao chép chuỗi khóa và dán vào ô "Khóa API" bên dưới.',
      ],
    };
  }, [provider]);

  const currentModels: AiModelOption[] = useMemo(() => {
    const discovered = discoveredModels[provider];
    if (discovered && discovered.models.length > 0) {
      const known = AI_PROVIDER_MODELS[provider] || [];
      const knownMap = new Map(known.map((m) => [m.id, m]));
      return discovered.models.map((id) => {
        const existing = knownMap.get(id);
        if (existing) {
          return { ...existing, isRecommended: id === discovered.recommended };
        }
        return {
          id,
          name: id,
          description: id === discovered.recommended
            ? 'Mô hình tối ưu được đề xuất từ API'
            : 'Mô hình khả dụng từ tài khoản API của bạn',
          isRecommended: id === discovered.recommended,
        };
      });
    }
    return AI_PROVIDER_MODELS[provider] || [];
  }, [provider, discoveredModels]);

  const isKnownModel = currentModels.some((m) => m.id === model);

  const handleDiscoverModels = async () => {
    if (!hasRealKey) {
      onError?.('Vui lòng nhập khóa API trước khi kiểm tra danh sách mô hình.');
      return;
    }

    discoverAbortRef.current?.abort();
    const controller = new AbortController();
    discoverAbortRef.current = controller;

    setDiscoveringModels(true);
    setDiscoveryFeedback(null);
    onError?.(null);

    try {
      const response = await fetch('/api/ai/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, apiKey }),
        signal: controller.signal,
      });
      const data = await response.json() as { models?: string[]; recommended?: string; error?: string };
      if (!response.ok) {
        throw new Error(data.error || 'Không thể lấy danh sách mô hình từ API.');
      }
      if (!data.models || !data.models.length) {
        throw new Error('Không tìm thấy mô hình tương thích nào cho API key này.');
      }

      const recommended = data.recommended || data.models[0];
      setAiRuntimeDiscoveredModels(provider, { models: data.models, recommended });
      const nextModel = data.recommended || (data.models.includes(model) ? model : data.models[0]);
      setAiRuntimeModel(nextModel);
      setDiscoveryFeedback(`Đã làm mới ${data.models.length} mô hình khả dụng từ API.`);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      onError?.(err instanceof Error ? err.message : 'Kiểm tra mô hình thất bại.');
    } finally {
      setDiscoveringModels(false);
    }
  };

  const statusText = hasRealKey
    ? `${providerKeyInfo.name} · ${model || 'Tùy chỉnh'} · Đã sẵn sàng`
    : `${providerKeyInfo.name} · Chưa có khóa API`;

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="wizard-ai-config-body"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex min-h-[40px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-slate-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      >
        <span className="flex min-w-0 items-center gap-2">
          <KeyRound className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
          <span className="font-semibold text-slate-800">Cấu hình AI</span>
          <span className={`truncate ${hasRealKey ? 'text-emerald-700' : 'text-slate-500'}`}>
            ({statusText})
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-slate-500">
          <span>{isOpen ? 'Thu gọn' : 'Thiết lập'}</span>
          {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </span>
      </button>

      {isOpen && (
        <div id="wizard-ai-config-body" className="space-y-3 border-t border-slate-200 bg-white p-3.5 rounded-b-lg">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="wizard-provider" className="mb-1 block text-xs font-semibold text-slate-700">
                Nhà cung cấp AI
              </label>
              <select
                id="wizard-provider"
                aria-label="Nhà cung cấp AI"
                value={provider}
                onChange={(event) => {
                  setDiscoveryFeedback(null);
                  setAiRuntimeProvider(event.target.value as RealAiProviderName);
                  onError?.(null);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <option value="openai">OpenAI</option>
                <option value="gemini">Google Gemini</option>
              </select>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-1">
                <div className="flex items-center gap-1.5">
                  <label htmlFor="wizard-model" className="text-xs font-semibold text-slate-700">
                    Mô hình (Model)
                  </label>
                  {currentModels.find((m) => m.id === model)?.isRecommended && (
                    <span className="text-[11px] font-medium text-primary-600">
                      ★ Khuyên dùng
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleDiscoverModels}
                  disabled={discoveringModels || !hasRealKey}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
                  title={hasRealKey ? 'Kiểm tra các mô hình API thực tế hỗ trợ và làm mới danh sách' : 'Vui lòng nhập khóa API để kiểm tra danh sách'}
                  aria-label="Kiểm tra và làm mới danh sách mô hình"
                >
                  {discoveringModels ? (
                    <LoaderCircle className="h-3 w-3 animate-spin" aria-hidden="true" />
                  ) : (
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{discoveringModels ? 'Đang kiểm tra…' : 'Làm mới'}</span>
                </button>
              </div>
              <select
                id="wizard-model"
                aria-label="Mô hình AI"
                value={isKnownModel ? model : '__custom__'}
                onChange={(event) => {
                  const val = event.target.value;
                  setAiRuntimeModel(val === '__custom__' ? '' : val);
                  onError?.(null);
                }}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                {currentModels.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} {m.isRecommended ? '★ (Khuyên dùng)' : ''}
                  </option>
                ))}
                <option value="__custom__">-- Tùy chỉnh (nhập model ID khác)... --</option>
              </select>

              {!isKnownModel && (
                <input
                  type="text"
                  id="wizard-custom-model"
                  aria-label="Mã model tùy chỉnh"
                  value={model}
                  onChange={(e) => {
                    setAiRuntimeModel(e.target.value);
                    onError?.(null);
                  }}
                  placeholder="Nhập mã model ID (ví dụ: gpt-4o-2024-11-20)"
                  className="mt-2 h-9 w-full rounded-md border border-slate-300 px-2.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                />
              )}

              {discoveryFeedback ? (
                <p className="mt-1 text-[11px] font-medium text-emerald-700">
                  {discoveryFeedback}
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-slate-500">
                  {isKnownModel
                    ? currentModels.find((m) => m.id === model)?.description
                    : 'Nhập chính xác mã định danh model được nhà cung cấp hỗ trợ.'}
                </p>
              )}
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <label htmlFor="wizard-api-key" className="text-xs font-semibold text-slate-700">
                  Khóa API
                </label>
                <button
                  type="button"
                  onClick={() => setShowApiKeyGuide((prev) => !prev)}
                  className="inline-flex items-center rounded text-slate-400 hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  title="Hướng dẫn nhanh cách lấy API key"
                  aria-label="Hướng dẫn nhanh cách lấy API key"
                >
                  <CircleHelp className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <a
                href={providerKeyInfo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:underline"
                title={`Mở trang tạo API key của ${providerKeyInfo.name}`}
              >
                <span>Lấy API key {providerKeyInfo.shortName}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
            <input
              id="wizard-api-key"
              aria-label="Khóa API"
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(event) => {
                setAiRuntimeApiKey(event.target.value);
                onError?.(null);
              }}
              className="h-9 w-full rounded-md border border-slate-300 px-3 text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              placeholder="Nhập API key để gọi AI thực (dùng chung trong phiên làm việc)..."
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Khóa API chỉ giữ trong bộ nhớ phiên hiện tại, không lưu vào trình duyệt hay máy chủ. Nếu chưa có khóa API, bạn vẫn có thể chọn Tiếp tục soạn thủ công.
            </p>
          </div>

          {showApiKeyGuide && (
            <div className="rounded-md border border-primary-200 bg-primary-50/60 p-3 text-xs text-slate-700">
              <div className="mb-1.5 flex items-center justify-between font-medium text-primary-950">
                <span>
                  Hướng dẫn lấy API key {providerKeyInfo.name}
                  {providerKeyInfo.freeBadge ? ` (${providerKeyInfo.freeBadge})` : ''}:
                </span>
                <button
                  type="button"
                  onClick={() => setShowApiKeyGuide(false)}
                  className="rounded p-0.5 text-slate-400 hover:text-slate-600"
                  aria-label="Đóng hướng dẫn"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <ol className="list-decimal space-y-1 pl-4 text-slate-600">
                {providerKeyInfo.steps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
              <div className="mt-2 flex justify-end border-t border-primary-200/60 pt-2">
                <a
                  href={providerKeyInfo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-primary-700 hover:underline"
                >
                  <span>Mở trang lấy API key {providerKeyInfo.shortName}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
