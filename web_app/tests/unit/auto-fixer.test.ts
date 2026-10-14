import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Editor } from '@tiptap/core';
import Document from '@tiptap/extension-document';
import Text from '@tiptap/extension-text';
import Bold from '@tiptap/extension-bold';
import Italic from '@tiptap/extension-italic';
import TextAlign from '@tiptap/extension-text-align';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import { UndoRedo } from '@tiptap/extensions';
import { AdministrativeParagraph } from '@/editor/extensions';
import { tiptapDocToSnapshots } from '@/editor/tiptap-adapter';
import {
  evaluateDocumentRules,
  issueToPatch,
  groupFixableIssues,
  applySafeFixes,
  applySingleFix,
  type ValidationIssue,
  type ParagraphSnapshot,
} from '@/rules';

describe('Auto-Fixer: Safe Formatting Fixes', () => {
  let editor: Editor;

  beforeEach(() => {
    editor = new Editor({
      extensions: [
        Document,
        AdministrativeParagraph,
        Text,
        Bold,
        Italic,
        TextAlign.configure({
          types: ['paragraph'],
          alignments: ['left', 'center', 'right', 'justify'],
        }),
        Table.configure({ resizable: false }),
        TableRow,
        TableCell,
        TableHeader,
        UndoRedo.configure({ depth: 100, newGroupDelay: 500 }),
      ],
      content: '<p>Văn bản thử nghiệm</p>',
    });
  });

  afterEach(() => {
    editor.destroy();
  });

  it('converts validation issues to valid formatting patches', () => {
    const fontIssue: ValidationIssue = {
      id: 'node-0-font',
      ruleId: 'body.fontName',
      targetId: 'node-0',
      paragraphIndex: 0,
      category: 'body',
      message: 'Sai phông chữ',
      severity: 'error',
      status: 'FAIL',
      autoFixable: true,
      actual: 'Arial',
      expected: 'Times New Roman',
      fixValue: 'Times New Roman',
    };
    const patch = issueToPatch(fontIssue);
    expect(patch.fontName).toBe('Times New Roman');
    expect(patch.paragraphIndex).toBe(0);

    const alignIssue: ValidationIssue = {
      id: 'node-1-align',
      ruleId: 'body.alignment',
      targetId: 'node-1',
      paragraphIndex: 1,
      category: 'body',
      message: 'Sai căn lề',
      severity: 'error',
      status: 'FAIL',
      autoFixable: true,
      actual: 'Left',
      expected: 'Justified',
      fixValue: 'Justified',
    };
    const alignPatch = issueToPatch(alignIssue);
    expect(alignPatch.alignment).toBe('Justified');

    const indentIssue: ValidationIssue = {
      id: 'node-1-indent',
      ruleId: 'body.firstLineIndentMm',
      targetId: 'node-1',
      paragraphIndex: 1,
      category: 'body',
      message: 'Sai thụt đầu dòng',
      severity: 'error',
      status: 'FAIL',
      autoFixable: true,
      actual: 0,
      expected: 10,
      fixValue: 10,
    };
    const indentPatch = issueToPatch(indentIssue);
    expect(indentPatch.firstLineIndentMm).toBe(10);
  });

  it('groups multiple fixable issues for the same paragraph node', () => {
    const issues: ValidationIssue[] = [
      {
        id: 'node-2-font',
        ruleId: 'body.fontName',
        targetId: 'node-2',
        paragraphIndex: 2,
        category: 'body',
        message: 'Sai phông',
        severity: 'error',
        status: 'FAIL',
        autoFixable: true,
        actual: 'Calibri',
        expected: 'Times New Roman',
      },
      {
        id: 'node-2-size',
        ruleId: 'body.fontSize',
        targetId: 'node-2',
        paragraphIndex: 2,
        category: 'body',
        message: 'Sai cỡ',
        severity: 'error',
        status: 'FAIL',
        autoFixable: true,
        actual: 16,
        expected: 13,
      },
      {
        id: 'missing-text',
        ruleId: 'missing:author',
        targetId: 'missing:author',
        category: 'body',
        message: 'Thiếu tác giả',
        severity: 'error',
        status: 'MISSING',
        autoFixable: false,
        actual: 'Không có',
        expected: 'Tác giả',
      },
    ];

    const patchMap = groupFixableIssues(issues);
    expect(patchMap.size).toBe(1);
    const node2Patch = patchMap.get(2);
    expect(node2Patch).toBeDefined();
    expect(node2Patch?.fontName).toBe('Times New Roman');
    expect(node2Patch?.fontSize).toBe(13);
  });

  it('applies formatting fixes without changing paragraph text', () => {
    // Document with standard administrative structure but broken formatting
    const docContent = `
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">Độc lập - Tự do - Hạnh phúc</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">Số: 12/TB-TVCI</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">Hà Nội, ngày 29 tháng 9 năm 2026</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">THÔNG BÁO</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">Về việc chuẩn hóa toàn bộ văn bản</p>
      <p style="font-family: Arial; font-size: 16pt; text-align: left; text-indent: 0mm; line-height: 1.8;">Thực hiện công tác rà soát thể thức theo Nghị định 30/2020/NĐ-CP, toàn bộ các quy cách cần được tự động chỉnh sửa an toàn.</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">GIÁM ĐỐC</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">Nguyễn Văn A</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">Nơi nhận: Như trên</p>
    `;

    editor.commands.setContent(docContent);

    // Initial audit: should have multiple formatting errors
    const initialSnapshots = tiptapDocToSnapshots(editor.getJSON());
    const initialSummary = evaluateDocumentRules(initialSnapshots, 'NĐ30_TVCI');
    expect(initialSummary.healthScore).toBeLessThan(70);
    expect(initialSummary.issues.length).toBeGreaterThan(0);
    const originalText = initialSnapshots.map((snapshot) => snapshot.text);

    // Apply safe fixes
    const fixResult = applySafeFixes(editor, initialSummary.issues);
    expect(fixResult.appliedCount).toBeGreaterThan(0);

    const fixedSnapshots = tiptapDocToSnapshots(editor.getJSON());
    expect(fixedSnapshots.map((snapshot) => snapshot.text)).toEqual(originalText);

  });

  it('applies single issue fix without modifying other nodes', () => {
    editor.commands.setContent(`
      <p style="font-family: Arial; font-size: 16pt;">Đoạn văn 1</p>
      <p style="font-family: Arial; font-size: 16pt;">Đoạn văn 2</p>
    `);

    const issue: ValidationIssue = {
      id: 'node-0-font',
      ruleId: 'body.fontName',
      targetId: 'node-0',
      paragraphIndex: 0,
      category: 'body',
      message: 'Sai phông',
      severity: 'error',
      status: 'FAIL',
      autoFixable: true,
      actual: 'Arial',
      expected: 'Times New Roman',
      fixValue: 'Times New Roman',
    };

    const success = applySingleFix(editor, issue);
    expect(success).toBe(true);

    const snapshots = tiptapDocToSnapshots(editor.getJSON());
    expect(snapshots[0].fontName).toBe('Times New Roman');
    expect(snapshots[1].fontName).toBe('Arial');
  });

  it('converts text punctuation issue to textReplacement patch and applies fix', () => {
    editor.commands.setContent('<p>Kính gửi Ban Giám đốc</p>');
    const initialSnapshots = tiptapDocToSnapshots(editor.getJSON());
    const initialSummary = evaluateDocumentRules(initialSnapshots, 'NĐ30_TVCI');
    const colonIssue = initialSummary.issues.find((i) => i.ruleId === 'text.addressee.colon');
    expect(colonIssue).toBeDefined();
    expect(colonIssue?.autoFixable).toBe(true);
    expect(colonIssue?.fixValue).toBe('Kính gửi: Ban Giám đốc');

    const patch = issueToPatch(colonIssue!);
    expect(patch.paragraphIndex).toBe(0);
    expect(patch.textReplacement).toBe('Kính gửi: Ban Giám đốc');

    const success = applySingleFix(editor, colonIssue!);
    expect(success).toBe(true);

    const updatedSnapshots = tiptapDocToSnapshots(editor.getJSON());
    expect(updatedSnapshots[0].text).toBe('Kính gửi: Ban Giám đốc');

    // Re-evaluating should resolve the colon issue
    const recheckedSummary = evaluateDocumentRules(updatedSnapshots, 'NĐ30_TVCI');
    const unresolvedColonIssue = recheckedSummary.issues.find((i) => i.ruleId === 'text.addressee.colon');
    expect(unresolvedColonIssue).toBeUndefined();
  });

  it('preserves punctuation text when applying bulk formatting fixes', () => {
    const docContent = `
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">Độc lập - Tự do - Hạnh phúc</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">Số: 12/TB-TVCI</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">Hà Nội, ngày 29 tháng 9 năm 2026</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">THÔNG BÁO</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">Về việc chuẩn hóa toàn bộ văn bản</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">Kính gửi Ban Giám đốc</p>
      <p style="font-family: Arial; font-size: 16pt; text-align: left; text-indent: 0mm; line-height: 1.8;">Thực hiện công tác rà soát thể thức theo Nghị định 30/2020/NĐ-CP, toàn bộ các quy cách cần được tự động chỉnh sửa an toàn.</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">GIÁM ĐỐC</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">Nguyễn Văn A</p>
      <p style="font-family: Arial; font-size: 10pt; text-align: left;">Nơi nhận Như trên</p>
    `;

    editor.commands.setContent(docContent);

    // Initial audit: verify punctuation issues exist alongside format issues
    const initialSnapshots = tiptapDocToSnapshots(editor.getJSON());
    const initialSummary = evaluateDocumentRules(initialSnapshots, 'NĐ30_TVCI');
    const originalText = initialSnapshots.map((snapshot) => snapshot.text);
    expect(initialSummary.healthScore).toBeLessThan(70);
    expect(initialSummary.issues.some((i) => i.ruleId === 'text.addressee.colon')).toBe(true);
    expect(initialSummary.issues.some((i) => i.ruleId === 'text.recipients.colon')).toBe(true);

    // Apply safe fixes in a single atomic transaction
    const fixResult = applySafeFixes(editor, initialSummary.issues);
    expect(fixResult.appliedCount).toBeGreaterThan(0);

    const fixedSnapshots = tiptapDocToSnapshots(editor.getJSON());
    expect(fixedSnapshots.map((snapshot) => snapshot.text)).toEqual(originalText);

  });

  it('fails closed on invalid or unresolved fixes and applies one undoable formatting transaction', () => {
    editor.commands.setContent(`
      <p style="font-family: Arial">Decision 01/QD-TVCI by Nguyen Van A</p>
      <p style="text-align: left">Second paragraph stays readable</p>
      <table><tbody><tr><td><p>Table cell content 02</p></td></tr></tbody></table>
    `);
    const makeIssue = (overrides: Partial<ValidationIssue> = {}): ValidationIssue => ({
      id: 'node-0-fontName',
      ruleId: 'body.fontName',
      targetId: 'node-0',
      paragraphIndex: 0,
      category: 'body',
      message: 'Formatting mismatch',
      severity: 'error',
      status: 'FAIL',
      autoFixable: true,
      actual: 'Arial',
      expected: 'Times New Roman',
      ...overrides,
    });
    const before = editor.getJSON();
    const issues: ValidationIssue[] = [
      makeIssue(),
      makeIssue({
        id: 'node-1-alignment',
        ruleId: 'body.alignment',
        targetId: 'node-1',
        paragraphIndex: 1,
        actual: 'Left',
        expected: 'Justified',
        fixValue: 'Justified',
      }),
      makeIssue({
        id: 'node-0-text',
        ruleId: 'text.addressee.colon',
        actual: 'Decision 01/QD-TVCI by Nguyen Van A',
        expected: 'Decision: 01/QD-TVCI by Nguyen Van A',
        fixValue: 'Decision: 01/QD-TVCI by Nguyen Van A',
      }),
      makeIssue({
        id: 'node-0-invalid-alignment',
        ruleId: 'body.alignment',
        actual: 'Left',
        expected: 'Diagonal',
        fixValue: 'Diagonal',
      }),
      makeIssue({
        id: 'node-0-without-target',
        targetId: 'missing:author',
        paragraphIndex: undefined,
      }),
      makeIssue({
        id: 'node-9-missing-node',
        targetId: 'node-9',
        paragraphIndex: 9,
      }),
      makeIssue({
        id: 'node-0-noop-bold',
        ruleId: 'component.body.bold',
        actual: false,
        expected: false,
        fixValue: false,
      }),
      makeIssue({
        id: 'page-margins',
        ruleId: 'PAGE_MARGINS',
        targetId: 'page',
        paragraphIndex: undefined,
        expected: 20,
        fixValue: 20,
      }),
    ];

    expect(issueToPatch(issues[3]).alignment).toBeUndefined();
    expect(issueToPatch(issues[4])).toEqual({});
    expect(issueToPatch(issues[7])).toEqual({});
    expect(groupFixableIssues(issues).get(0)?.textReplacement).toBeUndefined();
    expect(applySingleFix(editor, issues[3])).toBe(false);
    expect(applySingleFix(editor, issues[4])).toBe(false);

    const result = applySafeFixes(editor, issues);

    expect(result).toEqual({ appliedCount: 2, fixedNodeCount: 2 });
    expect(tiptapDocToSnapshots(editor.getJSON()).map((snapshot) => snapshot.text)).toEqual([
      'Decision 01/QD-TVCI by Nguyen Van A',
      'Second paragraph stays readable',
      'Table cell content 02',
    ]);
    expect(editor.getJSON().content?.[2]?.type).toBe('table');
    expect(tiptapDocToSnapshots(editor.getJSON())[0].fontName).toBe('Times New Roman');
    expect(tiptapDocToSnapshots(editor.getJSON())[1].alignment).toBe('Justified');

    expect(editor.commands.undo()).toBe(true);
    expect(editor.getJSON()).toEqual(before);
  });

  it('preserves existing text marks when replacing punctuation', () => {
    editor.commands.setContent('<p><b>Kính gửi Ban Giám đốc</b></p>');
    const colonIssue: ValidationIssue = {
      id: 'node-0-colon',
      ruleId: 'text.addressee.colon',
      targetId: 'node-0',
      paragraphIndex: 0,
      category: 'recipients',
      componentType: 'ADDRESSEE',
      message: 'Thiếu dấu hai chấm',
      severity: 'error',
      status: 'FAIL',
      autoFixable: true,
      actual: 'Kính gửi Ban Giám đốc',
      expected: 'Kính gửi: Ban Giám đốc',
      fixValue: 'Kính gửi: Ban Giám đốc',
    };

    const success = applySingleFix(editor, colonIssue);
    expect(success).toBe(true);

    const snapshots = tiptapDocToSnapshots(editor.getJSON());
    expect(snapshots[0].text).toBe('Kính gửi: Ban Giám đốc');
    expect(snapshots[0].bold).toBe(true);
  });
});
