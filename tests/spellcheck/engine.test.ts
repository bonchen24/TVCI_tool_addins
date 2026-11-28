import fs from "node:fs";
import path from "node:path";
import { createVietnameseDictionary, parseDictionaryLines } from "../../src/spellcheck/dictionary";
import { checkParagraphSnapshots, checkText } from "../../src/spellcheck/engine";

const dicRaw = fs.readFileSync(path.resolve(__dirname, "../../web_app/public/spellcheck/vi.dic"), "utf8");
const baseRaw = fs.readFileSync(path.resolve(__dirname, "../../web_app/public/spellcheck/vi-base.txt"), "utf8");
const dictionary = createVietnameseDictionary(
  parseDictionaryLines(dicRaw, true),
  parseDictionaryLines(baseRaw, false),
);

describe("Vietnamese spellcheck engine in Word Add-in", () => {
  it("flags misspelled syllables and contextual phrases while protecting TVCI/ISO codes", () => {
    const sample = "Trung tâm TVCI đang sử lý văn bản theo tiêu chuẩn ISO 9001 và chữ sai qqqq.";
    const issues = checkText(sample, dictionary);
    expect(issues.some((i) => i.ruleId === "contextual-phrase" && i.text === "sử lý")).toBe(true);
    expect(issues.some((i) => i.ruleId === "unknown-syllable" && i.text === "qqqq")).toBe(true);
    expect(issues.some((i) => i.text === "TVCI" || i.text === "ISO")).toBe(false);
  });

  it("respects user dictionary words and detects repeated words + punctuation issues", () => {
    const sample = "Báo cáo  về việc việc triển khai , kế hoạch,tổ chức.";
    const issues = checkText(sample, dictionary, ["triển"]);
    expect(issues.some((i) => i.ruleId === "double-space")).toBe(true);
    expect(issues.some((i) => i.ruleId === "repeated-word")).toBe(true);
    expect(issues.some((i) => i.ruleId === "space-before-punctuation")).toBe(true);
    expect(issues.some((i) => i.ruleId === "missing-space-after-punctuation")).toBe(true);
  });

  it("attaches paragraphIndex and targetId for Word navigation", () => {
    const issues = checkParagraphSnapshots(
      [{ index: 3, targetId: "p-3", text: "Đoạn này có từ xát nhận." }],
      dictionary,
    );
    expect(issues.length).toBeGreaterThan(0);
    expect(issues[0].paragraphIndex).toBe(3);
    expect(issues[0].targetId).toBe("p-3");
  });

  it("ignores ellipsis placeholders in administrative date lines", () => {
    const sample = "Hà Nội, ngày ... tháng ... năm 2026";
    const issues = checkText(sample, dictionary);
    expect(issues).toEqual([]);
  });
});
