import React, { useState, useRef, useEffect, useMemo, useId } from "react";
import { searchVietnamese, sanitizeSearchInput } from "../../utils/vietnamese-search";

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
  placeholder = "Chọn hoặc nhập tìm kiếm...",
  searchPlaceholder = "Gõ tìm kiếm (có dấu hoặc không dấu)...",
  disabled = false,
  required = false,
  allowCustomValue = true,
  emptyMessage = "Không tìm thấy kết quả",
  clearable = true,
  className = "",
  style,
  maxDropdownHeight = 240,
  autoFocus = false,
  onBlur,
}: SearchableSelectProps): React.ReactElement {
  const generatedId = useId();
  const id = explicitId || `searchable-select-${generatedId.replace(/:/g, "")}`;
  const listboxId = `${id}-listbox`;

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [placement, setPlacement] = useState<"bottom" | "top">("bottom");

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);

  // Normalize options into uniform { value, label, ... } format
  const normalizedOptions: SearchableSelectOption[] = useMemo(() => {
    if (!Array.isArray(options)) return [];
    return options.map((opt) => {
      if (typeof opt === "string") {
        return { value: opt, label: opt };
      }
      return opt;
    });
  }, [options]);

  // Find currently selected label
  const selectedOption = useMemo(() => {
    return normalizedOptions.find((opt) => opt.value === value);
  }, [normalizedOptions, value]);

  const displayValue = selectedOption ? selectedOption.label : value || "";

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
        setPlacement("top");
      } else {
        setPlacement("bottom");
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

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(event: MouseEvent | TouchEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        handleClose();
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen, searchQuery, allowCustomValue]);

  // Scroll active option into view
  useEffect(() => {
    if (isOpen && activeIndex >= 0 && listboxRef.current) {
      const activeEl = listboxRef.current.children[activeIndex] as HTMLElement;
      if (activeEl) {
        activeEl.scrollIntoView({ block: "nearest" });
      }
    }
  }, [activeIndex, isOpen]);

  const handleClose = () => {
    setIsOpen(false);
    setSearchQuery("");
    setActiveIndex(-1);
    if (onBlur) onBlur();
  };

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
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (filteredOptions.length > 0) {
          setActiveIndex((prev) => (prev + 1) % filteredOptions.length);
        }
        break;

      case "ArrowUp":
        e.preventDefault();
        if (filteredOptions.length > 0) {
          setActiveIndex((prev) => (prev - 1 + filteredOptions.length) % filteredOptions.length);
        }
        break;

      case "Enter":
        e.preventDefault();
        if (activeIndex >= 0 && filteredOptions[activeIndex]) {
          handleSelectOption(filteredOptions[activeIndex].value);
        } else if (allowCustomValue && searchQuery.trim()) {
          handleCustomSubmit();
        }
        break;

      case "Escape":
        e.preventDefault();
        handleClose();
        break;

      case "Tab":
        handleClose();
        break;
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("");
    setSearchQuery("");
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  return (
    <div
      ref={containerRef}
      className={`searchable-select-root ${className} ${disabled ? "disabled" : ""} ${isOpen ? "open" : ""}`}
      style={{ position: "relative", width: "100%", ...style }}
    >
      {label && (
        <label
          htmlFor={id}
          className="searchable-select-label"
          style={{
            display: "block",
            fontSize: "11px",
            fontWeight: 600,
            color: "#334155",
            marginBottom: "3px",
          }}
        >
          {label} {required && <span style={{ color: "#ef4444" }}>*</span>}
        </label>
      )}

      {/* Trigger / Input Control */}
      <div
        className="searchable-select-control"
        style={{
          display: "flex",
          alignItems: "center",
          height: "32px",
          minHeight: "32px",
          border: isOpen ? "1px solid #0284c7" : "1px solid #cbd5e1",
          borderRadius: "4px",
          background: disabled ? "#f8fafc" : "#ffffff",
          padding: "0 8px",
          boxShadow: isOpen ? "0 0 0 1px #0284c7" : "none",
          cursor: disabled ? "not-allowed" : "text",
          transition: "border-color 0.15s, box-shadow 0.15s",
        }}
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
          style={{
            flex: 1,
            border: "none",
            outline: "none",
            fontSize: "12px",
            color: displayValue && !isOpen ? "#0f172a" : "#334155",
            background: "transparent",
            width: "100%",
            height: "100%",
          }}
        />

        {/* Clear Button */}
        {clearable && !disabled && (value || searchQuery) && (
          <button
            type="button"
            aria-label="Xóa giá trị đã chọn"
            onClick={handleClear}
            style={{
              background: "none",
              border: "none",
              padding: "2px 4px",
              cursor: "pointer",
              color: "#94a3b8",
              fontSize: "12px",
              lineHeight: 1,
            }}
          >
            ✕
          </button>
        )}

        {/* Dropdown Arrow */}
        <span
          style={{
            marginLeft: "4px",
            color: "#64748b",
            fontSize: "10px",
            pointerEvents: "none",
            transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 150ms ease",
          }}
        >
          ▼
        </span>
      </div>

      {/* Floating Dropdown */}
      {isOpen && !disabled && (
        <div
          className="searchable-select-menu"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            zIndex: 9999,
            background: "#ffffff",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            boxShadow:
              placement === "top"
                ? "0 -4px 16px rgba(0,0,0,0.12)"
                : "0 4px 16px rgba(0,0,0,0.12)",
            maxHeight: `${maxDropdownHeight}px`,
            overflowY: "auto",
            touchAction: "pan-y",
            ...(placement === "top"
              ? { bottom: "100%", marginBottom: "4px" }
              : { top: "100%", marginTop: "4px" }),
          }}
        >
          <ul
            ref={listboxRef}
            id={listboxId}
            role="listbox"
            style={{ listStyle: "none", margin: 0, padding: "4px 0" }}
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
                    style={{
                      minHeight: "44px", // Mobile 44px tap target compliance
                      padding: "8px 12px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      fontSize: "12px",
                      cursor: "pointer",
                      background: isActive ? "#f0f9ff" : isSelected ? "#e0f2fe" : "transparent",
                      color: isSelected ? "#0369a1" : "#1e293b",
                      fontWeight: isSelected ? 600 : 400,
                    }}
                  >
                    <div>
                      <span>{opt.label}</span>
                      {opt.description && (
                        <small style={{ display: "block", fontSize: "10px", color: "#64748b" }}>
                          {opt.description}
                        </small>
                      )}
                    </div>
                    {isSelected && <span style={{ color: "#0284c7", fontWeight: "bold" }}>✓</span>}
                  </li>
                );
              })
            ) : (
              <li
                style={{
                  padding: "12px 14px",
                  textAlign: "center",
                  color: "#64748b",
                  fontSize: "12px",
                }}
              >
                <span>{emptyMessage}</span>
                {allowCustomValue && searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={handleCustomSubmit}
                    style={{
                      display: "block",
                      width: "100%",
                      marginTop: "8px",
                      padding: "8px",
                      minHeight: "44px",
                      background: "#f8fafc",
                      border: "1px dashed #0284c7",
                      borderRadius: "4px",
                      color: "#0284c7",
                      fontSize: "11.5px",
                      cursor: "pointer",
                      fontWeight: 500,
                    }}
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
