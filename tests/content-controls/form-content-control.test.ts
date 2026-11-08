import { getTemplateFormSchemaByDocumentType } from "../../src/templates/form-schema";
import {
  applyTemplateFormToWord,
  planTemplateFormContentControlUpdates,
  replaceInlineAddresseePlaceholder,
  preserveInlineAddresseeLabel,
  normalizeTemplateAddresseeValue,
  preserveTemplateSubjectLabel,
  preserveTemplateDocumentNumber,
  isUnusedTemplateBodyInstruction,
} from "../../src/word/form-content-control.service";

type MockDocumentCell = {
  text: string;
  location?: "body" | "table";
  style?: string;
  numbering?: { listId: number; level: number };
};

function mockWordDocument(cells: MockDocumentCell[]) {
  const searchCalls: string[] = [];
  const rangeInsertions: Array<{ token: string; text: string; location: string }> = [];
  const paragraphInsertions: string[] = [];

  const body = {
    search: jest.fn((token: string) => {
      searchCalls.push(token);
      const items = cells.flatMap((cell) => {
        const matches = [];
        let cursor = 0;
        while (cursor < cell.text.length) {
          const index = cell.text.indexOf(token, cursor);
          if (index < 0) break;
          matches.push({
            insertText: jest.fn((text: string, location: string) => {
              const currentIndex = cell.text.indexOf(token);
              if (currentIndex >= 0) {
                cell.text = `${cell.text.slice(0, currentIndex)}${text}${cell.text.slice(currentIndex + token.length)}`;
              }
              rangeInsertions.push({ token, text, location });
            }),
          });
          cursor = index + token.length;
        }
        return matches;
      });
      return { items, load: jest.fn() };
    }),
    paragraphs: {
      items: cells.map((cell) => ({
        get text() { return cell.text; },
        insertText: jest.fn((text: string, _location: string) => {
          paragraphInsertions.push(text);
          cell.text = text;
          cell.numbering = undefined;
        }),
      })),
      load: jest.fn(),
    },
  };
  const contentControls = { items: [], load: jest.fn() };
  const fakeContext = {
    document: { body, contentControls },
    sync: jest.fn(async () => undefined),
  };
  const word = {
    run: jest.fn(async (callback: (context: typeof fakeContext) => unknown) => callback(fakeContext)),
    InsertLocation: { replace: "replace" },
  };
  Object.defineProperty(globalThis, "Word", { configurable: true, value: word });

  return { cells, context: fakeContext, searchCalls, rangeInsertions, paragraphInsertions };
}

afterEach(() => {
  delete (globalThis as unknown as Record<string, unknown>).Word;
});

test("content-control adapter updates only schema tags, ignores layout tags and reports missing fields", () => {
  const schema = getTemplateFormSchemaByDocumentType("Công văn");
  const result = planTemplateFormContentControlUpdates(schema, [
    { id: 1, tag: "SO_KY_HIEU", title: "Số ký hiệu" },
    { id: 2, tag: "TVCI_HRULE:TITLE_ABSTRACT", title: "Đường kẻ" },
    { id: 3, tag: "NOT_IN_SCHEMA", title: "Không được ghi" },
  ], {
    SO_KY_HIEU: "12/CV",
    TRICH_YEU: "V/v mở rộng thử nghiệm",
  });
  expect(result.updates).toEqual([{ id: 1, tag: "SO_KY_HIEU", value: "12/CV" }]);
  expect(result.ignoredLayoutTags).toEqual(["TVCI_HRULE:TITLE_ABSTRACT"]);
  expect(result.unknownTags).toEqual(["NOT_IN_SCHEMA"]);
  expect(result.missingFields.map((field) => field.tag)).toContain("TRICH_YEU");
});

test("inline Kính gửi fallback replaces only the template placeholder and keeps its fixed label", () => {
  expect(replaceInlineAddresseePlaceholder(
    "Kính gửi: [Tên cơ quan, tổ chức hoặc cá nhân nhận văn bản]",
    "Sở Công Thương;",
  )).toBe("Kính gửi: Sở Công Thương;");
});

test("Thông báo addressee content control keeps its fixed Kính gửi label when planned", () => {
  const schema = getTemplateFormSchemaByDocumentType("Thông báo");
  const planned = planTemplateFormContentControlUpdates(schema, [
    { id: 10, tag: "DOI_TUONG_NHAN", title: "Đối tượng nhận" },
  ], { DOI_TUONG_NHAN: "- Công ty TNHH Neway Group;\n• Các cơ quan hữu quan." });
  const update = planned.updates[0];

  expect(update.value).toBe("Công ty TNHH Neway Group;\nCác cơ quan hữu quan.");
  expect(preserveInlineAddresseeLabel(
    "Kính gửi: [Tên cơ quan, tổ chức hoặc cá nhân nhận văn bản]",
    update.value,
  )).toBe("Kính gửi: Công ty TNHH Neway Group;\nCác cơ quan hữu quan.");
});

test("inline Kính gửi fallback does not alter paragraphs without an existing placeholder", () => {
  expect(replaceInlineAddresseePlaceholder("Kính gửi: Sở Công Thương", "Công ty ABC")).toBeNull();
});

test("reapplying an inline addressee keeps the fixed Kính gửi label", () => {
  expect(preserveInlineAddresseeLabel("Kính gửi: Sở Công Thương", "Công ty ABC"))
    .toBe("Kính gửi: Công ty ABC");
});

test("addressee text does not bring AI bullets into a template-owned inline layout", () => {
  expect(normalizeTemplateAddresseeValue("- Bộ Công Thương;\n• Viện trưởng."))
    .toBe("Bộ Công Thương;\nViện trưởng.");
});

test("trích yếu replacement retains only the V/v label already present in the template", () => {
  expect(preserveTemplateSubjectLabel("V/v [trích yếu nội dung công văn]", "Thông báo thời gian thử nghiệm"))
    .toBe("V/v Thông báo thời gian thử nghiệm");
  expect(preserveTemplateSubjectLabel("V/v [trích yếu nội dung công văn]", "V/v: Thông báo thời gian thử nghiệm"))
    .toBe("V/v Thông báo thời gian thử nghiệm");
  expect(preserveTemplateSubjectLabel("[Trích yếu]", "V/v: Thông báo thời gian thử nghiệm"))
    .toBe("V/v: Thông báo thời gian thử nghiệm");
});

test("document number replacement retains its template label and unused fixed suffix", () => {
  expect(preserveTemplateDocumentNumber("Số:         /VCNM-TTTN", "45"))
    .toBe("Số: 45/VCNM-TTTN");
  expect(preserveTemplateDocumentNumber("Số:         /VCNM-TTTN", "45/CV-VCNM"))
    .toBe("Số: 45/CV-VCNM");
  expect(preserveTemplateDocumentNumber("Số:         /VCNM-TTTN", "Số: 45"))
    .toBe("Số: 45/VCNM-TTTN");
});

test("recognizes only standalone template body instructions for cleanup", () => {
  expect(isUnusedTemplateBodyInstruction("[Nội dung do Trung tâm Thử nghiệm chủ trì soạn thảo.]"))
    .toBe(true);
  expect(isUnusedTemplateBodyInstruction("[Kết luận/đề nghị/phối hợp thực hiện.]./."))
    .toBe(true);
  expect(isUnusedTemplateBodyInstruction("Đề nghị đơn vị phối hợp thực hiện công việc."))
    .toBe(false);
});

test("replaces every schema signer token in table cells without changing numbering or values on rerun", async () => {
  const cells: MockDocumentCell[] = [
    { text: "1. Chair: {HO_TEN_CHU_TRI}", numbering: { listId: 7, level: 0 } },
    { text: "2. Secretary: {HO_TEN_THU_KY}", numbering: { listId: 7, level: 0 } },
    { text: "Recorded by {HO_TEN_CHU_TRI}.", numbering: { listId: 7, level: 1 } },
  ];
  const mock = mockWordDocument(cells);
  const schema = getTemplateFormSchemaByDocumentType("Biên bản");
  const values = { HO_TEN_CHU_TRI: "Nguyễn An", HO_TEN_THU_KY: "Trần Bình" };

  const firstResult = await applyTemplateFormToWord(schema, values);
  expect(cells.map((cell) => cell.text)).toEqual([
    "1. Chair: Nguyễn An",
    "2. Secretary: Trần Bình",
    "Recorded by Nguyễn An.",
  ]);
  expect(cells.map((cell) => cell.numbering)).toEqual([
    { listId: 7, level: 0 },
    { listId: 7, level: 0 },
    { listId: 7, level: 1 },
  ]);
  expect(firstResult.missingFields.map((field) => field.tag)).not.toEqual(expect.arrayContaining([
    "HO_TEN_CHU_TRI",
    "HO_TEN_THU_KY",
  ]));

  await applyTemplateFormToWord(schema, values);
  expect(cells.map((cell) => cell.text)).toEqual([
    "1. Chair: Nguyễn An",
    "2. Secretary: Trần Bình",
    "Recorded by Nguyễn An.",
  ]);
  expect(mock.rangeInsertions.map((insertion) => insertion.token)).toEqual([
    "{HO_TEN_CHU_TRI}",
    "{HO_TEN_CHU_TRI}",
    "{HO_TEN_THU_KY}",
  ]);
  expect(mock.rangeInsertions.every((insertion) => insertion.location === "replace")).toBe(true);
  expect(mock.paragraphInsertions).toEqual([]);
});

test("maps KINH_GUI to the schema addressee field and avoids duplicating template labels and bullets", async () => {
  const cells: MockDocumentCell[] = [
    { text: "Kính gửi: {KINH_GUI}" },
    { text: "Nơi nhận: - {NOI_NHAN}" },
  ];
  mockWordDocument(cells);

  await applyTemplateFormToWord(getTemplateFormSchemaByDocumentType("Thông báo"), {
    DOI_TUONG_NHAN: "Kính gửi: Sở Công Thương;",
    NOI_NHAN: "- Lưu: VT, VP",
  });

  expect(cells.map((cell) => cell.text)).toEqual([
    "Kính gửi: Sở Công Thương;",
    "Nơi nhận: - Lưu: VT, VP",
  ]);
});

test("leaves empty schema values and curly tokens outside the schema untouched", async () => {
  const cells: MockDocumentCell[] = [
    { text: "Signer: {HO_TEN_NGUOI_KY}" },
    { text: "Other: {arbitrary}" },
    { text: "Recipient: {NOI_NHAN}" },
  ];
  const mock = mockWordDocument(cells);

  await applyTemplateFormToWord(getTemplateFormSchemaByDocumentType("Thư mời"), {
    NGUOI_KY: "",
    NOI_NHAN: "This field is not in the invitation schema",
  });

  expect(cells.map((cell) => cell.text)).toEqual([
    "Signer: {HO_TEN_NGUOI_KY}",
    "Other: {arbitrary}",
    "Recipient: {NOI_NHAN}",
  ]);
  expect(mock.rangeInsertions).toEqual([]);
  expect(mock.searchCalls).not.toContain("{arbitrary}");
  expect(mock.searchCalls).not.toContain("{NOI_NHAN}");
});

test("maps the canonical full-name signer token to the NGUOI_KY schema field", async () => {
  const cells: MockDocumentCell[] = [{ text: "Signed by: {HO_TEN_NGUOI_KY}" }];
  mockWordDocument(cells);

  await applyTemplateFormToWord(getTemplateFormSchemaByDocumentType("Thư mời"), {
    NGUOI_KY: "Lê Minh",
  });

  expect(cells[0].text).toBe("Signed by: Lê Minh");
});

test("maps Công văn canonical tokens without merging recipients or duplicating number and locality", async () => {
  const cells: MockDocumentCell[] = [
    { text: "Số: {SO_VAN_BAN}/{KY_HIEU}", location: "body", style: "number-style" },
    { text: "Số: {SO_VAN_BAN}/VCNM-{DON_VI_CHU_TRI}", location: "table", style: "number-style" },
    { text: "Quảng Ninh, ngày {NGAY_THANG}", location: "table", style: "date-style" },
    { text: "Kính gửi: {KINH_GUI}", location: "body", style: "recipient-style" },
    { text: "Nơi nhận: - {NOI_NHAN}", location: "table", style: "recipient-style" },
  ];
  const mock = mockWordDocument(cells);

  const result = await applyTemplateFormToWord(getTemplateFormSchemaByDocumentType("Công văn"), {
    SO_KY_HIEU: "Số: 12/VCNM-TTTN",
    NGAY_BAN_HANH: "2026-10-19",
    NOI_NHAN_TRUC_TIEP: "Sở Công Thương;\nViện Kiểm nghiệm",
    NOI_NHAN: "- Lưu: VT, VP",
  });

  expect(cells.map((cell) => cell.text)).toEqual([
    "Số: 12/{KY_HIEU}",
    "Số: 12/VCNM-{DON_VI_CHU_TRI}",
    "Quảng Ninh, ngày 19 tháng 10 năm 2026",
    "Kính gửi: Sở Công Thương;\nViện Kiểm nghiệm",
    "Nơi nhận: - Lưu: VT, VP",
  ]);
  expect(cells.map((cell) => cell.style)).toEqual([
    "number-style",
    "number-style",
    "date-style",
    "recipient-style",
    "recipient-style",
  ]);
  expect(mock.rangeInsertions.every((insertion) => insertion.location === "replace")).toBe(true);
  expect(mock.paragraphInsertions).toEqual([]);
  expect(result.missingFields.map((field) => field.tag)).not.toContain("SO_KY_HIEU");
});

test("prefers a real KINH_GUI schema field over the NOI_NHAN_TRUC_TIEP alias", async () => {
  const baseSchema = getTemplateFormSchemaByDocumentType("Công văn");
  const schema = {
    ...baseSchema,
    fields: [...baseSchema.fields, { ...baseSchema.fields[2], tag: "KINH_GUI", label: "Kính gửi chuẩn" }],
  };
  const cells: MockDocumentCell[] = [{ text: "Kính gửi: {KINH_GUI}" }];
  mockWordDocument(cells);

  await applyTemplateFormToWord(schema, {
    KINH_GUI: "Đơn vị ưu tiên",
    NOI_NHAN_TRUC_TIEP: "Đơn vị alias",
  });

  expect(cells[0].text).toBe("Kính gửi: Đơn vị ưu tiên");
});
