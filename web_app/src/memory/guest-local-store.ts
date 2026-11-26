import {
  createDefaultUserMemorySettings,
  type UserMemorySettings,
} from './types';

const GUEST_SETTINGS_KEY = 'tvci_guest_memory_settings_v1';
const GUEST_DRAFTS_KEY = 'tvci_guest_local_drafts_v1';
const TEMPLATE_DRAFT_KEY = 'tvci_template_form_draft_v1';
const AI_PREFS_KEY = 'tvci_ai_runtime_prefs';
const WIZARD_SESSION_KEY = 'tvci_ai_drafting_wizard_session_v2';
const RECOVERY_DB_NAME = 'tvci-editor-local-recovery';

const MAX_GUEST_DRAFTS = 15;
const MAX_GUEST_DRAFT_BYTES = 1_500_000;

export interface GuestLocalDraft {
  id: string;
  title: string;
  content: unknown;
  updatedAt: string;
}

function getLocalStorageSafe(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {}
  return null;
}

function getSessionStorageSafe(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) return window.sessionStorage;
  } catch {}
  return null;
}

export function loadGuestMemorySettings(): UserMemorySettings {
  const defaults = createDefaultUserMemorySettings();
  const storage = getLocalStorageSafe();
  if (!storage) return defaults;
  try {
    const raw = storage.getItem(GUEST_SETTINGS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<UserMemorySettings>;
    return {
      profile: { ...defaults.profile, ...(parsed.profile || {}) },
      writingStyle: { ...defaults.writingStyle, ...(parsed.writingStyle || {}) },
      preferences: { ...defaults.preferences, ...(parsed.preferences || {}) },
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : defaults.updatedAt,
    };
  } catch {
    return defaults;
  }
}

export function saveGuestMemorySettings(
  partial: Partial<{
    profile: Partial<UserMemorySettings['profile']>;
    writingStyle: Partial<UserMemorySettings['writingStyle']>;
    preferences: Partial<UserMemorySettings['preferences']>;
  }>
): UserMemorySettings {
  const current = loadGuestMemorySettings();
  const next: UserMemorySettings = {
    profile: { ...current.profile, ...(partial.profile || {}) },
    writingStyle: { ...current.writingStyle, ...(partial.writingStyle || {}) },
    preferences: { ...current.preferences, ...(partial.preferences || {}) },
    updatedAt: new Date().toISOString(),
  };
  const storage = getLocalStorageSafe();
  if (storage) {
    try {
      storage.setItem(GUEST_SETTINGS_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export function listGuestLocalDrafts(): GuestLocalDraft[] {
  const storage = getLocalStorageSafe();
  if (!storage) return [];
  try {
    const raw = storage.getItem(GUEST_DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is GuestLocalDraft =>
        Boolean(item && typeof item === 'object' && typeof (item as GuestLocalDraft).id === 'string')
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

export function saveGuestLocalDraft(input: {
  id?: string;
  title: string;
  content: unknown;
}): GuestLocalDraft {
  const storage = getLocalStorageSafe();
  const id = input.id || `guest-draft-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const entry: GuestLocalDraft = {
    id,
    title: input.title.trim().slice(0, 120) || 'Bản nháp không tên',
    content: input.content,
    updatedAt: new Date().toISOString(),
  };

  if (new TextEncoder().encode(JSON.stringify(entry)).byteLength > MAX_GUEST_DRAFT_BYTES) {
    throw new Error('Dung lượng bản nháp vượt quá giới hạn lưu trữ trình duyệt (1,5 MB). Hãy xuất ra tệp DOCX.');
  }

  const existing = listGuestLocalDrafts().filter((d) => d.id !== id);
  const nextList = [entry, ...existing].slice(0, MAX_GUEST_DRAFTS);

  if (storage) {
    try {
      storage.setItem(GUEST_DRAFTS_KEY, JSON.stringify(nextList));
    } catch {
      throw new Error('Bộ nhớ trình duyệt đã đầy. Hãy xóa bớt bản nháp cũ hoặc xuất tệp DOCX.');
    }
  }
  return entry;
}

export function deleteGuestLocalDraft(id: string): void {
  const storage = getLocalStorageSafe();
  if (!storage) return;
  try {
    const nextList = listGuestLocalDrafts().filter((d) => d.id !== id);
    storage.setItem(GUEST_DRAFTS_KEY, JSON.stringify(nextList));
  } catch {}
}

export async function clearAllGuestLocalData(): Promise<void> {
  const local = getLocalStorageSafe();
  if (local) {
    try {
      local.removeItem(GUEST_SETTINGS_KEY);
      local.removeItem(GUEST_DRAFTS_KEY);
      local.removeItem(AI_PREFS_KEY);
    } catch {}
  }
  const session = getSessionStorageSafe();
  if (session) {
    try {
      session.removeItem(TEMPLATE_DRAFT_KEY);
      session.removeItem(WIZARD_SESSION_KEY);
    } catch {}
  }

  try {
    if (typeof globalThis.indexedDB !== 'undefined' && typeof globalThis.indexedDB.deleteDatabase === 'function') {
      await new Promise<void>((resolve) => {
        const req = globalThis.indexedDB.deleteDatabase(RECOVERY_DB_NAME);
        req.onsuccess = () => resolve();
        req.onerror = () => resolve();
        req.onblocked = () => resolve();
      });
    }
  } catch {}
}
