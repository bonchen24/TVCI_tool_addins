import { autoFitTableToWindow, cleanBlankPagesSafe } from '../../src/word/page-toolkit.service';
import { applyInversePatches, selectParagraphByTargetId } from '../../src/word/formatting.service';
import type { ParagraphSnapshot } from '../../src/rules/models';

describe('Button Handlers & Toolkit Services', () => {
  let activeContext: any;
  let previousWord: any;

  const makeParagraph = (
    text: string,
    ooxml: string | undefined,
    options: { inTable?: boolean; inContentControl?: boolean } = {},
  ) => ({
    text,
    load: jest.fn(),
    getOoxml: ooxml === undefined ? undefined : jest.fn().mockReturnValue({ value: ooxml }),
    parentTableOrNullObject: {
      isNullObject: !options.inTable,
      load: jest.fn(),
    },
    parentContentControlOrNullObject: {
      isNullObject: !options.inContentControl,
      load: jest.fn(),
    },
    delete: jest.fn(),
  });

  const makeSelection = (tables: any[] = [], parentTable?: any) => ({
    tables: {
      items: tables,
      load: jest.fn(),
      getFirstOrNullObject: jest.fn().mockReturnValue(
        tables[0] ?? { isNullObject: true, load: jest.fn() },
      ),
    },
    parentTableOrNullObject: parentTable ?? { isNullObject: true, load: jest.fn() },
  });

  beforeEach(() => {
    activeContext = {
      document: {
        body: {
          paragraphs: {
            items: [],
            load: jest.fn(),
          },
          tables: {
            items: [],
            load: jest.fn(),
          },
        },
        getSelection: jest.fn(),
      },
      sync: jest.fn().mockResolvedValue(undefined),
    };

    previousWord = (globalThis as any).Word;
    (globalThis as any).Word = {
      run: jest.fn(async (cb) => cb(activeContext)),
      Alignment: {
        left: 'Left',
        centered: 'Centered',
        right: 'Right',
        justified: 'Justified',
      },
      UnderlineType: {
        none: 'None',
        single: 'Single',
      },
    };
  });

  afterEach(() => {
    (globalThis as any).Word = previousWord;
  });

  describe('autoFitTableToWindow', () => {
    it('uses selection table when directly selected', async () => {
      const tableMock = {
        autoFitWindow: jest.fn(),
        load: jest.fn(),
        isNullObject: false,
      };
      activeContext.document.getSelection.mockReturnValue(makeSelection([tableMock]));

      const result = await autoFitTableToWindow();
      expect(result).toBe(true);
      expect(tableMock.autoFitWindow).toHaveBeenCalled();
    });

    it('falls back to parentTableOrNullObject when cursor is inside a cell', async () => {
      const parentTable = {
        autoFitWindow: jest.fn(),
        load: jest.fn(),
        isNullObject: false,
      };
      activeContext.document.getSelection.mockReturnValue(makeSelection([], parentTable));

      const result = await autoFitTableToWindow();
      expect(result).toBe(true);
      expect(parentTable.autoFitWindow).toHaveBeenCalled();
    });

    it('returns false when no table is selected or found', async () => {
      activeContext.document.getSelection.mockReturnValue(makeSelection());
      activeContext.document.body.tables.items = [];

      const result = await autoFitTableToWindow();
      expect(result).toBe(false);
    });

    it('does not autofit a document table when the selection is outside every table', async () => {
      const unrelatedTable = {
        autoFitWindow: jest.fn(),
        load: jest.fn(),
      };
      activeContext.document.getSelection.mockReturnValue(makeSelection());
      activeContext.document.body.tables.items = [unrelatedTable];

      const result = await autoFitTableToWindow();

      expect(result).toBe(false);
      expect(unrelatedTable.autoFitWindow).not.toHaveBeenCalled();
    });

    it('does not choose a table when the selection contains multiple tables', async () => {
      const firstTable = { autoFitWindow: jest.fn(), load: jest.fn() };
      const secondTable = { autoFitWindow: jest.fn(), load: jest.fn() };
      activeContext.document.getSelection.mockReturnValue(makeSelection([firstTable, secondTable]));

      const result = await autoFitTableToWindow();

      expect(result).toBe(false);
      expect(firstTable.autoFitWindow).not.toHaveBeenCalled();
      expect(secondTable.autoFitWindow).not.toHaveBeenCalled();
    });
  });

  describe('cleanBlankPagesSafe', () => {
    it('never deletes the only remaining paragraph in a blank document', async () => {
      const singleParagraph = makeParagraph('', '<w:p/>');
      activeContext.document.body.paragraphs.items = [singleParagraph];

      const deleted = await cleanBlankPagesSafe();
      expect(deleted).toBe(0);
      expect(singleParagraph.delete).not.toHaveBeenCalled();
    });

    it('safely deletes trailing empty paragraphs when multiple paragraphs exist', async () => {
      const contentParagraph = makeParagraph('Nội dung văn bản chính', '<w:p><w:r><w:t>Nội dung</w:t></w:r></w:p>');
      const trailingBlank1 = makeParagraph('', '<w:p/>');
      const trailingBlank2 = makeParagraph('', '<w:p><w:r><w:t></w:t></w:r></w:p>');
      activeContext.document.body.paragraphs.items = [contentParagraph, trailingBlank1, trailingBlank2];

      const deleted = await cleanBlankPagesSafe();
      expect(deleted).toBe(2);
      expect(trailingBlank1.delete).toHaveBeenCalled();
      expect(trailingBlank2.delete).toHaveBeenCalled();
      expect(contentParagraph.delete).not.toHaveBeenCalled();
    });

    it('deletes a plain empty paragraph with Word identity metadata in Flat OPC OOXML', async () => {
      const bodyParagraph = makeParagraph('Keep me', '<w:p><w:r><w:t>Keep me</w:t></w:r></w:p>');
      const plainParagraph = makeParagraph(
        '',
        '<pkg:package><pkg:part><w:document><w:body><w:p xmlns:w="word" xmlns:w14="word14" w:rsidR="12345678" w:rsidRDefault="87654321" w14:paraId="00000001" w14:textId="00000002"><w:r w:rsidR="12345678"><w:t xml:space="preserve"></w:t></w:r></w:p></w:body></w:document></pkg:part></pkg:package>',
      );
      activeContext.document.body.paragraphs.items = [bodyParagraph, plainParagraph];

      const deleted = await cleanBlankPagesSafe();

      expect(deleted).toBe(1);
      expect(plainParagraph.delete).toHaveBeenCalled();
    });

    it.each([
      ['manual page break', '<w:p><w:r><w:br w:type="page"/></w:r></w:p>', {}, ''],
      ['section break', '<w:p><w:pPr><w:sectPr/></w:pPr></w:p>', {}, ''],
      ['paragraph formatting', '<w:p><w:pPr><w:spacing w:before="120"/></w:pPr></w:p>', {}, ''],
      ['run formatting', '<w:p><w:r><w:rPr><w:b/></w:rPr><w:t/></w:r></w:p>', {}, ''],
      ['picture', '<w:p><w:r><w:drawing><wp:inline/></w:drawing></w:r></w:p>', {}, ''],
      ['table cell paragraph', '<w:p/>', { inTable: true }, ''],
      ['content control paragraph', '<w:p/>', { inContentControl: true }, ''],
      ['whitespace text', '<w:p><w:r><w:t xml:space="preserve">   </w:t></w:r></w:p>', {}, '   '],
    ])('preserves a trailing paragraph with %s', async (_caseName, ooxml, options, text) => {
      const bodyParagraph = makeParagraph('Keep me', '<w:p><w:r><w:t>Keep me</w:t></w:r></w:p>');
      const protectedParagraph = makeParagraph(text, ooxml, options);
      activeContext.document.body.paragraphs.items = [bodyParagraph, protectedParagraph];

      const deleted = await cleanBlankPagesSafe();

      expect(deleted).toBe(0);
      expect(protectedParagraph.delete).not.toHaveBeenCalled();
    });

    it('preserves a blank paragraph when OOXML evidence is unavailable', async () => {
      const bodyParagraph = makeParagraph('Keep me', '<w:p><w:r><w:t>Keep me</w:t></w:r></w:p>');
      const unsupportedParagraph = makeParagraph('', undefined);
      activeContext.document.body.paragraphs.items = [bodyParagraph, unsupportedParagraph];

      const deleted = await cleanBlankPagesSafe();

      expect(deleted).toBe(0);
      expect(unsupportedParagraph.delete).not.toHaveBeenCalled();
    });
  });

  describe('selectParagraphByTargetId', () => {
    it('returns false gracefully when target is page, missing, or horizontal', async () => {
      expect(await selectParagraphByTargetId('page')).toBe(false);
      expect(await selectParagraphByTargetId('missing:national_emblem')).toBe(false);
      expect(await selectParagraphByTargetId('horizontal:TITLE_ABSTRACT')).toBe(false);
      expect(await selectParagraphByTargetId('')).toBe(false);
    });

    it('selects the paragraph when targetId is valid doc:p:X', async () => {
      const p0 = { select: jest.fn() };
      const p1 = { select: jest.fn() };
      activeContext.document.body.paragraphs.items = [p0, p1];

      const result = await selectParagraphByTargetId('doc:p:1');
      expect(result).toBe(true);
      expect(p1.select).toHaveBeenCalled();
      expect(p0.select).not.toHaveBeenCalled();
    });
  });

  describe('applyInversePatches (Rollback)', () => {
    it('restores previous paragraph formatting from snapshot', async () => {
      const p0 = {
        font: { name: 'Arial', size: 10, bold: false, italic: false, underline: 'None' },
        alignment: 'Left',
        spaceBefore: 0,
        spaceAfter: 0,
        firstLineIndent: 0,
        lineSpacing: 12,
      };
      activeContext.document.body.paragraphs.items = [p0];

      const snapshot: ParagraphSnapshot = {
        id: 'doc:p:0',
        text: 'Đoạn văn',
        fontName: 'Times New Roman',
        fontSize: 13,
        bold: true,
        italic: true,
        underline: false,
        alignment: 'Justified',
        spaceBefore: 2,
        spaceAfter: 2,
        firstLineIndentMm: 10,
        lineSpacingPt: 15.6,
      };

      const restoredCount = await applyInversePatches([snapshot]);
      expect(restoredCount).toBe(1);
      expect(p0.font.name).toBe('Times New Roman');
      expect(p0.font.size).toBe(13);
      expect(p0.font.bold).toBe(true);
      expect(p0.font.italic).toBe(true);
      expect(p0.alignment).toBe('Justified');
      expect(p0.spaceBefore).toBe(2);
      expect(p0.spaceAfter).toBe(2);
    });
  });
});
