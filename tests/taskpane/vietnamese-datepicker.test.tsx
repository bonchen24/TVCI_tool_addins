import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { VietnameseDatePicker } from "../../src/taskpane/components/VietnameseDatePicker";

describe("VietnameseDatePicker Component", () => {
  it("renders with formatted value strictly in dd/mm/yyyy", () => {
    const markup = renderToStaticMarkup(
      <VietnameseDatePicker
        id="test-date"
        label="Ngày ban hành"
        value="2026-11-08"
        onChange={() => undefined}
      />
    );

    expect(markup).toContain("Ngày ban hành");
    expect(markup).toContain("08/11/2026");
    expect(markup).toContain('aria-label="Chọn ngày trên lịch"');
  });

  it("renders with explicit error message when error prop is provided", () => {
    const markup = renderToStaticMarkup(
      <VietnameseDatePicker
        id="test-date-error"
        label="Ngày ban hành"
        value="29/02/2025"
        error="Ngày không hợp lệ (năm 2025 không phải năm nhuận)"
        onChange={() => undefined}
      />
    );

    expect(markup).toContain("Ngày không hợp lệ (năm 2025 không phải năm nhuận)");
  });

  it("renders required indicator when required={true}", () => {
    const markup = renderToStaticMarkup(
      <VietnameseDatePicker
        id="test-date-req"
        label="Ngày bắt đầu"
        required={true}
        value=""
        onChange={() => undefined}
      />
    );

    expect(markup).toContain("*");
    expect(markup).toContain("Ngày bắt đầu");
  });

  it("renders disabled state when disabled={true}", () => {
    const markup = renderToStaticMarkup(
      <VietnameseDatePicker
        id="test-date-disabled"
        value="08/11/2026"
        disabled={true}
        onChange={() => undefined}
      />
    );

    expect(markup).toContain("disabled");
  });
});
