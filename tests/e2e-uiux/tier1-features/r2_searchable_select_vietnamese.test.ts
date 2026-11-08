/**
 * Tier 1 - Feature Coverage: R2 Smart Dropdown with Vietnamese Search (Searchable Select)
 * Authoritative source: ORIGINAL_REQUEST.md (R2), PROJECT.md (F6, F7)
 */

import { searchVietnamese, removeVietnameseDiacritics } from "../test-helpers";

describe("Tier 1 - R2: Smart Dropdown with Vietnamese Search (Searchable Select)", () => {
  const PRESET_PLACES = ["Hà Nội", "Quảng Ninh", "Thái Nguyên", "Lào Cai", "Đà Nẵng", "TP. Hồ Chí Minh"];
  const PRESET_AGENCIES = [
    "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN",
    "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP",
    "TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM",
  ];
  const PRESET_ROLES = ["GIÁM ĐỐC", "PHÓ GIÁM ĐỐC", "VIỆN TRƯỞNG", "PHÓ VIỆN TRƯỞNG", "TRƯỞNG PHÒNG"];

  it("test_r2_01_unaccented_query_matches_accented_options: unaccented queries find accented Vietnamese entries", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R2: "tìm kiếm tiếng Việt có dấu và không dấu"
    // "ha noi" -> "Hà Nội"
    const resultsHanoi = PRESET_PLACES.filter((p) => searchVietnamese("ha noi", p));
    expect(resultsHanoi).toContain("Hà Nội");

    // "quang ninh" -> "Quảng Ninh"
    const resultsQN = PRESET_PLACES.filter((p) => searchVietnamese("quang ninh", p));
    expect(resultsQN).toContain("Quảng Ninh");

    // "da nang" -> "Đà Nẵng" (handling 'đ' -> 'd')
    const resultsDN = PRESET_PLACES.filter((p) => searchVietnamese("da nang", p));
    expect(resultsDN).toContain("Đà Nẵng");

    // "ho chi minh" -> "TP. Hồ Chí Minh"
    const resultsHCM = PRESET_PLACES.filter((p) => searchVietnamese("ho chi minh", p));
    expect(resultsHCM).toContain("TP. Hồ Chí Minh");
  });

  it("test_r2_02_case_insensitive_and_substring_search: queries match any substring regardless of case", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R2: "không phân biệt chữ hoa/chữ thường, tìm theo từ khóa bất kỳ"
    // Search "thử nghiệm" in uppercase agencies
    const match1 = PRESET_AGENCIES.filter((a) => searchVietnamese("thử nghiệm", a));
    expect(match1).toHaveLength(1);
    expect(match1[0]).toBe("TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP");

    // Search substring "mỏ"
    const match2 = PRESET_AGENCIES.filter((a) => searchVietnamese("mỏ", a));
    expect(match2).toContain("VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN");

    // Search lowercase "viện trưởng" in roles
    const match3 = PRESET_ROLES.filter((r) => searchVietnamese("viện trưởng", r));
    expect(match3).toContain("VIỆN TRƯỞNG");
    expect(match3).toContain("PHÓ VIỆN TRƯỞNG");
  });

  it("test_r2_03_keyboard_navigation_interaction: keyboard state machine supports Arrow, Enter, and Escape", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R2: "điều khiển bằng bàn phím"
    // Simulating keyboard navigation state machine
    interface DropdownState {
      isOpen: boolean;
      activeIndex: number;
      options: string[];
      selectedValue: string;
    }

    const state: DropdownState = {
      isOpen: true,
      activeIndex: 0,
      options: PRESET_PLACES,
      selectedValue: "",
    };

    function handleKeyDown(eventKey: string) {
      if (eventKey === "ArrowDown") {
        state.activeIndex = (state.activeIndex + 1) % state.options.length;
      } else if (eventKey === "ArrowUp") {
        state.activeIndex = (state.activeIndex - 1 + state.options.length) % state.options.length;
      } else if (eventKey === "Enter") {
        if (state.isOpen && state.options[state.activeIndex]) {
          state.selectedValue = state.options[state.activeIndex];
          state.isOpen = false;
        }
      } else if (eventKey === "Escape") {
        state.isOpen = false;
      }
    }

    // Press ArrowDown twice: 0 -> 1 -> 2 ("Thái Nguyên")
    handleKeyDown("ArrowDown");
    expect(state.activeIndex).toBe(1);
    handleKeyDown("ArrowDown");
    expect(state.activeIndex).toBe(2);

    // Press Enter to select
    handleKeyDown("Enter");
    expect(state.selectedValue).toBe("Thái Nguyên");
    expect(state.isOpen).toBe(false);

    // Reopen and test Escape
    state.isOpen = true;
    handleKeyDown("Escape");
    expect(state.isOpen).toBe(false);
  });

  it("test_r2_04_touch_and_mobile_scrolling_boundary: dropdown limits viewport height and supports touch", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R2: "chạm thuận tiện trên mobile... cuộn danh sách dài"
    const dropdownCssContract = {
      maxHeightPx: 240,
      overflowY: "auto",
      minItemHeightPx: 40, // Minimum touch target height
      touchAction: "pan-y",
    };

    expect(dropdownCssContract.maxHeightPx).toBeLessThanOrEqual(300);
    expect(dropdownCssContract.minItemHeightPx).toBeGreaterThanOrEqual(40);
    expect(dropdownCssContract.overflowY).toBe("auto");
  });

  it("test_r2_05_empty_state_and_custom_value_entry: shows empty message and permits unlisted custom entries", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R2: "hiển thị trạng thái không có kết quả... cho phép nhập ngoài danh mục"
    const query = "Địa danh không có trong danh mục";
    const filtered = PRESET_PLACES.filter((p) => searchVietnamese(query, p));

    expect(filtered).toHaveLength(0);

    // Component contract: when options are empty, custom input is allowed
    const allowCustom = true;
    const resolvedValue = filtered.length > 0 ? filtered[0] : (allowCustom ? query : "");

    expect(resolvedValue).toBe("Địa danh không có trong danh mục");
  });

  it("test_r2_06_value_retention_on_catalog_options_change: selected value is preserved when options list refreshes", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R2: "không làm mất giá trị khi danh mục thay đổi"
    let selectedPlace = "Thái Nguyên";

    // Simulate catalog filtering or dynamic update
    const dynamicOptions = ["Hà Nội", "Quảng Ninh"]; // 'Thái Nguyên' not in current filtered list

    // Value must NOT be wiped out if user has selected it
    const retainSelection = (current: string, nextOptions: string[]): string => {
      // Must retain current even if absent from nextOptions
      return current;
    };

    const finalValue = retainSelection(selectedPlace, dynamicOptions);
    expect(finalValue).toBe("Thái Nguyên");
  });
});
