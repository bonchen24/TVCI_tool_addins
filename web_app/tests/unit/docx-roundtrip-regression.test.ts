import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import type { JSONContent } from '@/docx';
import { exportDocx, importDocx } from '@/docx';

function textOf(node: JSONContent): string {
  if (node.type === 'text') return node.text || '';
  return (node.content || []).map(textOf).join('');
}

describe('DOCX round-trip regression', () => {
  it('preserves Vietnamese content, formatting, heading levels, blank paragraphs, and table data', async () => {
    const source: JSONContent = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Văn bản tiếng Việt: ' },
            { type: 'text', text: 'đậm', marks: [{ type: 'bold' }] },
            { type: 'text', text: ' và ' },
            { type: 'text', text: 'nghiêng', marks: [{ type: 'italic' }] },
          ],
        },
        {
          type: 'heading',
          attrs: { level: 1 },
          content: [{ type: 'text', text: '1. MỤC TIÊU' }],
        },
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: '1.1. Phạm vi áp dụng' }],
        },
        { type: 'paragraph' },
        {
          type: 'table',
          content: [
            {
              type: 'tableRow',
              content: [
                {
                  type: 'tableCell',
                  attrs: { colspan: 2, colwidth: [120, 180] },
                  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Ô gộp hàng đầu' }] }],
                },
                {
                  type: 'tableCell',
                  attrs: { colwidth: [200] },
                  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Cột thứ ba' }] }],
                },
              ],
            },
            {
              type: 'tableRow',
              content: [
                {
                  type: 'tableCell',
                  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hàng hai, cột một' }] }],
                },
                {
                  type: 'tableCell',
                  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hàng hai, cột hai' }] }],
                },
                {
                  type: 'tableCell',
                  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hàng hai, cột ba' }] }],
                },
              ],
            },
          ],
        },
      ],
    };

    const buffer = (await exportDocx(source, { outputType: 'buffer' })) as Buffer;
    const zip = await JSZip.loadAsync(buffer);
    const documentXml = await zip.file('word/document.xml')!.async('string');
    const roundTripped = await importDocx(buffer);
    const blocks = roundTripped.content || [];

    const normalizedBlocks = blocks.map((block) => {
      if (block.type === 'table') {
        return {
          type: 'table',
          rows: (block.content || []).map((row) =>
            (row.content || []).map((cell) => ({
              text: textOf(cell),
              colspan: cell.attrs?.colspan ?? 1,
            }))
          ),
        };
      }

      return {
        type: block.type,
        ...(block.type === 'heading' ? { level: block.attrs?.level } : {}),
        text: textOf(block),
      };
    });

    expect(normalizedBlocks).toEqual([
      { type: 'paragraph', text: 'Văn bản tiếng Việt: đậm và nghiêng' },
      { type: 'heading', level: 1, text: '1. MỤC TIÊU' },
      { type: 'heading', level: 2, text: '1.1. Phạm vi áp dụng' },
      { type: 'paragraph', text: '' },
      {
        type: 'table',
        rows: [
          [
            { text: 'Ô gộp hàng đầu', colspan: 2 },
            { text: 'Cột thứ ba', colspan: 1 },
          ],
          [
            { text: 'Hàng hai, cột một', colspan: 1 },
            { text: 'Hàng hai, cột hai', colspan: 1 },
            { text: 'Hàng hai, cột ba', colspan: 1 },
          ],
        ],
      },
    ]);

    const formattedParagraph = blocks[0];
    expect(formattedParagraph.content?.find((node) => node.text === 'đậm')?.marks).toContainEqual({ type: 'bold' });
    expect(formattedParagraph.content?.find((node) => node.text === 'nghiêng')?.marks).toContainEqual({ type: 'italic' });

    // The exporter writes gridSpan, but the importer currently drops it; restore colspan in src/docx/importer.ts.
    expect(documentXml).toContain('<w:gridSpan w:val="2"');
  });
});
