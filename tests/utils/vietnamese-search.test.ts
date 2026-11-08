import {
  removeVietnameseTones,
  removeVietnameseDiacritics,
  extractInitials,
  sanitizeSearchInput,
  searchVietnamese,
  matchesVietnameseSearch,
  indexOptions,
} from "../../src/utils/vietnamese-search";

describe("vietnamese-search unit tests", () => {
  describe("removeVietnameseTones", () => {
    it("handles null, undefined, empty string", () => {
      expect(removeVietnameseTones("")).toBe("");
      expect(removeVietnameseTones(null as any)).toBe("");
      expect(removeVietnameseTones(undefined as any)).toBe("");
    });

    it("strips combining accents and tones from all Vietnamese vowels", () => {
      expect(removeVietnameseTones("Hà Nội")).toBe("ha noi");
      expect(removeVietnameseTones("Đà Nẵng")).toBe("da nang");
      expect(removeVietnameseTones("Đắk Lắk")).toBe("dak lak");
      expect(removeVietnameseTones("Thừa Thiên Huế")).toBe("thua thien hue");
      expect(removeVietnameseTones("Bà Rịa - Vũng Tàu")).toBe("ba ria - vung tau");
      expect(removeVietnameseTones("Quảng Ninh")).toBe("quang ninh");
    });

    it("replaces both lowercase 'đ' and uppercase 'Đ' with 'd'", () => {
      expect(removeVietnameseTones("Đồng Tháp")).toBe("dong thap");
      expect(removeVietnameseTones("điện biên")).toBe("dien bien");
      expect(removeVietnameseTones("Đắk Nông")).toBe("dak nong");
    });

    it("provides alias removeVietnameseDiacritics", () => {
      expect(removeVietnameseDiacritics("Thái Nguyên")).toBe("thai nguyen");
    });
  });

  describe("extractInitials", () => {
    it("extracts word initials accurately", () => {
      expect(extractInitials("Quyết định")).toBe("qd");
      expect(extractInitials("Công văn")).toBe("cv");
      expect(extractInitials("Bộ Công Thương")).toBe("bct");
      expect(extractInitials("Trung tâm Thử nghiệm - Kiểm định Công nghiệp")).toBe("tttnkdcn");
      expect(extractInitials("Viện Cơ khí Năng lượng và Mỏ - Vinacomin")).toBe("vcknlvmv");
    });

    it("returns empty string on empty input", () => {
      expect(extractInitials("")).toBe("");
    });
  });

  describe("sanitizeSearchInput", () => {
    it("removes non-printable ASCII control characters", () => {
      expect(sanitizeSearchInput("Hà Nội\x00\x08\x1F")).toBe("Hà Nội");
      expect(sanitizeSearchInput("Quảng\x7FNinh")).toBe("QuảngNinh");
      expect(sanitizeSearchInput("   text   ")).toBe("text");
    });

    it("handles empty or null inputs", () => {
      expect(sanitizeSearchInput("")).toBe("");
      expect(sanitizeSearchInput(null as any)).toBe("");
    });
  });

  describe("searchVietnamese / matchesVietnameseSearch", () => {
    it("matches unaccented query against accented target", () => {
      expect(searchVietnamese("ha noi", "Hà Nội")).toBe(true);
      expect(searchVietnamese("quang ninh", "Tỉnh Quảng Ninh")).toBe(true);
      expect(searchVietnamese("da nang", "Thành phố Đà Nẵng")).toBe(true);
      expect(searchVietnamese("tp ho chi minh", "TP. Hồ Chí Minh")).toBe(true);
    });

    it("matches case-insensitively and regardless of tone marks in query", () => {
      expect(searchVietnamese("QUẢNG NINH", "quảng ninh")).toBe(true);
      expect(searchVietnamese("thử nghiệm", "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP")).toBe(true);
      expect(searchVietnamese("thu nghiem", "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP")).toBe(true);
    });

    it("supports acronym/initials matching", () => {
      expect(searchVietnamese("qd", "Quyết định ban hành quy chế")).toBe(true);
      expect(searchVietnamese("cv", "Công văn phúc đáp")).toBe(true);
      expect(searchVietnamese("bct", "BỘ CÔNG THƯƠNG")).toBe(true);
      expect(matchesVietnameseSearch("tb", "Thông báo số 01")).toBe(true);
    });

    it("matches multi-token queries out of order or with punctuation", () => {
      expect(searchVietnamese("quang ninh kiem dinh", "Trung tâm Kiểm định Công nghiệp Quảng Ninh")).toBe(true);
      expect(searchVietnamese("  12  /  vcnm  ", "12/VCNM-TTTN")).toBe(true);
      expect(searchVietnamese("vcnm-tttn", "12/VCNM-TTTN")).toBe(true);
    });

    it("returns false when query does not match target", () => {
      expect(searchVietnamese("Cần Thơ", "Hà Nội")).toBe(false);
      expect(searchVietnamese("Bộ Giáo dục", "Bộ Công Thương")).toBe(false);
    });

    it("returns true for empty query", () => {
      expect(searchVietnamese("", "Bất kỳ")).toBe(true);
      expect(searchVietnamese("   ", "Bất kỳ")).toBe(true);
    });
  });

  describe("indexOptions", () => {
    it("indexes options array for rapid memoized lookups", () => {
      const items = ["Hà Nội", "Quảng Ninh", "TP. Hồ Chí Minh"];
      const indexed = indexOptions(items);
      expect(indexed).toHaveLength(3);
      expect(indexed[0].value).toBe("Hà Nội");
      expect(indexed[0]._normLabel).toBe("ha noi");
      expect(indexed[0]._initials).toBe("hn");
      expect(indexed[1]._normLabel).toBe("quang ninh");
    });

    it("filters 5,000 indexed records well under 50ms", () => {
      const items = Array.from({ length: 5000 }, (_, i) => `Tổ chức Giám định số ${i + 1} - Phân viện`);
      const indexed = indexOptions(items);

      const start = performance.now();
      const queryNorm = removeVietnameseTones("so 4999");
      const matched = indexed.filter((opt) => opt._normLabel.includes(queryNorm));
      const elapsed = performance.now() - start;

      expect(matched).toHaveLength(1);
      expect(matched[0].value).toContain("4999");
      expect(elapsed).toBeLessThan(50);
    });
  });
});
