'use client';

import { useEffect, useState, type ChangeEvent } from 'react';
import { FolderOpen, Loader2, Search, Trash2, Upload, BookOpen, Sparkles } from 'lucide-react';
import type { MemoryCategory, ResourceEntry } from '@/memory/types';
import {
  deleteGuestLocalDraft,
  listGuestLocalDrafts,
  saveGuestLocalDraft,
  type GuestLocalDraft,
} from '@/memory/guest-local-store';
import { importMemoryUploadFile } from '@/utils/file-import';
import { searchVietnamese } from '@/utils/vietnamese-search';

type ListedResource = Pick<ResourceEntry, 'fileId' | 'title' | 'category' | 'createdAt' | 'updatedAt' | 'tags' | 'sourceFormat'>;

const TABS: Array<{ id: MemoryCategory; label: string }> = [
  { id: 'documents', label: 'Văn bản đã lưu' },
  { id: 'templates', label: 'Văn bản cá nhân' },
  { id: 'references', label: 'Tham chiếu' },
  { id: 'knowledge', label: 'Tri thức' },
];

function formatViDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export interface PersonalLibraryPanelProps {
  isGuest?: boolean;
  currentDocument?: { title: string; content: unknown };
  onOpenDocument?: (document: ResourceEntry) => void;
  onApplyTemplate?: (template: ResourceEntry) => void;
  onOpenCommonTemplates?: () => void;
  onClearGuestData?: () => Promise<void> | void;
  selectedContextItems?: ResourceEntry[];
  onSelectedContextItemsChange?: (items: ResourceEntry[]) => void;
  useKnowledgeInAi?: boolean;
  onToggleKnowledgeInAi?: (enabled: boolean) => void;
}

export function PersonalLibraryPanel({
  isGuest = false,
  currentDocument,
  onOpenDocument,
  onApplyTemplate,
  onOpenCommonTemplates,
  onClearGuestData,
  selectedContextItems = [],
  onSelectedContextItemsChange,
  useKnowledgeInAi = true,
  onToggleKnowledgeInAi,
}: PersonalLibraryPanelProps) {
  const [tab, setTab] = useState<MemoryCategory>('documents');
  const [resources, setResources] = useState<ListedResource[]>([]);
  const [guestDrafts, setGuestDrafts] = useState<GuestLocalDraft[]>([]);
  const [search, setSearch] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [sourceFormat, setSourceFormat] = useState<'editor' | 'docx' | 'pdf' | 'text' | 'json'>('editor');
  const [editingResourceId, setEditingResourceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function refreshList(nextTab = tab, query = search) {
    if (isGuest) {
      setGuestDrafts(listGuestLocalDrafts());
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/memory/resources/${nextTab}?search=${encodeURIComponent(query)}`);
      const result = await response.json();
      if (response.ok) {
        setResources(result.resources || []);
      } else {
        setError(result.error || 'Không thể tải danh sách từ thư viện cá nhân.');
      }
    } catch {
      setError('Không thể kết nối máy chủ thư viện.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setResources([]);
    setError('');
    void refreshList(tab, search);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, isGuest]);

  async function handleSaveResource() {
    setError('');
    setMessage('');

    if (isGuest) {
      if (!currentDocument) return;
      try {
        saveGuestLocalDraft({
          title: title.trim() || currentDocument.title || 'Bản nháp thiết bị',
          content: currentDocument.content,
        });
        setTitle('');
        setGuestDrafts(listGuestLocalDrafts());
        setMessage('Đã lưu bản nháp vào bộ nhớ thiết bị này.');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không thể lưu bản nháp cục bộ.');
      }
      return;
    }

    setSaving(true);
    try {
      let resourceContent: unknown =
        tab === 'documents'
          ? currentDocument?.content
          : tab === 'templates' && currentDocument && !editingResourceId && !content.trim()
            ? currentDocument.content
            : content;

      if (tab === 'templates' && typeof resourceContent === 'string') {
        try {
          resourceContent = JSON.parse(resourceContent);
        } catch {
          setError('Nội dung mẫu phải là cấu trúc JSON hợp lệ hoặc tải lên từ tệp DOCX.');
          return;
        }
      }

      const requestBody =
        tab === 'documents'
          ? { title: title.trim() || currentDocument?.title || 'Văn bản không tên', content: currentDocument?.content, sourceFormat }
          : tab === 'templates' && !editingResourceId && !content.trim() && currentDocument
            ? { title: title.trim() || currentDocument.title, content: resourceContent, sourceFormat }
            : {
                title: title.trim(),
                content: resourceContent,
                sourceFormat,
                ...(tags.trim()
                  ? { tags: tags.split(',').map((t) => t.trim()).filter(Boolean) }
                  : {}),
              };

      const response = await fetch(
        `/api/memory/resources/${tab}${editingResourceId ? `/${editingResourceId}` : ''}`,
        {
          method: editingResourceId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
        }
      );
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || 'Không thể lưu mục này.');
        return;
      }

      setMessage('Đã lưu vào thư viện cá nhân.');
      setTitle('');
      setContent('');
      setTags('');
      setSourceFormat('editor');
      setEditingResourceId(null);
      await refreshList(tab, search);
    } finally {
      setSaving(false);
    }
  }

  async function openResource(resource: ListedResource) {
    setError('');
    try {
      const response = await fetch(`/api/memory/resources/${tab}/${resource.fileId}`);
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || 'Không thể mở mục đã chọn.');
        return;
      }
      if (tab === 'documents') onOpenDocument?.(result.resource);
      if (tab === 'templates') onApplyTemplate?.(result.resource);
      if (tab === 'knowledge' || tab === 'references') {
        setEditingResourceId(result.resource.fileId);
        setTitle(result.resource.title);
        setContent(
          typeof result.resource.content === 'string'
            ? result.resource.content
            : JSON.stringify(result.resource.content, null, 2)
        );
        setTags((result.resource.tags || []).join(', '));
      }
    } catch {
      setError('Không thể đọc dữ liệu mục đã chọn.');
    }
  }

  async function editResource(resource: ListedResource) {
    setError('');
    try {
      const response = await fetch(`/api/memory/resources/${tab}/${resource.fileId}`);
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || 'Không thể mở mục đã chọn.');
        return;
      }
      setEditingResourceId(resource.fileId);
      setTitle(result.resource.title);
      setContent(
        typeof result.resource.content === 'string'
          ? result.resource.content
          : JSON.stringify(result.resource.content, null, 2)
      );
      setTags((result.resource.tags || []).join(', '));
    } catch {
      setError('Không thể tải chi tiết mục để chỉnh sửa.');
    }
  }

  async function renameResource(resource: ListedResource) {
    const nextTitle = window.prompt('Nhập tên mới', resource.title)?.trim();
    if (!nextTitle) return;
    const response = await fetch(`/api/memory/resources/${tab}/${resource.fileId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: nextTitle }),
    });
    const result = await response.json();
    if (!response.ok) {
      setError(result.error || 'Không thể đổi tên mục.');
      return;
    }
    await refreshList(tab, search);
  }

  async function deleteResource(resource: ListedResource) {
    if (!window.confirm(`Xóa "${resource.title}" khỏi thư viện cá nhân?`)) return;
    const response = await fetch(`/api/memory/resources/${tab}/${resource.fileId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmed: true }),
    });
    const result = await response.json();
    if (!response.ok) {
      setError(result.error || 'Không thể xóa mục.');
      return;
    }
    setResources((items) => items.filter((item) => item.fileId !== resource.fileId));
    onSelectedContextItemsChange?.(selectedContextItems.filter((item) => item.fileId !== resource.fileId));
    if (editingResourceId === resource.fileId) {
      setEditingResourceId(null);
      setTitle('');
      setContent('');
      setTags('');
    }
  }

  async function toggleContext(resource: ListedResource, checked: boolean) {
    setError('');
    if (!checked) {
      onSelectedContextItemsChange?.(selectedContextItems.filter((item) => item.fileId !== resource.fileId));
      return;
    }
    const response = await fetch(`/api/memory/resources/${resource.category}/${resource.fileId}`);
    const result = await response.json();
    if (!response.ok) {
      setError(result.error || 'Không thể đọc nội dung tài liệu tham chiếu.');
      return;
    }
    const next = [
      ...selectedContextItems.filter((item) => item.fileId !== resource.fileId),
      result.resource as ResourceEntry,
    ];
    onSelectedContextItemsChange?.(next);
  }

  async function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setMessage('');
    try {
      const imported = await importMemoryUploadFile(file, tab);
      setTitle(imported.title);
      setSourceFormat(imported.sourceFormat);
      setContent(
        typeof imported.content === 'string'
          ? imported.content
          : JSON.stringify(imported.content, null, 2)
      );
      setMessage(
        imported.warning || `Đã đọc tệp "${file.name}". Kiểm tra nội dung rồi bấm Lưu để hoàn tất.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đọc tệp tải lên.');
    }
  }

  const filteredGuestDrafts = search.trim()
    ? guestDrafts.filter((draft) => searchVietnamese(search, draft.title))
    : guestDrafts;

  const filteredResources = search.trim()
    ? resources.filter(
        (res) =>
          searchVietnamese(search, res.title) ||
          (res.tags ?? []).some((tag) => searchVietnamese(search, tag))
      )
    : resources;

  if (isGuest) {
    return (
      <section data-testid="personal-library-panel" className="space-y-3 text-xs" aria-label="Thư viện và lưu trữ thiết bị">
        {onOpenCommonTemplates && (
          <button
            type="button"
            onClick={onOpenCommonTemplates}
            className="flex w-full items-center justify-between rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2 font-semibold text-indigo-800 hover:bg-indigo-100/70 transition cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5" />
              Mở Biểu mẫu chung (20 mẫu chuẩn)
            </span>
            <span>→</span>
          </button>
        )}

        <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
          <p className="font-semibold text-amber-950">Chế độ Khách · Lưu trên thiết bị</p>
          <p className="text-[11px] leading-relaxed text-amber-900">
            Bạn có thể soạn thảo, dùng AI và xuất DOCX ngay không cần đăng nhập. Dữ liệu chỉ lưu cục bộ trên trình duyệt này và có thể mất khi xóa dữ liệu trình duyệt.
          </p>
        </div>

        {currentDocument && (
          <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
            <label className="block text-[11px] font-semibold text-slate-700">
              Tên bản nháp lưu trên máy
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={currentDocument.title || 'Nhập tên bản nháp...'}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-primary-500 focus:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => void handleSaveResource()}
              className="w-full rounded-lg bg-primary-600 px-3 py-2 text-xs font-semibold text-white hover:bg-primary-700 transition cursor-pointer"
            >
              Lưu bản nháp trên thiết bị
            </button>
          </div>
        )}

        <div className="relative">
          <Search className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            aria-label="Tìm bản nháp cục bộ"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm bản nháp trên máy (có/không dấu)..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs focus:border-primary-500 focus:outline-none"
          />
        </div>

        {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
        {message && <p role="status" className="text-xs text-emerald-700">{message}</p>}

        {filteredGuestDrafts.length > 0 ? (
          <ul className="space-y-2">
            {filteredGuestDrafts.map((draft) => (
              <li key={draft.id} className="rounded-lg border border-slate-200 bg-white p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <strong className="block truncate text-xs text-slate-800">{draft.title}</strong>
                    <span className="text-[10px] text-slate-500">{formatViDate(draft.updatedAt)}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenDocument?.({
                          fileId: draft.id,
                          category: 'documents',
                          title: draft.title,
                          createdAt: draft.updatedAt,
                          updatedAt: draft.updatedAt,
                          schemaVersion: 1,
                          content: draft.content,
                        })
                      }
                      className="text-xs font-semibold text-indigo-700 hover:underline"
                    >
                      Mở
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!window.confirm(`Xóa bản nháp "${draft.title}" khỏi thiết bị?`)) return;
                        deleteGuestLocalDraft(draft.id);
                        setGuestDrafts(listGuestLocalDrafts());
                      }}
                      className="text-xs text-rose-700 hover:underline"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-3 text-center text-xs text-slate-400">Chưa có bản nháp nào được lưu thủ công trên máy.</p>
        )}

        <div className="space-y-2 border-t border-slate-200 pt-2.5">
          {onClearGuestData && (
            <button
              type="button"
              onClick={async () => {
                if (!window.confirm('Xóa toàn bộ bản nháp cục bộ, thiết lập tạm và phiên khôi phục trên trình duyệt này?')) return;
                await onClearGuestData();
                setGuestDrafts([]);
                setMessage('Đã xóa sạch dữ liệu cục bộ trên thiết bị.');
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 transition cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Xóa bản nháp &amp; dữ liệu cục bộ
            </button>
          )}
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>Cần đồng bộ nhiều thiết bị?</span>
            <span className="flex gap-2">
              <a href="/login" className="font-semibold text-indigo-700 hover:underline">Đăng nhập</a>
              <a href="/register" className="font-semibold text-indigo-700 hover:underline">Tạo tài khoản</a>
            </span>
          </div>
        </div>
      </section>
    );
  }

  const saveLabel =
    tab === 'knowledge'
      ? 'Lưu vào Tri thức'
      : tab === 'references'
        ? 'Thêm vào Tham chiếu'
        : tab === 'templates'
          ? 'Lưu mẫu cá nhân'
          : 'Lưu văn bản hiện tại';

  return (
    <section data-testid="personal-library-panel" className="space-y-3 text-xs" aria-label="Thư viện và bộ nhớ cá nhân">
      {onOpenCommonTemplates && (
        <button
          type="button"
          onClick={onOpenCommonTemplates}
          className="flex w-full items-center justify-between rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2 font-semibold text-indigo-800 hover:bg-indigo-100/70 transition cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5" />
            Biểu mẫu chung hệ thống
          </span>
          <span>Mở →</span>
        </button>
      )}

      <div role="tablist" aria-label="Danh mục thư viện cá nhân" className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => {
              setTab(item.id);
              setEditingResourceId(null);
              setTitle('');
              setContent('');
              setTags('');
              setMessage('');
              setError('');
            }}
            className={`rounded-md px-2 py-2 text-xs font-semibold transition cursor-pointer ${
              tab === item.id ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'knowledge' && (
        <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
          <p className="text-[11px] text-slate-600">
            Tri thức cá nhân chỉ lưu khi bạn chủ động bấm Lưu. Không tự động ghi nội dung trao đổi AI vào bộ nhớ lâu dài.
          </p>
          {onToggleKnowledgeInAi && (
            <label className="flex items-center gap-2 text-[11px] font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={useKnowledgeInAi}
                onChange={(e) => onToggleKnowledgeInAi(e.target.checked)}
              />
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              <span>Dùng tri thức phù hợp khi soạn thảo AI</span>
            </label>
          )}
        </div>
      )}

      {tab === 'references' && (
        <p className="text-[11px] text-slate-500">
          Hỗ trợ tải tệp <strong>.docx</strong>, <strong>.pdf</strong>, .txt, .md hoặc nhập văn bản trực tiếp (tối đa 5 MB).
        </p>
      )}

      {(tab === 'templates' || tab === 'references' || tab === 'knowledge' || tab === 'documents') && (
        <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-indigo-400 hover:text-indigo-700 transition">
          <Upload className="h-3.5 w-3.5" />
          <span>{tab === 'templates' ? 'Tải tệp DOCX lên thư viện mẫu' : 'Tải tệp DOCX / PDF / TXT lên'}</span>
          <input
            type="file"
            aria-label="Tải tệp lên thư viện"
            accept=".docx,.pdf,.txt,.md,.json,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
            onChange={(e) => void handleFileUpload(e)}
            className="sr-only"
          />
        </label>
      )}

      {(tab !== 'documents' || !currentDocument || content.trim()) && (
        <label className="block text-xs font-medium text-slate-700">
          {tab === 'knowledge' ? 'Tiêu đề tri thức' : tab === 'references' ? 'Tiêu đề tham chiếu' : 'Tên mục'}
          <input
            aria-label={tab === 'knowledge' ? 'Tiêu đề tri thức' : tab === 'references' ? 'Tiêu đề tham chiếu' : 'Tên mục'}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs focus:border-primary-500 focus:outline-none"
          />
        </label>
      )}

      {(tab === 'knowledge' || tab === 'references' || (tab === 'templates' && (Boolean(editingResourceId) || Boolean(content.trim())))) && (
        <label className="block text-xs font-medium text-slate-700">
          {tab === 'knowledge' ? 'Nội dung tri thức' : tab === 'references' ? 'Nội dung tham chiếu' : 'Nội dung mẫu cá nhân'}
          <textarea
            aria-label={tab === 'knowledge' ? 'Nội dung tri thức' : tab === 'references' ? 'Nội dung tham chiếu' : 'Nội dung mẫu cá nhân'}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            rows={4}
            className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs focus:border-primary-500 focus:outline-none"
          />
        </label>
      )}

      {(tab === 'knowledge' || tab === 'references') && (
        <label className="block text-xs font-medium text-slate-700">
          Thẻ phân loại (phân cách bởi dấu phẩy)
          <input
            value={tags}
            onChange={(event) => setTags(event.target.value)}
            placeholder="vd: công văn, kiểm định, NĐ30"
            className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-primary-500 focus:outline-none"
          />
        </label>
      )}

      {((tab === 'documents' && (currentDocument || (title.trim() && content.trim()))) ||
        (tab === 'templates' && (currentDocument || editingResourceId || (title.trim() && content.trim()))) ||
        ((tab === 'knowledge' || tab === 'references') && title.trim() && content.trim())) && (
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSaveResource()}
          className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer"
        >
          {saving
            ? 'Đang lưu...'
            : editingResourceId
              ? tab === 'templates'
                ? 'Cập nhật mẫu cá nhân'
                : tab === 'knowledge'
                  ? 'Cập nhật mục tri thức'
                  : 'Cập nhật tham chiếu'
              : saveLabel}
        </button>
      )}

      {editingResourceId && (
        <button
          type="button"
          onClick={() => {
            setEditingResourceId(null);
            setTitle('');
            setContent('');
            setTags('');
          }}
          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs hover:bg-slate-50"
        >
          Hủy chỉnh sửa
        </button>
      )}

      <div className="flex gap-1.5">
        <div className="relative flex-1 min-w-0">
          <Search className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            aria-label="Tìm trong danh mục"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm (có dấu / không dấu)..."
            className="w-full rounded-lg border border-slate-300 pl-8 pr-2 py-1.5 text-xs focus:border-primary-500 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => void refreshList(tab, search)}
          className="rounded-lg border border-slate-300 px-2.5 text-xs font-medium hover:bg-slate-50"
        >
          Tìm
        </button>
      </div>

      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs text-rose-700">{error}</p>}
      {message && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-xs text-emerald-700">{message}</p>}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-6 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Đang tải thư viện cá nhân...</span>
        </div>
      ) : filteredResources.length > 0 ? (
        <ul className="space-y-2">
          {filteredResources.map((resource) => (
            <li key={resource.fileId} className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <strong className="block break-words text-xs text-slate-800">{resource.title}</strong>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                    <span>{formatViDate(resource.updatedAt)}</span>
                    {resource.sourceFormat && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 uppercase font-medium">
                        {resource.sourceFormat}
                      </span>
                    )}
                    {(resource.tags || []).map((tag) => (
                      <span key={tag} className="rounded bg-indigo-50 px-1.5 py-0.5 text-indigo-700">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button type="button" onClick={() => void openResource(resource)} className="text-xs font-semibold text-indigo-700 hover:underline">
                    {tab === 'documents' ? 'Mở' : tab === 'templates' ? 'Dùng mẫu' : 'Xem'}
                  </button>
                  {tab !== 'documents' && (
                    <button type="button" onClick={() => void editResource(resource)} className="text-xs text-slate-600 hover:underline">
                      Sửa
                    </button>
                  )}
                  <button type="button" onClick={() => void renameResource(resource)} className="text-xs text-slate-600 hover:underline">
                    Đổi tên
                  </button>
                  <button type="button" onClick={() => void deleteResource(resource)} className="text-xs text-rose-700 hover:underline">
                    Xóa
                  </button>
                </div>
              </div>
              {(tab === 'knowledge' || tab === 'references') && (
                <label className="flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedContextItems.some((item) => item.fileId === resource.fileId)}
                    onChange={(event) => void toggleContext(resource, event.target.checked)}
                  />
                  <span>Chọn cho yêu cầu AI kế tiếp</span>
                </label>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-1.5 py-6 text-center text-xs text-slate-400">
          <FolderOpen className="h-5 w-5 text-slate-300" />
          <span>Chưa có mục nào trong danh mục này.</span>
        </div>
      )}
    </section>
  );
}
