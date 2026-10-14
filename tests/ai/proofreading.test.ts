import { buildProofreadingPrompt, parseProofreadingResult } from "../../src/ai/proofreading";

test("Vietnamese proofreading keeps only grounded, well-formed corrections", () => {
  const source = "tôi kiem theo cua quy dinh, kinh de nghi tai Mo A nam 2024.";
  const prompt = buildProofreadingPrompt(source);
  const parseWithSource = parseProofreadingResult;

  for (const category of ["spelling", "grammar", "capitalization", "punctuation", "administrative_style"]) {
    expect(prompt).toContain(category);
  }
  expect(prompt).toContain("không tự ý thêm dữ kiện");
  expect(prompt).toContain("địa danh");

  const issues = [
    { category: "capitalization", original: "tôi", suggestion: "Tôi", explanation: "Viết hoa đầu câu.", position: 0, context: "tôi" },
    { category: "spelling", original: "kiem", suggestion: "kiểm", explanation: "Bổ sung dấu tiếng Việt.", position: null, context: null },
    { category: "grammar", original: "theo cua quy dinh", suggestion: "theo quy dinh", explanation: "Bỏ từ thừa trong cấu trúc câu.", position: source.indexOf("theo cua quy dinh"), context: "theo cua quy dinh" },
    { category: "punctuation", original: "tai Mo A nam 2024", suggestion: "tai Mo A, nam 2024", explanation: "Thêm dấu phẩy để ngắt ý.", position: source.indexOf("tai Mo A nam 2024"), context: "tai Mo A nam 2024" },
    { category: "administrative_style", original: "kinh de nghi", suggestion: "de nghi", explanation: "Rút gọn cách diễn đạt hành chính.", position: source.indexOf("kinh de nghi") },
    { category: "capitalization", original: "tôi", suggestion: "Tôi", explanation: "Lặp lại cùng một lỗi.", position: 0 },
    { category: "unknown", original: "van", suggestion: "văn", explanation: "Nhóm không hợp lệ." },
    { category: "spelling", original: { text: "kiem" }, suggestion: "kiểm", explanation: "Sai kiểu dữ liệu." },
    { category: "spelling", original: "  ", suggestion: "x", explanation: "Lỗi rỗng." },
    null,
  ];
  const response = JSON.stringify({
    revisedText: "Tôi kiểm theo quy dinh, de nghi tai Mo A, nam 2024.",
    issues,
  });

  expect(parseWithSource(response, source)).toEqual({
    revisedText: "Tôi kiểm theo quy dinh, de nghi tai Mo A, nam 2024.",
    issues: [
      { category: "capitalization", original: "tôi", suggestion: "Tôi", explanation: "Viết hoa đầu câu.", position: 0, context: "tôi" },
      { category: "spelling", original: "kiem", suggestion: "kiểm", explanation: "Bổ sung dấu tiếng Việt.", position: undefined, context: undefined },
      { category: "grammar", original: "theo cua quy dinh", suggestion: "theo quy dinh", explanation: "Bỏ từ thừa trong cấu trúc câu.", position: source.indexOf("theo cua quy dinh"), context: "theo cua quy dinh" },
      { category: "punctuation", original: "tai Mo A nam 2024", suggestion: "tai Mo A, nam 2024", explanation: "Thêm dấu phẩy để ngắt ý.", position: source.indexOf("tai Mo A nam 2024"), context: "tai Mo A nam 2024" },
      { category: "administrative_style", original: "kinh de nghi", suggestion: "de nghi", explanation: "Rút gọn cách diễn đạt hành chính.", position: source.indexOf("kinh de nghi"), context: undefined },
    ],
  });

  expect(() => parseWithSource(JSON.stringify({
    revisedText: "tôi kiem theo cua quy dinh, kinh de nghi tai Mo A nam 2025.",
    issues: [{ category: "spelling", original: "2024", suggestion: "2025", explanation: "Đổi số liệu." }],
  }), source)).toThrow();

  expect(() => parseWithSource(JSON.stringify({ revisedText: `${source} Theo TCVN 9001.`, issues: [] }), source)).toThrow();

  const negatedSource = "Đơn vị không thực hiện.";
  expect(() => parseWithSource(JSON.stringify({
    revisedText: "Đơn vị thực hiện.",
    issues: [{ category: "grammar", original: "không thực hiện", suggestion: "thực hiện", explanation: "Bỏ từ phủ định." }],
  }), negatedSource)).toThrow();
});
