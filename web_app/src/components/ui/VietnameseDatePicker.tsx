'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X as XIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DateParts,
  formatDateForUi,
  normalizeDateInputValue,
  parseDateParts,
  getTodayParts,
  getCalendarMonthGrid,
  isValidCalendarDate,
  formatAdministrativeDate,
} from '../../utils/vietnamese-calendar';

export interface VietnameseDatePickerProps {
  value?: string;
  onChange: (value: string) => void;
  place?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  name?: string;
  className?: string;
  label?: string;
  error?: string;
  helpText?: string;
  showPreview?: boolean;
}

const MONTH_NAMES = [
  'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4',
  'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8',
  'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12',
];

const WEEKDAY_NAMES = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export const VietnameseDatePicker: React.FC<VietnameseDatePickerProps> = ({
  value = '',
  onChange,
  place = 'Hà Nội',
  placeholder = 'dd/mm/yyyy',
  disabled = false,
  required = false,
  id,
  name,
  className = '',
  label,
  error: explicitError,
  helpText,
  showPreview = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const parsedParts = parseDateParts(value);
  const displayValue = value ? formatDateForUi(value) : '';

  const [inputValue, setInputValue] = useState<string>(displayValue);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [internalError, setInternalError] = useState<string>('');

  const initialView = parsedParts || getTodayParts();
  const [viewYear, setViewYear] = useState<number>(initialView.year);
  const [viewMonth, setViewMonth] = useState<number>(initialView.month);

  useEffect(() => {
    const formatted = value ? formatDateForUi(value) : '';
    setInputValue(formatted);
    const parts = parseDateParts(value);
    if (parts) {
      setViewYear(parts.year);
      setViewMonth(parts.month);
      setInternalError('');
    } else if (value && value.length === 10) {
      setInternalError('Ngày không hợp lệ (kiểm tra năm nhuận hoặc số ngày trong tháng)');
    } else {
      setInternalError('');
    }
  }, [value]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent | TouchEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const formatted = normalizeDateInputValue(raw);
    setInputValue(formatted);

    if (formatted.length === 10) {
      const parts = parseDateParts(formatted);
      if (parts && isValidCalendarDate(parts.day, parts.month, parts.year)) {
        setInternalError('');
        onChange(formatted);
        setViewYear(parts.year);
        setViewMonth(parts.month);
      } else {
        setInternalError('Ngày không hợp lệ (kiểm tra năm nhuận hoặc số ngày trong tháng)');
        onChange(formatted);
      }
    } else if (formatted === '') {
      setInternalError('');
      onChange('');
    }
  };

  const handleBlur = () => {
    if (inputValue.trim()) {
      const parts = parseDateParts(inputValue);
      if (parts && isValidCalendarDate(parts.day, parts.month, parts.year)) {
        const canonical = formatDateForUi(parts);
        setInputValue(canonical);
        setInternalError('');
        onChange(canonical);
      } else if (inputValue.length === 10) {
        setInternalError('Ngày không hợp lệ (kiểm tra năm nhuận hoặc số ngày trong tháng)');
      }
    }
  };

  const handlePrevMonth = (e: React.MouseEvent) => {
    e.preventDefault();
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = (e: React.MouseEvent) => {
    e.preventDefault();
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDate = (day: number, month: number, year: number) => {
    const canonical = `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
    setInputValue(canonical);
    setInternalError('');
    onChange(canonical);
    setViewYear(year);
    setViewMonth(month);
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const handleSelectToday = (e: React.MouseEvent) => {
    e.preventDefault();
    const today = getTodayParts();
    handleSelectDate(today.day, today.month, today.year);
  };

  const handleClearDate = (e: React.MouseEvent) => {
    e.preventDefault();
    setInputValue('');
    setInternalError('');
    onChange('');
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const gridCells = getCalendarMonthGrid(viewYear, viewMonth, parsedParts);

  const currentYear = getTodayParts().year;
  const yearOptions: number[] = [];
  for (let y = currentYear - 30; y <= currentYear + 20; y++) {
    yearOptions.push(y);
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const activeError = explicitError || internalError;

  return (
    <div
      ref={containerRef}
      className={cn('relative w-full', disabled && 'opacity-60 pointer-events-none', className)}
      onKeyDown={handleKeyDown}
    >
      {label && (
        <label
          htmlFor={id}
          className="block text-[11px] font-semibold text-slate-700 mb-1"
        >
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      {/* Input wrapper */}
      <div className="relative flex items-center w-full">
        {/* Companion native date input for headless compatibility and form integration */}
        <input
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          value={parsedParts ? `${parsedParts.year}-${String(parsedParts.month).padStart(2, '0')}-${String(parsedParts.day).padStart(2, '0')}` : ''}
          onChange={(e) => {
            const raw = e.target.value;
            if (!raw) {
              setInputValue('');
              onChange('');
            } else {
              const parts = parseDateParts(raw);
              if (parts) {
                const canonical = `${String(parts.day).padStart(2, '0')}/${String(parts.month).padStart(2, '0')}/${parts.year}`;
                setInputValue(canonical);
                onChange(raw);
              }
            }
          }}
        />
        <input
          ref={inputRef}
          type="text"
          id={id}
          name={name}
          inputMode="numeric"
          maxLength={10}
          value={inputValue}
          disabled={disabled}
          placeholder={placeholder}
          onChange={handleInputChange}
          onBlur={handleBlur}
          className={cn(
            'w-full h-8 px-2.5 pr-8 text-xs rounded border bg-white text-slate-900 outline-none transition-colors placeholder:text-slate-400',
            activeError
              ? 'border-rose-500 focus:ring-1 focus:ring-rose-500'
              : 'border-slate-300 hover:border-slate-400 focus:border-primary-500 focus:ring-1 focus:ring-primary-500'
          )}
        />

        {/* Calendar toggle button */}
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label="Chọn ngày trên lịch"
          onClick={() => setIsOpen((prev) => !prev)}
          className={cn(
            'absolute right-1 w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-slate-600 transition-colors',
            isOpen && 'text-primary-600'
          )}
        >
          <CalendarIcon className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Error or Help Text */}
      {activeError ? (
        <div className="text-[10.5px] text-rose-500 mt-1">{activeError}</div>
      ) : helpText ? (
        <div className="text-[10.5px] text-slate-500 mt-1">{helpText}</div>
      ) : null}

      {/* Optional NĐ 30 Preview */}
      {showPreview && value && !activeError && (
        <div className="text-[11px] mt-1.5 p-1.5 bg-slate-50 border border-slate-200/80 rounded text-slate-600 italic">
          {formatAdministrativeDate(value, place)}
        </div>
      )}

      {/* Popover Calendar Grid */}
      {isOpen && !disabled && (
        <div
          role="dialog"
          aria-label="Lịch chọn ngày"
          className="absolute top-[calc(100%+4px)] left-0 z-50 w-[264px] bg-white border border-slate-200 rounded-md shadow-lg p-2 select-none"
        >
          {/* Popover Header */}
          <div className="flex items-center justify-between mb-1.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Tháng trước"
              className="w-6 h-6 flex items-center justify-center border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded text-slate-600 text-xs transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            {/* Month & Year Selectors */}
            <div className="flex gap-1">
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="text-[11px] font-semibold border border-slate-300 rounded px-1 py-0.5 bg-white text-slate-800 cursor-pointer outline-none"
              >
                {MONTH_NAMES.map((mName, idx) => (
                  <option key={idx + 1} value={idx + 1}>
                    {mName}
                  </option>
                ))}
              </select>

              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="text-[11px] font-semibold border border-slate-300 rounded px-1 py-0.5 bg-white text-slate-800 cursor-pointer outline-none"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Tháng sau"
              className="w-6 h-6 flex items-center justify-center border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded text-slate-600 text-xs transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Weekday Labels (T2 .. CN) */}
          <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400 mb-1">
            {WEEKDAY_NAMES.map((w, idx) => (
              <div key={idx} className="py-0.5">
                {w}
              </div>
            ))}
          </div>

          {/* Calendar 42-cell Grid */}
          <div className="grid grid-cols-7 gap-px">
            {gridCells.map((cell, idx) => {
              const isSelected = cell.isSelected;
              const isCurrent = cell.isCurrentMonth;
              const isToday = cell.isToday;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectDate(cell.day, cell.month, cell.year)}
                  className={cn(
                    'h-6 flex items-center justify-center text-[11px] rounded transition-colors',
                    isSelected
                      ? 'bg-primary-600 text-white font-bold'
                      : isToday
                      ? 'border border-primary-500 text-primary-700 font-bold hover:bg-slate-100'
                      : isCurrent
                      ? 'text-slate-800 hover:bg-slate-100'
                      : 'text-slate-300 hover:bg-slate-50'
                  )}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* Popover Footer: Shortcuts */}
          <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-slate-100 text-[10.5px]">
            <button
              type="button"
              onClick={handleSelectToday}
              className="font-medium text-primary-600 hover:text-primary-700 px-1 py-0.5 rounded"
            >
              Hôm nay
            </button>

            {inputValue && (
              <button
                type="button"
                onClick={handleClearDate}
                className="text-rose-500 hover:text-rose-600 px-1 py-0.5 rounded"
              >
                Xóa ngày
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-slate-500 hover:text-slate-700 px-1 py-0.5 rounded"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default VietnameseDatePicker;
