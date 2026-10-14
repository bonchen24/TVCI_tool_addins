import { describe, it, expect } from 'vitest';
import { Editor } from '@tiptap/core';
import { coreEditorExtensions } from '@/editor/extensions';
import { defaultDocumentState } from '@/editor/schema';
import { tiptapDocToSnapshots } from '@/editor/tiptap-adapter';

describe('Default Administrative Document Schema', () => {
  it('validates default document AST structure against NĐ 30 requirements', () => {
    expect(defaultDocumentState.type).toBe('doc');
    expect(Array.isArray(defaultDocumentState.content)).toBe(true);

    const content = defaultDocumentState.content!;
    expect(content.length).toBeGreaterThanOrEqual(4);

    // Header table verification
    const headerTable = content[0];
    expect(headerTable.type).toBe('table');
    expect(headerTable.attrs?.tableType).toBe('admin-header');
    expect(headerTable.attrs?.isBorderless).toBe(true);
    expect(headerTable.attrs?.columnRatio).toBe('40-60');

    const headerRow = headerTable.content![0];
    expect(headerRow.content).toHaveLength(2);
    expect(headerRow.content![0].attrs?.cellType).toBe('header-left');
    expect(headerRow.content![1].attrs?.cellType).toBe('header-right');

    // Footer table verification
    const footerTable = content[content.length - 1];
    expect(footerTable.type).toBe('table');
    expect(footerTable.attrs?.tableType).toBe('admin-footer');
    expect(footerTable.attrs?.isBorderless).toBe(true);
    expect(footerTable.attrs?.columnRatio).toBe('50-50');

    const footerRow = footerTable.content![0];
    expect(footerRow.content).toHaveLength(2);
    expect(footerRow.content![0].attrs?.cellType).toBe('footer-recipients');
    expect(footerRow.content![1].attrs?.cellType).toBe('footer-signer');
  });

  it('hydrates defaultDocumentState into Tiptap Editor without schema violations', () => {
    const editor = new Editor({
      extensions: coreEditorExtensions,
      content: defaultDocumentState,
    });

    const json = editor.getJSON();
    expect(json.type).toBe('doc');
    expect(json.content?.length).toBe(defaultDocumentState.content?.length);

    // Verify snapshot generation from hydrated editor document
    const snapshots = tiptapDocToSnapshots(json);
    expect(snapshots.length).toBeGreaterThan(5);

    // Check header agency
    const agencySnapshot = snapshots.find((s) =>
      s.text.includes('VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ')
    );
    expect(agencySnapshot).toBeDefined();
    expect(agencySnapshot?.alignment).toBe('Centered');
    expect(agencySnapshot?.bold).toBe(true);

    // Check recipients header
    const recipientsSnapshot = snapshots.find((s) => s.text.includes('Nơi nhận:'));
    expect(recipientsSnapshot).toBeDefined();
    expect(recipientsSnapshot?.bold).toBe(true);
    expect(recipientsSnapshot?.italic).toBe(true);
    expect(recipientsSnapshot?.fontSize).toBe(12);

    editor.destroy();
  });

  it('uses a Công văn draft with visible placeholders instead of issued document details', () => {
    const output = JSON.stringify(defaultDocumentState);
    const paragraphTexts: string[] = [];
    const visit = (node: any) => {
      if (node.type === 'paragraph') {
        paragraphTexts.push((node.content || []).map((child: any) => child.text || '').join(''));
      }
      for (const child of node.content || []) visit(child);
    };
    visit(defaultDocumentState);

    expect(output).toContain('Số, ký hiệu do Văn thư cấp');
    expect(output).toContain('[Địa danh], ngày');
    expect(output).toContain('V/v [Nhập trích yếu nội dung công văn]');
    expect(output).toContain('[Họ và tên người có thẩm quyền ký]');
    expect(output).not.toContain('125/VCNM-TTTN');
    expect(output).not.toContain('ngày 09 tháng 9 năm 2026');
    expect(output).not.toContain('Phạm Hồng Thái');
    expect(output).not.toContain('TUQ. VIỆN TRƯỞNG');
    expect(output).not.toMatch(/CÔNG VĂN/);
    expect(paragraphTexts.every((text) => text.trim().length > 0)).toBe(true);
  });
});
