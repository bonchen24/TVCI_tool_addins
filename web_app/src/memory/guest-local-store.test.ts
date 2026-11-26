import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAllGuestLocalData,
  deleteGuestLocalDraft,
  listGuestLocalDrafts,
  loadGuestMemorySettings,
  saveGuestLocalDraft,
  saveGuestMemorySettings,
} from './guest-local-store';

describe('guest-local-store', () => {
  beforeEach(() => {
    const backing = new Map<string, string>();
    const makeMockStorage = (): Storage => ({
      get length() { return backing.size; },
      clear: () => backing.clear(),
      getItem: (key) => backing.get(key) ?? null,
      key: (idx) => [...backing.keys()][idx] ?? null,
      removeItem: (key) => { backing.delete(key); },
      setItem: (key, val) => { backing.set(key, String(val)); },
    });
    vi.stubGlobal('window', {
      localStorage: makeMockStorage(),
      sessionStorage: makeMockStorage(),
    });
  });

  it('stores and loads guest profile & writing style without persisting tokens or API keys', () => {
    const next = saveGuestMemorySettings({
      profile: {
        fullName: 'Nguyễn Văn An',
        jobTitle: 'Chuyên viên',
        department: 'Phòng Kỹ thuật',
        organization: 'TVCI',
        defaultLocation: 'Hà Nội',
        defaultSymbolPrefix: 'TVCI-KT',
        commonRecipients: ['Ban Giám đốc'],
      },
      writingStyle: {
        defaultTone: 'formal',
        customInstruction: 'Ngắn gọn, mạch lạc',
        presentationNotes: '',
      },
      preferences: {
        useProfileInAi: true,
        useKnowledgeInAi: false,
        defaultRuleProfile: 'NĐ 30/2020 TVCI',
      },
    });

    expect(next.profile.fullName).toBe('Nguyễn Văn An');
    expect(loadGuestMemorySettings().writingStyle.customInstruction).toBe('Ngắn gọn, mạch lạc');
    expect(JSON.stringify(window.localStorage.getItem('tvci_guest_memory_settings_v1'))).not.toMatch(/apiKey|token/i);
  });

  it('saves, lists, deletes local drafts and wipes all guest local data on clearAllGuestLocalData', async () => {
    const saved = saveGuestLocalDraft({
      id: 'draft-1',
      title: 'Công văn kiểm định mẫu',
      content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Nội dung cục bộ' }] }] },
    });
    expect(saved.id).toBe('draft-1');
    expect(listGuestLocalDrafts()).toHaveLength(1);

    deleteGuestLocalDraft('draft-1');
    expect(listGuestLocalDrafts()).toHaveLength(0);

    saveGuestLocalDraft({
      id: 'draft-2',
      title: 'Bản nháp sẽ bị xóa',
      content: { type: 'doc', content: [] },
    });
    saveGuestMemorySettings({
      profile: {
        fullName: 'Khách',
        jobTitle: '',
        department: '',
        organization: 'TVCI',
        defaultLocation: '',
        defaultSymbolPrefix: '',
        commonRecipients: [],
      },
    });
    window.sessionStorage.setItem('tvci_ai_drafting_wizard_session_v2', '{"draft":"x"}');

    await clearAllGuestLocalData();
    expect(listGuestLocalDrafts()).toHaveLength(0);
    expect(loadGuestMemorySettings().profile.fullName).toBe('');
    expect(window.sessionStorage.getItem('tvci_ai_drafting_wizard_session_v2')).toBeNull();
  });
});
