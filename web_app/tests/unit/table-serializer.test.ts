import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import type { JSONContent } from '@/docx';
import { ADMIN_TABLE_DXA, A4_PAGE_GEOMETRY, exportDocx, resolveColumnWidths } from '@/docx';

const makeTable = (
  rows: JSONContent[],
  attrs: Record<string, unknown> = {}
): JSONContent => ({
  type: 'table',
  attrs,
  content: rows,
});

const makeRow = (...cells: JSONContent[]): JSONContent => ({
  type: 'tableRow',
  content: cells,
});

const makeCell = (text: string, attrs: Record<string, unknown> = {}): JSONContent => ({
  type: 'tableCell',
  attrs,
  content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
});

describe('DOCX table serializer column geometry', () => {
  it('resolves merged logical columns, preserves administrative ratios only for two columns, and safely handles corrupt widths', async () => {
    const mergedTable = makeTable([
      makeRow(
        makeCell('Merged first two', { colspan: 2, colwidth: [100, 300] }),
        makeCell('Third', { colwidth: [200] })
      ),
      makeRow(
        makeCell('First', { colwidth: [100] }),
        makeCell('Second', { colwidth: [300] }),
        makeCell('Third', { colwidth: [200] })
      ),
    ]);

    const mergedWidths = resolveColumnWidths(mergedTable);
    expect(mergedWidths).toHaveLength(3);
    expect(mergedWidths.reduce((sum, width) => sum + width, 0)).toBe(A4_PAGE_GEOMETRY.usableWidth);
    expect(mergedWidths).toEqual([1559, 4678, 3118]);

    const regularTable = makeTable([
      makeRow(makeCell('Left', { colwidth: [1] }), makeCell('Right', { colwidth: [3] }))
    ]);
    expect(resolveColumnWidths(regularTable)).toEqual([2339, 7016]);

    const adminHeader = makeTable(
      [makeRow(makeCell('Agency'), makeCell('Motto'))],
      { tableType: 'admin-header' }
    );
    const adminFooter = makeTable(
      [makeRow(makeCell('Recipients'), makeCell('Signer'))],
      { tableType: 'admin-footer' }
    );
    expect(resolveColumnWidths(adminHeader)).toEqual([
      ADMIN_TABLE_DXA.header.left,
      ADMIN_TABLE_DXA.header.right,
    ]);
    expect(resolveColumnWidths(adminFooter)).toEqual([
      ADMIN_TABLE_DXA.footer.left,
      ADMIN_TABLE_DXA.footer.right,
    ]);

    const threeColumnHeader = makeTable(
      [makeRow(
        makeCell('One', { colwidth: [1] }),
        makeCell('Two', { colwidth: [2] }),
        makeCell('Three', { colwidth: [3] })
      )],
      { tableType: 'admin-header' }
    );
    expect(resolveColumnWidths(threeColumnHeader)).toEqual([1559, 3118, 4678]);

    const corruptTable = makeTable([
      makeRow(
        makeCell('Keep this text', { colspan: Number.NaN, colwidth: [Number.NaN, -20] }),
        makeCell('Also safe', { colwidth: [] })
      ),
    ]);
    const safeWidths = resolveColumnWidths(corruptTable, Number.NaN);
    expect(safeWidths).toHaveLength(2);
    expect(safeWidths.every((width) => Number.isFinite(width) && width > 0)).toBe(true);
    expect(safeWidths.reduce((sum, width) => sum + width, 0)).toBe(A4_PAGE_GEOMETRY.usableWidth);

    const narrowTable = makeTable([
      makeRow(
        makeCell('Wide', { colwidth: [1e300] }),
        makeCell('Narrow one', { colwidth: [1] }),
        makeCell('Narrow two', { colwidth: [1] })
      ),
    ]);
    const narrowWidths = resolveColumnWidths(narrowTable, 10);
    expect(narrowWidths.every((width) => Number.isFinite(width) && width > 0)).toBe(true);
    expect(narrowWidths.reduce((sum, width) => sum + width, 0)).toBe(10);

    const mergedDoc: JSONContent = { type: 'doc', content: [mergedTable] };
    const buffer = (await exportDocx(mergedDoc, { outputType: 'buffer' })) as Buffer;
    const zip = await JSZip.loadAsync(buffer);
    const xml = await zip.file('word/document.xml')!.async('string');
    expect(xml).toContain('<w:gridSpan w:val="2"');
    expect(xml).toContain('Merged first two');
    expect(xml).toContain('Third');
    expect(xml).toContain('First');
    expect(xml).toContain('Second');
  });
});
