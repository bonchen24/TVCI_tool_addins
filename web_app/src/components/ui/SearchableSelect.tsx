'use client';

import React, { useState, useRef, useEffect, useMemo, useId, useCallback } from 'react';
import { ChevronDown, X as XIcon, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { searchVietnamese, sanitizeSearchInput } from '../../utils/vietnamese-search';

export interface SearchableSelectOption {
  value: string;
  label: string;
  description?: string;
  group?: string;
  category?: string;
  disabled?: boolean;
}

export type SearchableOptionInput = string | SearchableSelectOption;

export interface SearchableSelectProps {
  id?: string;
  name?: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: SearchableOptionInput[];
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  required?: boolean;
  allowCustomValue?: boolean;
  emptyMessage?: string;
  clearable?: boolean;
  className?: string;
  style?: React.CSSProperties;
  maxDropdownHeight?: number;
  autoFocus?: boolean;
  onBlur?: () => void;
}

export function SearchableSelect({
  id: explicitId,
  name,
  label,
  value,
  onChange,
  options = [],
  placeholder = 'Chọn hoặc nhập tìm kiếm...',
  searchPlaceholder = 'Gõ tìm kiếm (có dấu hoặc không dấu)...',
  disabled = false,
  required = false,
  allowCustomValue = false,
  emptyMessage = 'Không tìm thấy kết quả',
  clearable = true,
  className = '',
  style,
  maxDropdownHeight = 240,
  autoFocus = false,
  onBlur,
}: SearchableSelectProps): React.ReactElement {
  const generatedId = useId();
  const id = explicitId || `searchable-select-${generatedId.replace(/:/g, '')}`;
  const listboxId = `${id}-listbox`;

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [placement, setPlacement] = useState<'bottom' | 'top'>('bottom');

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);

  // Normalize options into uniform { value, label, ... } format
  const normalizedOptions: SearchableSelectOption[] = useMemo(() => {
    if (!Array.isArray(options)) return [];
    return options.map((opt) => {
      if (typeof opt === 'string') {
        return { value: opt, label: opt };
      }
      return opt;
    });
  }, [options]);

  // Find currently selected label
  const selectedOption = useMemo(() => {
    return normalizedOptions.find((opt) => opt.value === value);
  }, [normalizedOptions, value]);

  const displayValue = selectedOption ? selectedOption.label : value || '';

  // Filter options based on searchQuery
  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) {
      return normalizedOptions;
    }
    return normalizedOptions.filter(
      (opt) =>
        searchVietnamese(searchQuery, opt.label) ||
        searchVietnamese(searchQuery, opt.value) ||
        (opt.description ? searchVietnamese(searchQuery, opt.description) : false)
    );
  }, [normalizedOptions, searchQuery]);

  // Viewport collision detection
  useEffect(() => {
    if (isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      if (spaceBelow < maxDropdownHeight && spaceAbove > spaceBelow) {
        setPlacement('top');
      } else {
        setPlacement('bottom');
      }
    }
  }, [isOpen, maxDropdownHeight]);

  // Sync activeIndex on filter change
  useEffect(() => {
    if (filteredOptions.length > 0) {
      const existingIdx = filteredOptions.findIndex((opt) => opt.value === value);
      setActiveIndex(existingIdx >= 0 ? existingIdx : 0);
    } else {
      setActiveIndex(-1);
    }
  }, [filteredOptions, value]);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    setSearchQuery('');
    setActiveIndex(-1);
    if (onBlur) onBlur();
  }, [onBlur]);

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(event: MouseEvent | TouchEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        handleClose();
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
  }, [isOpen, handleClose]);

  // Scroll active option into view
  useEffect(() => {
    if (isOpen && activeIndex >= 0 && listboxRef.current) {
      const activeEl = listboxRef.current.children[activeIndex] as HTMLElement;
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [activeIndex, isOpen]);

  const handleSelectOption = (val: string) => {
    onChange(val);
    handleClose();
  };

  const handleCustomSubmit = () => {
    const clean = sanitizeSearchInput(searchQuery);
    if (clean) {
      onChange(clean);
    }
    handleClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (filteredOptions.length > 0) {
          setActiveIndex((prev) => (prev + 1) % filteredOptions.length);
        }
        break;

      case 'ArrowUp':
        e.preventDefault();
        if (filteredOptions.length > 0) {
          setActiveIndex((prev) => (prev - 1 + filteredOptions.length) % filteredOptions.length);
        }
        break;

      case 'Enter':
        e.preventDefault();
        if (activeIndex >= 0 && filteredOptions[activeIndex]) {
          handleSelectOption(filteredOptions[activeIndex].value);
        } else if (allowCustomValue && searchQuery.trim()) {
          handleCustomSubmit();
        }
        break;

      case 'Escape':
        e.preventDefault();
        handleClose();
        break;

      case 'Tab':
        handleClose();
        break;
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setSearchQuery('');
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  return (
    <div
      ref={containerRef}
      className={cn('relative w-full', disabled && 'opacity-60 pointer-events-none', className)}
      style={style}
    >
      {label && (
        <label
          htmlFor={id}
          className="block text-[11px] font-semibold text-slate-700 mb-1"
        >
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      {/* Trigger / Input Control */}
      <div
        className={cn(
          'flex items-center h-11 min-h-[44px] px-2.5 rounded border text-base sm:h-8 sm:min-h-[32px] sm:text-xs transition-colors bg-white',
          isOpen ? 'border-primary-500 ring-1 ring-primary-500' : 'border-slate-300 hover:border-slate-400',
          disabled ? 'bg-slate-50 cursor-not-allowed' : 'cursor-text'
        )}
        onClick={() => {
          if (!disabled) {
            setIsOpen(true);
            if (inputRef.current) inputRef.current.focus();
          }
        }}
      >
        <input
          ref={inputRef}
          id={id}
          name={name}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-autocomplete="list"
          aria-controls={listboxId}
          aria-activedescendant={activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined}
          disabled={disabled}
          autoFocus={autoFocus}
          value={isOpen ? searchQuery : displayValue}
          placeholder={isOpen ? searchPlaceholder : placeholder}
          onChange={(e) => {
            if (!isOpen) setIsOpen(true);
            setSearchQuery(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          className={cn(
            'flex-1 border-0 p-0 text-base sm:text-xs bg-transparent outline-none w-full placeholder:text-slate-400',
            displayValue && !isOpen ? 'text-slate-900 font-medium' : 'text-slate-700'
          )}
        />

        {/* Clear Button */}
        {clearable && !disabled && (value || searchQuery) && (
          <button
            type="button"
            aria-label="Xóa giá trị đã chọn"
            onClick={handleClear}
            className="p-0.5 text-slate-400 hover:text-slate-600 rounded transition-colors"
          >
            <XIcon className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Dropdown Arrow */}
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 ml-1 text-slate-400 transition-transform duration-150 shrink-0 pointer-events-none',
            isOpen && 'rotate-180 text-primary-500'
          )}
        />
      </div>

      {/* Floating Dropdown */}
      {isOpen && !disabled && (
        <div
          className={cn(
            'absolute left-0 right-0 z-50 bg-white border border-slate-200 rounded-md shadow-lg overflow-y-auto touch-pan-y',
            placement === 'top' ? 'bottom-full mb-1' : 'top-full mt-1'
          )}
          style={{ maxHeight: `${maxDropdownHeight}px` }}
        >
          <ul
            ref={listboxRef}
            id={listboxId}
            role="listbox"
            className="py-1 m-0 list-none"
          >
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isActive = idx === activeIndex;
                return (
                  <li
                    key={`${opt.value}-${idx}`}
                    id={`${listboxId}-opt-${idx}`}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelectOption(opt.value)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={cn(
                      'min-h-[44px] px-3 py-2 flex items-center justify-between text-xs cursor-pointer select-none transition-colors',
                      isActive ? 'bg-primary-50 text-primary-900' : isSelected ? 'bg-primary-50/60 text-primary-800' : 'text-slate-700 hover:bg-slate-50',
                      isSelected && 'font-medium'
                    )}
                  >
                    <div>
                      <span>{opt.label}</span>
                      {opt.description && (
                        <small className="block text-[10px] text-slate-400">{opt.description}</small>
                      )}
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-primary-600 shrink-0" />}
                  </li>
                );
              })
            ) : (
              <li className="px-3 py-3 text-center text-xs text-slate-500">
                <span>{emptyMessage}</span>
                {allowCustomValue && searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={handleCustomSubmit}
                    className="block w-full mt-2 p-2 min-h-[44px] bg-slate-50 border border-dashed border-primary-400 rounded text-primary-700 text-[11px] font-medium hover:bg-primary-50 transition-colors"
                  >
                    + Dùng giá trị mới: &ldquo;<strong>{sanitizeSearchInput(searchQuery)}</strong>&rdquo; (Enter)
                  </button>
                )}
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export default SearchableSelect;
