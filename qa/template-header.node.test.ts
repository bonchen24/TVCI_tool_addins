import { TEMPLATE_CATALOG } from "../src/templates/catalog.ts";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const AdmZip = require("adm-zip");

const templateRoot = path.resolve("templates");

function listDocxFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return listDocxFiles(entryPath);
    return entry.name.endsWith(".docx") ? [entryPath] : [];
  });
}

const civilTemplatePaths = [...new Set(TEMPLATE_CATALOG
  .filter((item) => (item.organization === "IEMM" || item.organization === "TVCI") && item.id !== "iemm-nghi-phep-001")
  .filter((item) => item.verification?.status === "verified")
  .filter((item) => item.source.kind === "bundled")
  .map((item) => path.resolve(item.source.path.slice(1))))].sort();

function firstDocumentTableXml(filePath: string): string {
  const zip = new AdmZip(filePath);
  const documentXml = zip.getEntry("word/document.xml")?.getData().toString("utf8") ?? "";
  const tableXml = documentXml.match(/<w:tbl[\s\S]*?<\/w:tbl>/)?.[0];
  assert.ok(tableXml, `${filePath} must expose a first-page header table`);
  return tableXml;
}

function documentParagraphTexts(filePath: string): string[] {
  const zip = new AdmZip(filePath);
  const documentXml = zip.getEntry("word/document.xml")?.getData().toString("utf8") ?? "";
  return [...documentXml.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((paragraphMatch) =>
    [...paragraphMatch[0].matchAll(/<w:t(?: [^>]*)?>([\s\S]*?)<\/w:t>/g)]
      .map((textMatch) => textMatch[1])
      .join("")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">"),
  );
}

function documentParagraphXmls(filePath: string): string[] {
  const zip = new AdmZip(filePath);
  const documentXml = zip.getEntry("word/document.xml")?.getData().toString("utf8") ?? "";
  return [...documentXml.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((match) => match[0]);
}

function documentTableXmls(filePath: string): string[] {
  const zip = new AdmZip(filePath);
  const documentXml = zip.getEntry("word/document.xml")?.getData().toString("utf8") ?? "";
  return [...documentXml.matchAll(/<w:tbl\b[\s\S]*?<\/w:tbl>/g)].map((match) => match[0]);
}

function tableCellXmls(tableXml: string): string[] {
  return [...tableXml.matchAll(/<w:tc\b[\s\S]*?<\/w:tc>/g)].map((match) => match[0]);
}

function cellParagraphTexts(cellXml: string): string[] {
  return [...cellXml.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((paragraphMatch) =>
    [...paragraphMatch[0].matchAll(/<w:t(?: [^>]*)?>([\s\S]*?)<\/w:t>/g)]
      .map((textMatch) => textMatch[1])
      .join("")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">"),
  );
}

test("all non-Party bundled templates use the IEMM administrative header identity", () => {
  assert.equal(civilTemplatePaths.length, 18);

  for (const filePath of civilTemplatePaths) {
    const headerXml = firstDocumentTableXml(filePath);
    for (const expectedText of [
      "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ",
      "VINACOMIN",
      "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
      "Độc lập - Tự do - Hạnh phúc",
    ]) {
      assert.match(headerXml, new RegExp(expectedText), path.relative(process.cwd(), filePath));
    }
    assert.match(headerXml, /<w:tblGrid>/);
    assert.match(headerXml, /<w:tc[\s\S]*?<w:tc[\s\S]*?<\/w:tr>/);
  }
});

test("national header keeps the prominent first line and a centered thin motto rule", () => {
  for (const filePath of civilTemplatePaths) {
    if (path.basename(filePath).includes("sample")) continue;
    const headerXml = firstDocumentTableXml(filePath);
    const headerCells = tableCellXmls(headerXml);
    assert.ok(headerCells.length >= 2, `${filePath} must expose the two header columns`);
    const rightCell = headerCells[1];
    const paragraphs = cellParagraphTexts(rightCell).filter((text) => text.trim());

    assert.equal(paragraphs[0], "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", filePath);
    assert.equal(paragraphs[1], "Độc lập - Tự do - Hạnh phúc", filePath);
    for (const expectedText of ["CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", "Độc lập - Tự do - Hạnh phúc"]) {
      const paragraph = rightCell.match(
        new RegExp(`<w:p\\b[\\s\\S]*?<w:t[^>]*>${expectedText}[\\s\\S]*?<\\/w:p>`),
      )?.[0] ?? "";
      assert.match(paragraph, /<w:jc\s+w:val="center"\s*\/>/, `${filePath} must center ${expectedText}`);
      assert.match(paragraph, /<w:sz\s+w:val="(?:24|26)"\s*\/>/, `${filePath} must use 12-13pt for ${expectedText}`);
      assert.match(paragraph, /<w:b\s*\/>/, `${filePath} must bold ${expectedText}`);
    }
    const mottoParagraph = rightCell.match(/<w:p\b[\s\S]*?<w:t[^>]*>Độc lập - Tự do - Hạnh phúc[\s\S]*?<\/w:p>/)?.[0] ?? "";
    assert.match(mottoParagraph, /<w:pBdr><w:bottom\b[^>]*w:val="single"[^>]*w:sz="4"[^>]*w:space="2"[^>]*w:color="000000"/);
  }
});

test("sender header block uses Word single-line default spacing", () => {
  for (const filePath of civilTemplatePaths) {
    const leftCell = tableCellXmls(firstDocumentTableXml(filePath))[0] ?? "";
    const paragraphs = [...leftCell.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((match) => match[0]);

    for (const paragraph of paragraphs) {
      const text = [...paragraph.matchAll(/<w:t(?: [^>]*)?>([\s\S]*?)<\/w:t>/g)]
        .map((match) => match[1])
        .join("")
        .trim();
      if (!text) continue;
      const lineSpacing = /\bw:line="(\d+)"/.exec(paragraph)?.[1];
      assert.ok(lineSpacing === undefined || lineSpacing === "240", `${path.basename(filePath)}: ${text}`);
    }
  }
});

test("recipient distribution block uses the versioned placeholder and single-line default", () => {
  let recipientCount = 0;

  for (const filePath of civilTemplatePaths) {
    for (const paragraph of documentParagraphXmls(filePath)) {
      const text = [...paragraph.matchAll(/<w:t(?: [^>]*)?>([\s\S]*?)<\/w:t>/g)]
        .map((match) => match[1])
        .join("")
        .trim();
      if (!text.startsWith("- {NOI_NHAN}")) continue;

      recipientCount += 1;
      const lineSpacing = /\bw:line="(\d+)"/.exec(paragraph)?.[1];
      assert.ok(lineSpacing === undefined || lineSpacing === "240", `${path.basename(filePath)}: ${text}`);
    }
  }

  assert.ok(recipientCount >= 10);
});

test("IEMM header rules use a thin line weight", () => {
  for (const filePath of civilTemplatePaths) {
    if (path.basename(filePath).includes("sample")) continue;
    const headerXml = firstDocumentTableXml(filePath);
    const rules = [...headerXml.matchAll(/<w:pBdr>([\s\S]*?)<\/w:pBdr>/g)].map(([, rule]) => rule);
    assert.equal(rules.length, 2, `${path.relative(process.cwd(), filePath)} should keep the two versioned header rules`);
    for (const rule of rules) {
      assert.match(rule, /<w:bottom\b[^>]*w:val="single"[^>]*w:sz="4"[^>]*w:space="2"[^>]*w:color="000000"/);
    }
  }
});

test("document-number placeholders use the declared number token and symbol suffix", () => {
  let numberPlaceholderCount = 0;
  for (const filePath of civilTemplatePaths) {
    for (const paragraphText of documentParagraphTexts(filePath).filter((text) => text.startsWith("Số:"))) {
      numberPlaceholderCount += 1;
      assert.match(paragraphText, /^Số: \{SO_VAN_BAN\}(?:\/\S+|\s+Ngày: \{NGAY_THANG\})$/, path.relative(process.cwd(), filePath));
      assert.doesNotMatch(paragraphText, /…/, path.relative(process.cwd(), filePath));
    }
  }
  assert.ok(numberPlaceholderCount >= 10);
});

test("number uses the left number/date column and V/v stays in the subject paragraph", () => {
  let numberCount = 0;
  const vvFiles: string[] = [];

  for (const filePath of civilTemplatePaths) {
    const tableXml = documentTableXmls(filePath).find((candidate) => candidate.includes("Số:"));
    if (!tableXml) continue;
    const numberTable = tableXml;
    const numberCell = tableCellXmls(numberTable).find((cellXml) => cellXml.includes("Số:"));
    assert.ok(numberCell, `${filePath} must place Số in a table cell`);

    const numberParagraph = numberCell.match(/<w:p\b[\s\S]*?<w:t[^>]*>Số:/)?.[0];
    assert.ok(numberParagraph, `${filePath} must expose the Số paragraph`);
    assert.match(numberParagraph, /<w:jc\s+w:val="left"\s*\/>/, path.relative(process.cwd(), filePath));
    numberCount += 1;

    const paragraphs = cellParagraphTexts(numberCell);
    const numberIndex = paragraphs.findIndex((text) => text.startsWith("Số:"));
    const documentParagraphs = documentParagraphTexts(filePath);
    if (documentParagraphs.some((text) => text.startsWith("V/v"))) {
      vvFiles.push(path.basename(filePath));
      assert.notEqual(paragraphs[numberIndex + 1]?.startsWith("V/v"), true, `${filePath} keeps V/v separate from the number/date row`);
      assert.ok(documentParagraphs.some((text) => text.startsWith("V/v")), `${filePath} must retain its V/v subject paragraph`);
    }
  }

  assert.ok(numberCount >= 10);
  assert.deepEqual(vvFiles.sort(), [
    "05-cong-van-hanh-chinh.docx",
    "14-cong-van-dinh-chinh.docx",
    "tvci-cong-van-template.docx",
  ].sort());
});

test("header date area has no underscore rule above the date", () => {
  for (const filePath of civilTemplatePaths) {
    const firstTable = firstDocumentTableXml(filePath);
    const headerCells = tableCellXmls(firstTable);
    if (headerCells.length < 2) continue;
    const rightCell = headerCells[1];
    assert.doesNotMatch(
      rightCell,
      /Header rule|<[^>]*:extent\b[^>]*\bcy="9000"|<w:t[^>]*>_{5,}<\/w:t>/,
      `${path.relative(process.cwd(), filePath)} must not draw a rule above the date`,
    );
  }
});

test("IEMM notice templates use the requested symbol format", () => {
  for (const filePath of civilTemplatePaths.filter((filePath) =>
    [
      "06-thong-bao-noi-bo-vien.docx",
      "iemm-thong-bao-template.docx",
      "tvci-thong-bao-template.docx",
    ].includes(path.basename(filePath)),
  )) {
    const numberText = documentParagraphTexts(filePath).find((text) => text.startsWith("Số:"));
    assert.match(numberText ?? "", /^Số: \{SO_VAN_BAN\}\/TB-VCNM$/, path.relative(process.cwd(), filePath));
  }
});

test("generated addressee and distribution placeholders retain their left-aligned layout", () => {
  let addresseeCount = 0;
  let distributionCount = 0;
  for (const filePath of civilTemplatePaths) {
    const paragraphXmls = documentParagraphXmls(filePath);
    for (const paragraph of paragraphXmls) {
      const text = cellParagraphTexts(paragraph)[0] ?? "";
      if (text.startsWith("Kính gửi:")) {
        addresseeCount += 1;
        assert.match(text, /^Kính gửi: \{(?:NOI_NHAN|KINH_GUI)\}$/);
        assert.match(paragraph, /<w:jc\s+w:val="left"\s*\/>/);
        assert.match(paragraph, /<w:ind\s+w:firstLine="0"\s*\/>/);
      }
      if (text.startsWith("- {NOI_NHAN}")) {
        distributionCount += 1;
        assert.match(paragraph, /<w:jc\s+w:val="left"\s*\/>/);
      }
    }
  }
  assert.ok(addresseeCount >= 3, "the supported addressee templates keep one inline recipient placeholder");
  assert.ok(distributionCount >= 10, "the supported templates keep a distribution-list placeholder");
});

test("Party starter template keeps its separate document identity", () => {
  const partyXml = new AdmZip(path.join(templateRoot, "dang-sample.docx"))
    .getEntry("word/document.xml")
    ?.getData()
    .toString("utf8");
  assert.ok(partyXml);
  assert.match(partyXml, /ĐẢNG CỘNG SẢN VIỆT NAM/);
});
