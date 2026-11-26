'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { getCatalogOptionsForField } from '@/templates/administrative-catalogs';
import { getTemplateById } from '@/templates/catalog';
import { getFormSchema } from '@/templates/form-schema';
import { getPrimaryBodyFieldId } from '@/ai/drafting-wizard';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { VietnameseDatePicker } from '@/components/ui/VietnameseDatePicker';
import type { TemplateField } from '@/templates/types';
import { A4DocumentPreview } from './A4DocumentPreview';

export interface TemplateReviewStepProps {
  templateId: string;
  fields: Record<string, string>;
  body: string;
  onChangeField: (fieldId: string, value: string) => void;
}

const ISSUING_GROUP_IDS = new Set([
  'parentAgencyName',
  'CO_QUAN_CHU_QUAN',
  'agencyName',
  'CO_QUAN_BAN_HANH',
  'SO_KY_HIEU',
  'SO_VAN_BAN',
  'KY_HIEU',
  'place',
  'DIA_DANH',
  'NGAY_BAN_HANH',
  'NGAY_THANG',
]);

const SUBJECT_GROUP_IDS = new Set([
  'TRICH_YEU',
  'TEN_BIEN_BAN',
  'LY_DO',
  'KINH_GUI',
  'DOI_TUONG_NHAN',
  'KY_BAO_CAO',
]);

const SIGNING_GROUP_IDS = new Set([
  'signerRole',
  'CHUC_VU_NGUOI_KY',
  'NGUOI_KY',
  'HO_TEN_NGUOI_KY',
  'HO_TEN_CHU_TRI',
  'HO_TEN_THU_KY',
  'DAI_DIEN_BEN_A',
  'DAI_DIEN_BEN_B',
  'NOI_NHAN',
  'HO_TEN_NGUOI_CAM_KET',
  'DON_VI_CAM_KET',
  'HO_TEN_NGUOI_XAC_NHAN',
]);

export function TemplateReviewStep({
  templateId,
  fields,
  body,
  onChangeField,
}: TemplateReviewStepProps) {
  const [mobileTab, setMobileTab] = useState<'fields' | 'preview'>('fields');
  const template = templateId ? getTemplateById(templateId) : undefined;
  const schema = template ? getFormSchema(template.schemaId) : undefined;

  const visibleFields = useMemo(() => {
    if (!schema) return [];
    const primaryBodyFieldId = getPrimaryBodyFieldId(schema.id);
    const seen = new Set<string>();
    return schema.fields.filter((field) => {
      if (field.id === primaryBodyFieldId && schema.id !== 'giay_gioi_thieu') return false;
      if (seen.has(field.id)) return false;
      seen.add(field.id);
      return true;
    });
  }, [schema]);

  const groupedFields = useMemo(() => {
    const issuing: TemplateField[] = [];
    const subject: TemplateField[] = [];
    const specific: TemplateField[] = [];
    const signing: TemplateField[] = [];

    for (const field of visibleFields) {
      if (ISSUING_GROUP_IDS.has(field.id)) issuing.push(field);
      else if (SUBJECT_GROUP_IDS.has(field.id)) subject.push(field);
      else if (SIGNING_GROUP_IDS.has(field.id)) signing.push(field);
      else specific.push(field);
    }

    return [
      { id: 'issuing', title: 'Cơ quan ban hành, số hiệu & ngày tháng', items: issuing },
      { id: 'subject', title: 'Trích yếu & Đối tượng nhận', items: subject },
      { id: 'specific', title: 'Thông tin đặc thù của biểu mẫu', items: specific },
      { id: 'signing', title: 'Người ký & Nơi nhận', items: signing },
    ].filter((group) => group.items.length > 0);
  }, [visibleFields]);

  const missingRequiredFields = useMemo(
    () => visibleFields.filter((f) => f.required && !(fields[f.id] || '').trim()),
    [visibleFields, fields]
  );

  const placeValue =
    fields.DIA_DANH ||
    fields.place ||
    (template?.headerSetup.defaultLocation && template.headerSetup.defaultLocation !== '[Địa danh]'
      ? template.headerSetup.defaultLocation
      : 'Hà Nội');

  return (
    <section aria-labelledby="wizard-step-5" className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div>
          <h3 id="wizard-step-5" tabIndex={-1} className="text-sm font-semibold text-slate-900 focus:outline-none sm:text-base">
            Xác nhận thông tin và xem trước A4
          </h3>
          <p className="text-xs text-slate-600">
            Biểu mẫu: <strong className="text-slate-800">{template?.name}</strong>. Editor A4 chính thức chỉ cập nhật khi bạn nhấn “Đưa vào văn bản A4”.
          </p>
        </div>

        {missingRequiredFields.length > 0 && (
          <div className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
            <span>Còn {missingRequiredFields.length} trường bắt buộc đang để trống</span>
          </div>
        )}
      </div>

      {/* Mobile Tabs */}
      <div
        role="tablist"
        aria-label="Chuyển giữa Thông tin và Xem trước A4"
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            setMobileTab((prev) => (prev === 'fields' ? 'preview' : 'fields'));
          }
        }}
        className="grid shrink-0 grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 lg:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'fields'}
          onClick={() => setMobileTab('fields')}
          className={`min-h-[40px] rounded-md px-2 text-xs font-medium transition-colors ${
            mobileTab === 'fields' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
          }`}
        >
          Thông tin
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'preview'}
          onClick={() => setMobileTab('preview')}
          className={`min-h-[40px] rounded-md px-2 text-xs font-medium transition-colors ${
            mobileTab === 'preview' ? 'bg-white text-primary-800 shadow-2xs' : 'text-slate-600'
          }`}
        >
          Xem trước
        </button>
      </div>

      {/* Desktop Split: Grouped Form Fields + Official A4 Preview */}
      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        {/* Left: Schema Fields */}
        <div className={`min-h-0 flex-col gap-3 overflow-y-auto pr-1 ${mobileTab === 'fields' ? 'flex' : 'hidden lg:flex'}`}>
          {groupedFields.map((group) => (
            <div key={group.id} className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/60 p-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                {group.title}
              </h4>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {group.items.map((field) =>
                  renderGroupedField(
                    field,
                    fields[field.id] || '',
                    onChangeField,
                    placeValue,
                    template?.headerSetup.documentSymbolPrefix
                  )
                )}
              </div>
            </div>
          ))}

          <p className="rounded-md border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] leading-5 text-amber-950">
            Hệ thống không tự sinh số ký hiệu hoặc ngày ban hành. Các trường chưa có dữ kiện có thể để trống hoặc bổ sung tiếp trên trang A4 sau khi xác nhận.
          </p>
        </div>

        {/* Right: Official Full A4 Preview */}
        <div className={`min-h-0 flex-col gap-1.5 ${mobileTab === 'preview' ? 'flex' : 'hidden lg:flex'}`}>
          <div className="flex shrink-0 items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-700">
              Xem trước văn bản A4 (tạm thời)
            </span>
            <span className="text-[11px] text-slate-500">
              Khổ A4 · Times New Roman · NĐ 30/2020
            </span>
          </div>
          <A4DocumentPreview templateId={templateId} fields={fields} body={body} />
        </div>
      </div>
    </section>
  );
}

function renderGroupedField(
  field: TemplateField,
  value: string,
  onChange: (fieldId: string, value: string) => void,
  place: string,
  symbolPrefixHint?: string
) {
  const id = `wizard-field-${field.id}`;
  const isMissingRequired = Boolean(field.required && !value.trim());

  const helper = field.id === 'NGAY_BAN_HANH' || field.id === 'NGAY_THANG'
    ? 'Ngày ban hành thực tế; không dùng ngày nhận hồ sơ.'
    : field.id === 'SO_KY_HIEU' || field.id === 'SO_VAN_BAN'
      ? `Để trống nếu văn thư chưa cấp số.${symbolPrefixHint ? ` Gợi ý: ${symbolPrefixHint.replace(/^Số:\s*/i, '')}` : ''}`
      : field.helpText;

  const fieldMeta = field as TemplateField & { tag?: string; allowCustomValue?: boolean };
  const isDocNumberInput = field.id === 'SO_KY_HIEU' || field.id === 'SO_VAN_BAN' || field.id === 'KY_HIEU';
  const catalogOptions = isDocNumberInput ? null : getCatalogOptionsForField(field.id, fieldMeta.tag, field.options);
  const isDateField = field.type === 'date' || field.id === 'NGAY_BAN_HANH' || field.id === 'NGAY_THANG';
  const isTextarea = field.type === 'textarea' || field.type === 'repeatable' || (field.id === 'KINH_GUI' && value.includes('\n'));
  const isCombobox = !isDateField && !isTextarea && !isDocNumberInput && (field.type === 'select' || Boolean(catalogOptions));
  const isFullWidth =
    isTextarea ||
    field.id === 'agencyName' ||
    field.id === 'CO_QUAN_BAN_HANH' ||
    field.id === 'parentAgencyName' ||
    field.id === 'CO_QUAN_CHU_QUAN' ||
    field.id === 'TRICH_YEU' ||
    field.id === 'TEN_BIEN_BAN' ||
    field.id === 'KINH_GUI' ||
    field.id === 'NOI_NHAN';

  const inputClass =
    'h-11 sm:h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm sm:text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500';

  return (
    <div key={field.id} className={`min-w-0 ${isFullWidth ? 'sm:col-span-2' : ''}`}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={id} className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
          <span>{field.label}</span>
          {field.required && <span className="text-rose-500" aria-hidden="true">*</span>}
        </label>
        <div className="flex items-center gap-2">
          {isMissingRequired && (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-900">
              Cần bổ sung
            </span>
          )}
          {value && !isCombobox && (
            <button
              type="button"
              onClick={() => onChange(field.id, '')}
              className="text-[11px] text-slate-500 hover:text-rose-600"
            >
              Xóa
            </button>
          )}
        </div>
      </div>

      {isDateField ? (
        <VietnameseDatePicker
          id={id}
          value={value}
          onChange={(newVal) => onChange(field.id, newVal)}
          place={place}
          placeholder={field.placeholder || 'dd/mm/yyyy'}
        />
      ) : isTextarea ? (
        <textarea
          id={id}
          aria-label={field.label}
          value={value}
          onChange={(event) => onChange(field.id, event.target.value)}
          rows={2}
          className="w-full resize-y rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:text-xs"
          placeholder={field.placeholder || 'Để trống nếu chưa có dữ kiện'}
        />
      ) : isCombobox ? (
        <SearchableSelect
          id={id}
          value={value}
          onChange={(selected) => onChange(field.id, selected)}
          options={catalogOptions || (Array.isArray(field.options) ? field.options : [])}
          allowCustomValue={fieldMeta.allowCustomValue ?? field.type !== 'select'}
          placeholder={field.placeholder || `Chọn hoặc nhập ${field.label.toLowerCase()}...`}
          clearable
        />
      ) : (
        <input
          id={id}
          aria-label={field.label}
          type="text"
          value={value}
          onChange={(event) => onChange(field.id, event.target.value)}
          className={inputClass}
          placeholder={field.placeholder || 'Để trống nếu chưa có dữ kiện'}
        />
      )}

      {helper && <p className="mt-0.5 text-[11px] leading-tight text-slate-500">{helper}</p>}
    </div>
  );
}
