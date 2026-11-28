'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Download, ShieldCheck, Sliders, Sparkles, Trash2, Upload, User, X } from 'lucide-react';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import {
  DEPARTMENT_OPTIONS,
  SIGNER_ROLE_OPTIONS,
  VIETNAMESE_PROVINCE_OPTIONS,
} from '@/templates/administrative-catalogs';
import type { UserMemorySettings, WritingToneOption } from '@/memory/types';

type SettingsTab = 'profile' | 'style' | 'privacy' | 'app';

export interface UserSettingsModalProps {
  isOpen: boolean;
  isGuest: boolean;
  username: string;
  settings: UserMemorySettings;
  activeRuleProfile: string;
  aiProvider: string;
  aiModel: string;
  onClose: () => void;
  onSaveSettings: (next: UserMemorySettings) => Promise<void> | void;
  onRuleProfileChange: (profile: string) => void;
  onExportBackup?: () => Promise<void> | void;
  onImportBackup?: (backupJson: unknown) => Promise<void> | void;
  onWipePersonalData?: () => Promise<void> | void;
}

const TONE_OPTIONS: Array<{ value: WritingToneOption; label: string }> = [
  { value: 'formal', label: 'Hành chính trang trọng (mặc định NĐ 30)' },
  { value: 'concise', label: 'Ngắn gọn, súc tích' },
  { value: 'persuasive', label: 'Chặt chẽ, thuyết phục' },
  { value: 'internal_memo', label: 'Thông báo / trao đổi nội bộ' },
  { value: 'custom', label: 'Tùy chỉnh theo chỉ dẫn riêng' },
];

const RULE_PROFILES = ['NĐ 30/2020 TVCI', 'Tập đoàn TKV', 'Viện IEMM', 'Văn bản Đảng'];

export function UserSettingsModal({
  isOpen,
  isGuest,
  username,
  settings,
  activeRuleProfile,
  aiProvider,
  aiModel,
  onClose,
  onSaveSettings,
  onRuleProfileChange,
  onExportBackup,
  onImportBackup,
  onWipePersonalData,
}: UserSettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>('profile');
  const [draft, setDraft] = useState<UserMemorySettings>(settings);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraft(settings);
    setStatus('');
    setError('');
  }, [settings, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    dialogRef.current?.querySelector<HTMLElement>('button, input, select, textarea')?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus?.();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setStatus('');
    try {
      await onSaveSettings(draft);
      setStatus(isGuest ? 'Đã lưu thiết lập vào trình duyệt này.' : 'Đã lưu hồ sơ và thiết lập cá nhân.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu thiết lập.');
    } finally {
      setSaving(false);
    }
  };

  const handleBackupFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !onImportBackup) return;
    setError('');
    setStatus('');
    try {
      const parsed = JSON.parse(await file.text()) as unknown;
      await onImportBackup(parsed);
      setStatus('Đã khôi phục dữ liệu cá nhân từ tệp sao lưu.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tệp sao lưu không hợp lệ.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-0 sm:p-4 backdrop-blur-xs">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-settings-title"
        className="flex h-full w-full flex-col bg-white shadow-2xl sm:h-auto sm:max-h-[90dvh] sm:max-w-3xl sm:rounded-2xl sm:border sm:border-slate-200 overflow-hidden"
      >
        <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3 sm:px-6">
          <div>
            <h2 id="user-settings-title" className="text-base font-semibold text-slate-900">
              Cài đặt &amp; Bộ nhớ cá nhân
            </h2>
            <p className="text-xs text-slate-500">
              {isGuest ? 'Chế độ Khách (lưu cục bộ trên thiết bị)' : `Tài khoản: ${username}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cài đặt"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="grid grid-cols-2 gap-1 border-b border-slate-200 bg-slate-50 px-4 py-2 sm:flex sm:gap-2 sm:px-6" role="tablist">
          {[
            { id: 'profile' as const, label: 'Hồ sơ cá nhân', Icon: User },
            { id: 'style' as const, label: 'Phong cách viết', Icon: Sparkles },
            { id: 'privacy' as const, label: 'Quyền riêng tư & Dữ liệu', Icon: ShieldCheck },
            { id: 'app' as const, label: 'Cài đặt ứng dụng', Icon: Sliders },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                tab === id
                  ? 'bg-white text-indigo-700 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-sm">
          {tab === 'profile' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-slate-700">
                Họ và tên người soạn / ký mặc định
                <input
                  type="text"
                  value={draft.profile.fullName}
                  onChange={(e) => setDraft({ ...draft, profile: { ...draft.profile, fullName: e.target.value } })}
                  placeholder="Ví dụ: TS. Nguyễn Văn A"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-primary-500 focus:outline-none"
                />
              </label>

              <div className="text-xs font-semibold text-slate-700">
                <SearchableSelect
                  id="settings-profile-jobtitle"
                  label="Chức vụ / chức danh"
                  value={draft.profile.jobTitle}
                  options={SIGNER_ROLE_OPTIONS}
                  allowCustomValue
                  onChange={(value) => setDraft({ ...draft, profile: { ...draft.profile, jobTitle: value } })}
                />
              </div>

              <div className="text-xs font-semibold text-slate-700">
                <SearchableSelect
                  id="settings-profile-department"
                  label="Phòng ban / Đơn vị công tác"
                  value={draft.profile.department}
                  options={DEPARTMENT_OPTIONS}
                  allowCustomValue
                  onChange={(value) => setDraft({ ...draft, profile: { ...draft.profile, department: value } })}
                />
              </div>

              <label className="block text-xs font-semibold text-slate-700">
                Khối cơ quan mặc định
                <select
                  value={draft.profile.organization}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      profile: {
                        ...draft.profile,
                        organization: e.target.value as UserMemorySettings['profile']['organization'],
                      },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-primary-500 focus:outline-none"
                >
                  <option value="">Không cố định</option>
                  <option value="TVCI">TVCI</option>
                  <option value="IEMM">IEMM</option>
                  <option value="TKV">TKV</option>
                  <option value="DANG">Văn bản Đảng</option>
                </select>
              </label>

              <div className="text-xs font-semibold text-slate-700">
                <SearchableSelect
                  id="settings-profile-location"
                  label="Địa danh ban hành mặc định"
                  value={draft.profile.defaultLocation}
                  options={VIETNAMESE_PROVINCE_OPTIONS}
                  allowCustomValue
                  onChange={(value) => setDraft({ ...draft, profile: { ...draft.profile, defaultLocation: value } })}
                />
              </div>

              <label className="block text-xs font-semibold text-slate-700">
                Ký hiệu văn bản thường dùng
                <input
                  type="text"
                  value={draft.profile.defaultSymbolPrefix}
                  onChange={(e) =>
                    setDraft({ ...draft, profile: { ...draft.profile, defaultSymbolPrefix: e.target.value } })
                  }
                  placeholder="Ví dụ: TVCI-VP hoặc VCNM-KH"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-primary-500 focus:outline-none"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-700 sm:col-span-2">
                Nơi nhận thường dùng (mỗi dòng một nơi nhận)
                <textarea
                  rows={3}
                  value={draft.profile.commonRecipients.join('\n')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      profile: {
                        ...draft.profile,
                        commonRecipients: e.target.value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean),
                      },
                    })
                  }
                  placeholder="- Ban Giám đốc;&#10;- Lưu: VT."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-primary-500 focus:outline-none"
                />
              </label>
            </div>
          )}

          {tab === 'style' && (
            <div className="space-y-4">
              <label className="block text-xs font-semibold text-slate-700">
                Giọng văn &amp; phong cách mặc định
                <select
                  value={draft.writingStyle.defaultTone}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      writingStyle: {
                        ...draft.writingStyle,
                        defaultTone: e.target.value as WritingToneOption,
                      },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-primary-500 focus:outline-none"
                >
                  {TONE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold text-slate-700">
                Hướng dẫn cách diễn đạt ưu tiên
                <textarea
                  rows={3}
                  value={draft.writingStyle.customInstruction}
                  onChange={(e) =>
                    setDraft({ ...draft, writingStyle: { ...draft.writingStyle, customInstruction: e.target.value } })
                  }
                  placeholder="Ví dụ: Luôn nêu rõ mốc thời gian, hạn chế câu ghép quá dài..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-primary-500 focus:outline-none"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-700">
                Ghi chú cách trình bày
                <textarea
                  rows={2}
                  value={draft.writingStyle.presentationNotes}
                  onChange={(e) =>
                    setDraft({ ...draft, writingStyle: { ...draft.writingStyle, presentationNotes: e.target.value } })
                  }
                  placeholder="Ví dụ: Ưu tiên gạch đầu dòng đối với danh sách thiết bị kiểm định."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-primary-500 focus:outline-none"
                />
              </label>
            </div>
          )}

          {tab === 'privacy' && (
            <div className="space-y-4">
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Ngữ cảnh bộ nhớ khi dùng AI
                </h3>
                <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.preferences.useProfileInAi}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        preferences: { ...draft.preferences, useProfileInAi: e.target.checked },
                      })
                    }
                    className="mt-0.5"
                  />
                  <span>
                    <strong>Tham khảo hồ sơ cá nhân khi soạn AI</strong> — Chỉ đưa chức danh, đơn vị và ghi chú trình bày; không ghi đè yêu cầu trực tiếp hoặc thể thức NĐ 30.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.preferences.useKnowledgeInAi}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        preferences: { ...draft.preferences, useKnowledgeInAi: e.target.checked },
                      })
                    }
                    className="mt-0.5"
                  />
                  <span>
                    <strong>Tham khảo tri thức cá nhân liên quan</strong> — Hệ thống chỉ chọn tối đa 3 mục liên quan trực tiếp nhất, không đưa toàn bộ kho vào prompt.
                  </span>
                </label>
              </div>

              {!isGuest && (
                <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Sao lưu &amp; Khôi phục dữ liệu cá nhân (JSON)
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {onExportBackup && (
                      <button
                        type="button"
                        onClick={() => void onExportBackup()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Xuất bản sao lưu JSON
                      </button>
                    )}
                    {onImportBackup && (
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-800 hover:bg-indigo-100">
                        <Upload className="h-3.5 w-3.5" />
                        Nhập từ tệp sao lưu JSON
                        <input type="file" accept=".json,application/json" onChange={(e) => void handleBackupFile(e)} className="sr-only" />
                      </label>
                    )}
                  </div>
                </div>
              )}

              {onWipePersonalData && (
                <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/50 p-4">
                  <p className="text-xs text-slate-700">
                    {isGuest
                      ? 'Xóa sạch bản nháp cục bộ, thiết lập cá nhân và dữ liệu khôi phục trên trình duyệt này.'
                      : 'Xóa toàn bộ hồ sơ, văn bản đã lưu, tri thức, tham chiếu và từ điển của tài khoản.'}
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = window.confirm(
                        isGuest
                          ? 'Xóa toàn bộ bản nháp và dữ liệu cục bộ trên trình duyệt này?'
                          : 'Xóa toàn bộ dữ liệu cá nhân của tài khoản? Hành động này không thể hoàn tác.'
                      );
                      if (!ok) return;
                      await onWipePersonalData();
                      setStatus('Đã xóa dữ liệu theo yêu cầu.');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-800 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {isGuest ? 'Xóa bản nháp & dữ liệu cục bộ' : 'Xóa toàn bộ dữ liệu cá nhân'}
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'app' && (
            <div className="space-y-4">
              <label className="block text-xs font-semibold text-slate-700">
                Bộ quy chuẩn thể thức mặc định
                <select
                  value={activeRuleProfile}
                  onChange={(e) => {
                    onRuleProfileChange(e.target.value);
                    setDraft({
                      ...draft,
                      preferences: { ...draft.preferences, defaultRuleProfile: e.target.value },
                    });
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-primary-500 focus:outline-none"
                >
                  {RULE_PROFILES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </label>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-1">
                <p className="font-semibold text-slate-800">Nhà cung cấp AI đang chọn (chỉ giữ khóa API trong bộ nhớ phiên)</p>
                <p className="text-slate-600">
                  Provider: <strong>{aiProvider}</strong> · Model: <strong>{aiModel || 'Mặc định'}</strong>
                </p>
                <p className="text-[11px] text-slate-500">
                  Ứng dụng không lưu khóa API vào localStorage hoặc cơ sở dữ liệu máy chủ.
                </p>
              </div>

              {!isGuest && (
                <div className="text-xs">
                  <a href="/account" className="font-semibold text-indigo-700 hover:underline">
                    Mở trang quản lý tài khoản, mật khẩu &amp; mã khôi phục →
                  </a>
                </div>
              )}
            </div>
          )}

          {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
          {status && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{status}</p>}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Đang lưu...' : 'Lưu cài đặt'}
          </button>
        </footer>
      </div>
    </div>
  );
}
