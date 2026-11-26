'use client';

import { useSyncExternalStore } from 'react';
import { getDefaultModelForProvider, type RealAiProviderName } from './drafting-wizard';

export interface DiscoveredModelsEntry {
  models: string[];
  recommended: string;
}

export interface AiRuntimeConfigState {
  provider: RealAiProviderName;
  model: string;
  apiKey: string;
  discoveredModels: Partial<Record<RealAiProviderName, DiscoveredModelsEntry>>;
}

const listeners = new Set<() => void>();

function loadSavedProvider(): RealAiProviderName {
  try {
    if (typeof window === 'undefined') return 'openai';
    window.localStorage.removeItem('tvci_ai_key');
    const saved = window.localStorage.getItem('tvci_ai_provider');
    return saved === 'gemini' ? 'gemini' : 'openai';
  } catch {
    return 'openai';
  }
}

function loadSavedModel(provider: RealAiProviderName): string {
  try {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(`tvci_ai_model_${provider}`);
      if (saved && saved.trim()) return saved.trim();
    }
  } catch {
    // ignore storage access errors
  }
  return getDefaultModelForProvider(provider);
}

function createInitialState(): AiRuntimeConfigState {
  const provider = loadSavedProvider();
  return {
    provider,
    model: loadSavedModel(provider),
    apiKey: '',
    discoveredModels: {},
  };
}

let state: AiRuntimeConfigState = createInitialState();
let hydratedFromStorage = false;

function ensureHydrated(): void {
  if (hydratedFromStorage || typeof window === 'undefined') return;
  hydratedFromStorage = true;
  const provider = loadSavedProvider();
  const model = loadSavedModel(provider);
  state = {
    ...state,
    provider,
    model: state.model || model,
  };
}

function emit(): void {
  for (const listener of listeners) listener();
}

export function isUsableAiApiKey(apiKey: string): boolean {
  const key = apiKey.trim().toLowerCase();
  return Boolean(key) && key !== 'mock' && !key.startsWith('sk-mock') && !key.startsWith('aizasymock');
}

export function getAiRuntimeConfig(): AiRuntimeConfigState {
  ensureHydrated();
  return state;
}

export function setAiRuntimeProvider(provider: RealAiProviderName): void {
  ensureHydrated();
  const nextModel = loadSavedModel(provider);
  state = {
    ...state,
    provider,
    model: nextModel,
  };
  try {
    if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
      window.localStorage.setItem('tvci_ai_provider', provider);
    }
  } catch {
    // ignore
  }
  emit();
}

export function setAiRuntimeModel(model: string): void {
  ensureHydrated();
  state = {
    ...state,
    model,
  };
  try {
    if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function' && model.trim()) {
      window.localStorage.setItem(`tvci_ai_model_${state.provider}`, model.trim());
    }
  } catch {
    // ignore
  }
  emit();
}

export function setAiRuntimeApiKey(apiKey: string): void {
  ensureHydrated();
  state = {
    ...state,
    apiKey,
  };
  emit();
}

export function setAiRuntimeDiscoveredModels(
  provider: RealAiProviderName,
  entry: DiscoveredModelsEntry
): void {
  state = {
    ...state,
    discoveredModels: {
      ...state.discoveredModels,
      [provider]: entry,
    },
  };
  emit();
}

export function resetAiRuntimeConfigForTests(): void {
  hydratedFromStorage = false;
  state = createInitialState();
  emit();
}

export function useAiRuntimeConfig(): AiRuntimeConfigState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getAiRuntimeConfig,
    getAiRuntimeConfig
  );
}
