'use client';

import React, { useMemo, useState } from 'react';
import { Check, FilterX, Search, X } from 'lucide-react';
import { searchTemplates } from '@/templates/catalog';
import type { TemplateCategory, TemplateOrganization } from '@/templates/types';

const ORG_FILTERS: Array<{ id: TemplateOrganization | 'all'; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'TVCI', label: 'TVCI' },
  { id: 'IEMM', label: 'IEMM' },
  { id: 'TKV', label: 'TKV' },
  { id: 'DANG', label: 'Đảng' },
];

const CATEGORY_FILTERS: Array<{ id: TemplateCategory | 'all'; label: string }> = [
  { id: 'all', label: 'Tất cả loại văn bản' },
  { id: 'cong_van', label: 'Công văn' },
  { id: 'quyet_dinh', label: 'Quyết định' },
  { id: 'to_trinh', label: 'Tờ trình' },
  { id: 'thong_bao', label: 'Thông báo' },
  { id: 'bieu_mau_noi_bo', label: 'Báo cáo / Biên bản / Kế hoạch' },
];

export interface TemplateSelectionStepProps {
  selectedTemplateId: string;
  onSelectTemplate: (templateId: string) => void;
}

export function TemplateSelectionStep({
  selectedTemplateId,
  onSelectTemplate,
}: TemplateSelectionStepProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [orgFilter, setOrgFilter] = useState<TemplateOrganization | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<TemplateCategory | 'all'>('all');

  const filteredTemplates = useMemo(
    () => searchTemplates(searchQuery, { organization: orgFilter, category: categoryFilter }),
    [searchQuery, orgFilter, categoryFilter]
  );

  const hasActiveFilter = Boolean(searchQuery.trim() || orgFilter !== 'all' || categoryFilter !== 'all');

  const resetFilters = () => {
    setSearchQuery('');
    setOrgFilter('all');
    setCategoryFilter('all');
  };

  return (
    <section aria-labelledby="wizard-step-1" className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 shrink-0">
        <div>
          <h3 id="wizard-step-1" tabIndex={-1} className="text-sm font-semibold text-slate-900 focus:outline-none sm:text-base">
            Chọn biểu mẫu chính thức
          </h3>
          <p className="text-xs text-slate-600">
            Chỉ hiển thị các mẫu DOCX/A4 đã được kiểm chứng. Biểu mẫu TVCI được ưu tiên đầu danh sách.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500">
          {filteredTemplates.length} biểu mẫu
        </span>
      </div>

      {/* Unified Search & Filter Bar */}
      <div className="shrink-0 space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lọc theo đơn vị">
            {ORG_FILTERS.map((org) => {
              const active = orgFilter === org.id;
              return (
                <button
                  key={org.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setOrgFilter(org.id)}
                  className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:min-h-8 ${
                    active
                      ? 'bg-primary-600 text-white shadow-2xs'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {org.label}
                </button>
              );
            })}
          </div>

          {hasActiveFilter && filteredTemplates.length > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-md px-2.5 text-xs font-medium text-primary-700 hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:min-h-8"
            >
              <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
              Xóa bộ lọc
            </button>
          )}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-[1fr_14.5rem]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              data-initial-focus="true"
              type="search"
              aria-label="Tìm kiếm biểu mẫu"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên hoặc loại văn bản (có dấu hoặc không dấu)..."
              className="h-10 w-full rounded-md border border-slate-300 bg-white pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Xóa từ khóa tìm kiếm"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <select
            aria-label="Lọc theo loại văn bản"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as TemplateCategory | 'all')}
            className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            {CATEGORY_FILTERS.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Single Unified Template List */}
      <div className="min-h-0 flex-1 overflow-y-auto pb-4 pr-1">
        {filteredTemplates.length === 0 ? (
          <div className="flex h-full min-h-[12rem] flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/40 p-6 text-center">
            <p className="text-sm font-medium text-slate-800">
              Không tìm thấy biểu mẫu phù hợp với điều kiện lọc hiện tại.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Thử đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc đơn vị và loại văn bản.
            </p>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
                Xóa bộ lọc
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTemplates.map((template) => {
              const isSelected = selectedTemplateId === template.id;
              return (
                <button
                  key={template.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectTemplate(template.id)}
                  className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                    isSelected
                      ? 'border-primary-600 bg-primary-50/50 ring-1 ring-primary-600'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                  }`}
                >
                  <div className="mb-1.5 flex w-full items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-slate-600">
                      {template.organization === 'DANG' ? 'Đảng' : template.organization} · {template.vietnameseCategory}
                    </span>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 rounded bg-primary-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        <Check className="h-3 w-3" aria-hidden="true" />
                        Đang chọn
                      </span>
                    )}
                  </div>
                  <span className="text-sm font-semibold text-slate-900">
                    {template.name}
                  </span>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {template.description}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
