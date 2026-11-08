import React, { useState, useEffect, useRef } from "react";
import {
  DateParts,
  formatDateForUi,
  normalizeDateInputValue,
  parseDateParts,
  getTodayParts,
  getCalendarMonthGrid,
  isValidCalendarDate,
} from "../../utils/vietnamese-calendar";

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
}

const MONTH_NAMES = [
  "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4",
  "Tháng 5", "Tháng 6", "Tháng 7", "Tháng 8",
  "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12",
];

const WEEKDAY_NAMES = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export const VietnameseDatePicker: React.FC<VietnameseDatePickerProps> = ({
  value = "",
  onChange,
  placeholder = "dd/mm/yyyy",
  disabled = false,
  required = false,
  id,
  name,
  className = "",
  label,
  error: explicitError,
  helpText,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const parsedParts = parseDateParts(value);
  const displayValue = value ? formatDateForUi(value) : "";

  const [inputValue, setInputValue] = useState<string>(displayValue);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [internalError, setInternalError] = useState<string>("");

  const initialView = parsedParts || getTodayParts();
  const [viewYear, setViewYear] = useState<number>(initialView.year);
  const [viewMonth, setViewMonth] = useState<number>(initialView.month);

  useEffect(() => {
    const formatted = value ? formatDateForUi(value) : "";
    setInputValue(formatted);
    const parts = parseDateParts(value);
    if (parts) {
      setViewYear(parts.year);
      setViewMonth(parts.month);
      setInternalError("");
    } else if (value && value.length === 10) {
      setInternalError("Ngày không hợp lệ (kiểm tra năm nhuận hoặc số ngày trong tháng)");
    } else {
      setInternalError("");
    }
  }, [value]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent | TouchEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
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
  }, [isOpen]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const formatted = normalizeDateInputValue(raw);
    setInputValue(formatted);

    if (formatted.length === 10) {
      const parts = parseDateParts(formatted);
      if (parts && isValidCalendarDate(parts.day, parts.month, parts.year)) {
        setInternalError("");
        onChange(formatted);
        setViewYear(parts.year);
        setViewMonth(parts.month);
      } else {
        setInternalError("Ngày không hợp lệ (kiểm tra năm nhuận hoặc số ngày trong tháng)");
        onChange(formatted);
      }
    } else if (formatted === "") {
      setInternalError("");
      onChange("");
    }
  };

  const handleBlur = () => {
    if (inputValue.trim()) {
      const parts = parseDateParts(inputValue);
      if (parts && isValidCalendarDate(parts.day, parts.month, parts.year)) {
        const canonical = formatDateForUi(parts);
        setInputValue(canonical);
        setInternalError("");
        onChange(canonical);
      } else if (inputValue.length === 10) {
        setInternalError("Ngày không hợp lệ (kiểm tra năm nhuận hoặc số ngày trong tháng)");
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
    const canonical = `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`;
    setInputValue(canonical);
    setInternalError("");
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
    setInputValue("");
    setInternalError("");
    onChange("");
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
    if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  const activeError = explicitError || internalError;

  return (
    <div
      ref={containerRef}
      className={`vietnamese-datepicker-container ${className}`}
      onKeyDown={handleKeyDown}
      style={{ position: "relative", width: "100%" }}
    >
      {label && (
        <label
          htmlFor={id}
          className="vietnamese-datepicker-label"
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

      {/* Input wrapper */}
      <div
        className="vietnamese-datepicker-input-wrapper"
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          width: "100%",
        }}
      >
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
          className={`vietnamese-datepicker-input ${activeError ? "has-error" : ""}`}
          style={{
            width: "100%",
            height: "32px",
            padding: "0 30px 0 8px",
            fontSize: "12px",
            borderRadius: "4px",
            border: activeError ? "1px solid #ef4444" : "1px solid #cbd5e1",
            backgroundColor: disabled ? "#f8fafc" : "#ffffff",
            color: "#1e293b",
            outline: "none",
            boxSizing: "border-box",
          }}
        />

        {/* Calendar toggle button */}
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label="Chọn ngày trên lịch"
          onClick={() => setIsOpen((prev) => !prev)}
          className="vietnamese-datepicker-toggle-btn"
          style={{
            position: "absolute",
            right: "4px",
            width: "24px",
            height: "24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "none",
            border: "none",
            cursor: disabled ? "not-allowed" : "pointer",
            color: isOpen ? "#0284c7" : "#64748b",
            padding: 0,
            borderRadius: "3px",
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
        </button>
      </div>

      {/* Error or Help Text */}
      {activeError ? (
        <div style={{ color: "#ef4444", fontSize: "10.5px", marginTop: "3px" }}>{activeError}</div>
      ) : helpText ? (
        <div style={{ color: "#64748b", fontSize: "10.5px", marginTop: "3px" }}>{helpText}</div>
      ) : null}

      {/* Popover Calendar Grid */}
      {isOpen && !disabled && (
        <div
          role="dialog"
          aria-label="Lịch chọn ngày"
          className="vietnamese-datepicker-popover"
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            zIndex: 1050,
            width: "264px",
            backgroundColor: "#ffffff",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            boxShadow: "0 4px 16px rgba(0, 0, 0, 0.12)",
            padding: "8px",
            boxSizing: "border-box",
            userSelect: "none",
          }}
        >
          {/* Popover Header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "6px",
            }}
          >
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Tháng trước"
              style={{
                width: "24px",
                height: "24px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid #e2e8f0",
                background: "#f8fafc",
                borderRadius: "4px",
                cursor: "pointer",
                padding: 0,
                color: "#475569",
              }}
            >
              &lt;
            </button>

            {/* Month & Year Selectors */}
            <div style={{ display: "flex", gap: "4px" }}>
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                style={{
                  fontSize: "11px",
                  fontWeight: 600,
                  border: "1px solid #cbd5e1",
                  borderRadius: "3px",
                  padding: "1px 2px",
                  background: "#ffffff",
                  color: "#1e293b",
                  cursor: "pointer",
                }}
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
                style={{
                  fontSize: "11px",
                  fontWeight: 600,
                  border: "1px solid #cbd5e1",
                  borderRadius: "3px",
                  padding: "1px 2px",
                  background: "#ffffff",
                  color: "#1e293b",
                  cursor: "pointer",
                }}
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
              style={{
                width: "24px",
                height: "24px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid #e2e8f0",
                background: "#f8fafc",
                borderRadius: "4px",
                cursor: "pointer",
                padding: 0,
                color: "#475569",
              }}
            >
              &gt;
            </button>
          </div>

          {/* Weekday Labels (T2 .. CN) */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              textAlign: "center",
              fontSize: "10px",
              fontWeight: 700,
              color: "#64748b",
              marginBottom: "4px",
            }}
          >
            {WEEKDAY_NAMES.map((w, idx) => (
              <div key={idx} style={{ padding: "2px 0" }}>
                {w}
              </div>
            ))}
          </div>

          {/* Calendar 42-cell Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              gap: "1px",
            }}
          >
            {gridCells.map((cell, idx) => {
              const isSelected = cell.isSelected;
              const isCurrent = cell.isCurrentMonth;
              const isToday = cell.isToday;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectDate(cell.day, cell.month, cell.year)}
                  style={{
                    height: "26px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "11px",
                    fontWeight: isSelected || isToday ? 700 : 400,
                    border: isToday && !isSelected ? "1px solid #0284c7" : "1px solid transparent",
                    borderRadius: "3px",
                    backgroundColor: isSelected ? "#0284c7" : "transparent",
                    color: isSelected ? "#ffffff" : isCurrent ? "#1e293b" : "#94a3b8",
                    cursor: "pointer",
                    padding: 0,
                    transition: "background-color 0.1s ease",
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.backgroundColor = "#f1f5f9";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.backgroundColor = "transparent";
                    }
                  }}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* Popover Footer: Shortcuts */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: "8px",
              paddingTop: "6px",
              borderTop: "1px solid #f1f5f9",
            }}
          >
            <button
              type="button"
              onClick={handleSelectToday}
              style={{
                fontSize: "10.5px",
                fontWeight: 600,
                color: "#0284c7",
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: "2px 4px",
                borderRadius: "3px",
              }}
            >
              Hôm nay
            </button>

            {inputValue && (
              <button
                type="button"
                onClick={handleClearDate}
                style={{
                  fontSize: "10.5px",
                  color: "#ef4444",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  padding: "2px 4px",
                  borderRadius: "3px",
                }}
              >
                Xóa ngày
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              style={{
                fontSize: "10.5px",
                color: "#64748b",
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: "2px 4px",
                borderRadius: "3px",
              }}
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
