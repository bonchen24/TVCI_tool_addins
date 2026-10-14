import { describe, expect, it } from 'vitest';
import type { JSONContent } from '@tiptap/core';
import {
  calculateAdminRuleWidthPt,
  getAdminRuleAvailableWidthPt,
  normalizeAdminRuleWidths,
} from '@/formatting/admin-rules';

describe('Administrative rule sizing', () => {
  it('uses distinct statutory ratios for agency, motto, and abstract rules', () => {
    const reference = 'xxxxxxxxxx';
    const options = { fontSizePt: 10, maxWidthPt: 100 };

    const agency = calculateAdminRuleWidthPt('AGENCY', reference, options);
    const motto = calculateAdminRuleWidthPt('MOTTO', reference, options);
    const abstract = calculateAdminRuleWidthPt('ABSTRACT', reference, options);

    expect(agency).toBe(20);
    expect(motto).toBe(50);
    expect(abstract).toBe(20);
  });

  it('uses the longest wrapped line and never exceeds the containing cell', () => {
    const width = calculateAdminRuleWidthPt('MOTTO', 'short\nxxxxxxxxxx', {
      fontSizePt: 10,
      maxWidthPt: 15,
    });

    expect(width).toBe(15);
  });

  it('measures table rules within the editor cell content area', () => {
    expect(getAdminRuleAvailableWidthPt({
      type: 'tableCell',
      attrs: { colwidth: [250] },
    })).toBe(181.5);
  });

  it('migrates legacy percentages from the corresponding neighboring text without changing rule kinds', () => {
    const legacyDoc: JSONContent = {
      type: 'doc',
      content: [
        {
          type: 'table',
          content: [
            {
              type: 'tableRow',
              content: [
                {
                  type: 'tableCell',
                  attrs: { colwidth: [200], cellType: 'header-left' },
                  content: [
                    { type: 'paragraph', attrs: { fontSize: 12 }, content: [{ type: 'text', text: 'PARENT AGENCY' }] },
                    { type: 'paragraph', attrs: { fontSize: 12 }, content: [{ type: 'text', text: 'ISSUING AGENCY', marks: [{ type: 'bold' }] }] },
                    { type: 'paragraph', attrs: { fontSize: 11 }, content: [{ type: 'text', text: 'Department' }] },
                    { type: 'adminRule', attrs: { kind: 'AGENCY', widthPercent: 40 } },
                  ],
                },
                {
                  type: 'tableCell',
                  attrs: { colwidth: [300], cellType: 'header-right' },
                  content: [
                    { type: 'paragraph', attrs: { fontSize: 13 }, content: [{ type: 'text', text: 'xxxxxxxxxx', marks: [{ type: 'bold' }] }] },
                    { type: 'adminRule', attrs: { kind: 'MOTTO', widthPercent: 95 } },
                  ],
                },
              ],
            },
          ],
        },
        { type: 'paragraph', attrs: { fontSize: 13 }, content: [{ type: 'text', text: 'xxxxxxxxxx' }] },
        { type: 'adminRule', attrs: { kind: 'ABSTRACT', widthPercent: 35 } },
      ],
    };

    const normalized = normalizeAdminRuleWidths(legacyDoc);
    const serialized = JSON.stringify(normalized);
    const rules: JSONContent[] = [];
    const visit = (node: JSONContent) => {
      if (node.type === 'adminRule') rules.push(node);
      for (const child of node.content || []) visit(child);
    };
    visit(normalized);

    expect(rules.map((rule) => rule.attrs?.kind)).toEqual(['AGENCY', 'MOTTO', 'ABSTRACT']);
    expect(rules.map((rule) => rule.attrs?.widthPt)).toEqual([37.1, 66.3, 26]);
    expect(serialized).not.toContain('widthPercent');
    expect(JSON.stringify(legacyDoc)).toContain('widthPercent');
  });
});
