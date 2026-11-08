import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SearchableSelect } from "../../src/taskpane/components/SearchableSelect";
import { VIETNAMESE_PROVINCE_OPTIONS } from "../../src/templates/administrative-catalogs";

describe("SearchableSelect Component", () => {
  it("renders with placeholder and initial display value", () => {
    const markup = renderToStaticMarkup(
      <SearchableSelect
        id="test-select"
        label="Địa danh"
        value="Quảng Ninh"
        onChange={() => undefined}
        options={VIETNAMESE_PROVINCE_OPTIONS}
      />
    );

    expect(markup).toContain("Địa danh");
    expect(markup).toContain("Quảng Ninh");
    expect(markup).toContain('role="combobox"');
  });

  it("renders with custom placeholder when value is empty", () => {
    const markup = renderToStaticMarkup(
      <SearchableSelect
        id="test-select-empty"
        value=""
        onChange={() => undefined}
        options={["Hà Nội", "Quảng Ninh"]}
        placeholder="Chọn địa bàn..."
      />
    );

    expect(markup).toContain('placeholder="Chọn địa bàn..."');
    expect(markup).toContain('role="combobox"');
  });

  it("renders disabled state properly", () => {
    const markup = renderToStaticMarkup(
      <SearchableSelect
        id="test-select-disabled"
        value="Hà Nội"
        disabled={true}
        onChange={() => undefined}
        options={["Hà Nội"]}
      />
    );

    expect(markup).toContain("disabled");
  });

  it("includes required asterisk when required={true}", () => {
    const markup = renderToStaticMarkup(
      <SearchableSelect
        id="test-select-req"
        label="Cơ quan ban hành"
        required={true}
        value=""
        onChange={() => undefined}
        options={["TVCI", "IEMM"]}
      />
    );

    expect(markup).toContain("*");
    expect(markup).toContain("Cơ quan ban hành");
  });
});
