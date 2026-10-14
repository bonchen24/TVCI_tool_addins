import {
  Table,
  TableRow,
  TableCell,
  Paragraph,
  BorderStyle,
  WidthType,
  AlignmentType,
  VerticalAlign,
} from 'docx';
import type { JSONContent } from './types';
import {
  ADMIN_TABLE_DXA,
  A4_PAGE_GEOMETRY,
  DOCX_TABLE_CELL_HORIZONTAL_MARGIN_DXA,
} from './styles';

// ==========================================
// Border Presets
// ==========================================

export const BORDERLESS_TABLE_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  left: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'auto' },
};

export const BORDERLESS_CELL_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  left: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
};

export const DEFAULT_CELL_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
  left: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
  right: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
};

// ==========================================
// Column Width Calculation
// ==========================================

const MAX_CELL_COLUMN_SPAN = 256;

function safeTableWidth(totalWidthDxa: number, minColumnCount = 1): number {
  const roundedWidth = Number.isFinite(totalWidthDxa) ? Math.round(totalWidthDxa) : NaN;
  const requestedWidth = Number.isSafeInteger(roundedWidth) && roundedWidth > 0
    ? roundedWidth
    : A4_PAGE_GEOMETRY.usableWidth;
  const safeColumnCount = Number.isSafeInteger(minColumnCount) && minColumnCount > 0
    ? minColumnCount
    : 1;

  return Math.max(requestedWidth, safeColumnCount);
}

function getCellColumnSpan(cell: JSONContent): number {
  const span = cell.attrs?.colspan;
  return typeof span === 'number' && Number.isSafeInteger(span) && span > 0 && span <= MAX_CELL_COLUMN_SPAN
    ? span
    : 1;
}

function getLogicalColumnCount(tableNode: JSONContent): number {
  let maxColumnCount = 0;

  for (const row of tableNode.content || []) {
    if (row.type !== 'tableRow') continue;

    let rowColumnCount = 0;
    for (const cell of row.content || []) {
      if (cell.type !== 'tableCell' && cell.type !== 'tableHeader') continue;
      rowColumnCount += getCellColumnSpan(cell);
    }
    maxColumnCount = Math.max(maxColumnCount, rowColumnCount);
  }

  return Math.max(1, maxColumnCount);
}

function allocateColumnWidths(totalWidthDxa: number, sourceWeights: number[]): number[] {
  const columnCount = Math.max(1, sourceWeights.length);
  const totalWidth = safeTableWidth(totalWidthDxa, columnCount);
  const weights = sourceWeights.length > 0 && sourceWeights.every((weight) => Number.isFinite(weight) && weight > 0)
    ? sourceWeights
    : Array.from({ length: columnCount }, () => 1);
  const largestWeight = weights.reduce((largest, weight) => Math.max(largest, weight), 0);
  const normalizedWeights = weights.map((weight) => weight / largestWeight);
  const normalizedTotal = normalizedWeights.reduce((sum, weight) => sum + weight, 0);
  const exactWidths = normalizedWeights.map((weight) => (weight / normalizedTotal) * totalWidth);
  const widths = exactWidths.map(Math.floor);
  const fractions = exactWidths.map((width, index) => ({ index, fraction: width - widths[index] }));
  const remaining = totalWidth - widths.reduce((sum, width) => sum + width, 0);

  fractions.sort((left, right) => right.fraction - left.fraction || left.index - right.index);
  for (let i = 0; i < remaining; i++) {
    widths[fractions[i % fractions.length].index] += 1;
  }

  // Keep every grid column usable even when malformed/extreme ratios round to zero.
  const emptyColumns = widths
    .map((width, index) => ({ width, index }))
    .filter(({ width }) => width <= 0)
    .map(({ index }) => index);
  if (emptyColumns.length > 0) {
    const donors = widths
      .map((width, index) => ({ width, index }))
      .filter(({ width }) => width > 1)
      .sort((left, right) => right.width - left.width);
    for (const columnIndex of emptyColumns) {
      widths[columnIndex] = 1;
      let donorIndex = 0;
      while (widths.reduce((sum, width) => sum + width, 0) > totalWidth && donorIndex < donors.length) {
        const donor = donors[donorIndex++];
        if (widths[donor.index] > 1) widths[donor.index] -= 1;
      }
    }
  }

  return widths;
}

function isValidRatioPair(value: unknown): value is number[] {
  return Array.isArray(value) && value.length >= 2 &&
    Number.isFinite(value[0]) && value[0] > 0 &&
    Number.isFinite(value[1]) && value[1] > 0;
}

function getColumnWidthWeights(tableNode: JSONContent, columnCount: number): number[] | null {
  const weights: Array<number | undefined> = Array.from({ length: columnCount }, () => undefined);

  for (const row of tableNode.content || []) {
    if (row.type !== 'tableRow') continue;

    let columnIndex = 0;
    for (const cell of row.content || []) {
      if (cell.type !== 'tableCell' && cell.type !== 'tableHeader') continue;

      const span = getCellColumnSpan(cell);
      const cellWidths = cell.attrs?.colwidth;
      if (
        Array.isArray(cellWidths) &&
        cellWidths.length === span &&
        cellWidths.every((width) => typeof width === 'number' && Number.isFinite(width) && width > 0)
      ) {
        for (let offset = 0; offset < span && columnIndex + offset < columnCount; offset++) {
          if (weights[columnIndex + offset] === undefined) {
            weights[columnIndex + offset] = cellWidths[offset];
          }
        }
      }

      columnIndex += span;
    }
  }

  if (weights.some((weight) => weight === undefined)) return null;
  return weights as number[];
}

/**
 * Resolves exact DXA widths for columns in a table node.
 * - Header table: [4210, 5145] twips
 * - Footer table: [4677, 4678] twips
 * - Content table: proportional or equal division
 */
export function resolveColumnWidths(
  tableNode: JSONContent,
  totalWidthDxa: number = A4_PAGE_GEOMETRY.usableWidth
): number[] {
  const tableType = tableNode.attrs?.tableType;
  const columnRatio = tableNode.attrs?.columnRatio;
  const columnRatios = tableNode.attrs?.columnRatios;
  const columnCount = getLogicalColumnCount(tableNode);
  const safeTotalWidthDxa = safeTableWidth(totalWidthDxa, columnCount);

  if (columnCount === 2) {
    const hasCustomRatio = isValidRatioPair(columnRatios);
    const customRatioShare = hasCustomRatio
      ? columnRatios[0] / (columnRatios[0] + columnRatios[1])
      : NaN;

    if (tableType === 'admin-header') {
      return allocateColumnWidths(
        safeTotalWidthDxa,
        hasCustomRatio ? columnRatios.slice(0, 2) : [ADMIN_TABLE_DXA.header.left, ADMIN_TABLE_DXA.header.right]
      );
    }
    if (tableType === 'admin-footer') {
      return allocateColumnWidths(safeTotalWidthDxa, [ADMIN_TABLE_DXA.footer.left, ADMIN_TABLE_DXA.footer.right]);
    }
    if (columnRatio === '40-60' || (Number.isFinite(customRatioShare) && customRatioShare <= 0.48)) {
      return allocateColumnWidths(
        safeTotalWidthDxa,
        hasCustomRatio ? columnRatios.slice(0, 2) : [ADMIN_TABLE_DXA.header.left, ADMIN_TABLE_DXA.header.right]
      );
    }
    if (
      columnRatio === '50-50' ||
      (Number.isFinite(customRatioShare) && Math.abs(customRatioShare - 0.5) < 0.05)
    ) {
      return allocateColumnWidths(safeTotalWidthDxa, [ADMIN_TABLE_DXA.footer.left, ADMIN_TABLE_DXA.footer.right]);
    }
  }

  const columnWeights = getColumnWidthWeights(tableNode, columnCount);
  return allocateColumnWidths(
    safeTotalWidthDxa,
    columnWeights || Array.from({ length: columnCount }, () => 1)
  );
}

// ==========================================
// Table Serializer
// ==========================================

export type NodeToParagraphsFn = (child: JSONContent, cellWidthDxa: number) => Paragraph[];

/**
 * Serializes a Tiptap table AST node into a docx.Table instance.
 */
export function serializeTable(
  node: JSONContent,
  serializeNodeToParagraphs: NodeToParagraphsFn,
  totalWidthDxa: number = A4_PAGE_GEOMETRY.usableWidth
): Table {
  const tableType = node.attrs?.tableType || 'content';
  const isBorderless =
    node.attrs?.isBorderless === true ||
    node.attrs?.borderless === true ||
    tableType === 'admin-header' ||
    tableType === 'admin-footer';

  const colWidths = resolveColumnWidths(node, totalWidthDxa);
  const safeTotalWidthDxa = colWidths.reduce((sum, width) => sum + width, 0);
  const rowsContent = node.content || [];

  const docxRows: TableRow[] = [];

  for (const rowNode of rowsContent) {
    if (rowNode.type !== 'tableRow') continue;

    const cellNodes = rowNode.content || [];
    const docxCells: TableCell[] = [];

    let logicalColumnIndex = 0;
    cellNodes.forEach((cellNode) => {
      if (cellNode.type !== 'tableCell' && cellNode.type !== 'tableHeader') return;

      const columnSpan = getCellColumnSpan(cellNode);
      const cellWidth = colWidths
        .slice(logicalColumnIndex, logicalColumnIndex + columnSpan)
        .reduce((sum, width) => sum + width, 0) || safeTotalWidthDxa;
      logicalColumnIndex += columnSpan;

      // Serialize cell inner content
      // ponytail: 1-level table flattening. Upgrade when nested content tables are required.
      const cellParagraphs: Paragraph[] = [];
      const innerContent = cellNode.content || [];

      for (const innerNode of innerContent) {
        const paragraphs = serializeNodeToParagraphs(innerNode, cellWidth);
        cellParagraphs.push(...paragraphs);
      }

      // OpenXML requirement: TableCell MUST contain at least one Paragraph
      if (cellParagraphs.length === 0) {
        cellParagraphs.push(new Paragraph({}));
      }

      // Cell vertical alignment
      let vAlign: (typeof VerticalAlign)[keyof typeof VerticalAlign] = VerticalAlign.TOP;
      if (cellNode.attrs?.verticalAlign === 'center' || cellNode.attrs?.vAlign === 'center') {
        vAlign = VerticalAlign.CENTER;
      } else if (cellNode.attrs?.verticalAlign === 'bottom' || cellNode.attrs?.vAlign === 'bottom') {
        vAlign = VerticalAlign.BOTTOM;
      }

      const cell = new TableCell({
        width: {
          size: cellWidth,
          type: WidthType.DXA,
        },
        ...(columnSpan > 1 ? { columnSpan } : {}),
        verticalAlign: vAlign,
        borders: isBorderless ? BORDERLESS_CELL_BORDERS : DEFAULT_CELL_BORDERS,
        margins: {
          top: 60, // 3pt padding
          bottom: 60,
          left: DOCX_TABLE_CELL_HORIZONTAL_MARGIN_DXA,
          right: DOCX_TABLE_CELL_HORIZONTAL_MARGIN_DXA,
        },
        children: cellParagraphs,
      });

      docxCells.push(cell);
    });

    // Ensure row has at least one cell
    if (docxCells.length === 0) {
      docxCells.push(
        new TableCell({
          width: { size: safeTotalWidthDxa, type: WidthType.DXA },
          borders: isBorderless ? BORDERLESS_CELL_BORDERS : DEFAULT_CELL_BORDERS,
          children: [new Paragraph({})],
        })
      );
    }

    docxRows.push(
      new TableRow({
        children: docxCells,
      })
    );
  }

  // Fallback if table had no rows
  if (docxRows.length === 0) {
    docxRows.push(
      new TableRow({
        children: [
          new TableCell({
            width: { size: safeTotalWidthDxa, type: WidthType.DXA },
            borders: isBorderless ? BORDERLESS_CELL_BORDERS : DEFAULT_CELL_BORDERS,
            children: [new Paragraph({})],
          }),
        ],
      })
    );
  }

  return new Table({
    width: {
      size: safeTotalWidthDxa,
      type: WidthType.DXA,
    },
    columnWidths: colWidths,
    alignment: AlignmentType.CENTER,
    borders: isBorderless ? BORDERLESS_TABLE_BORDERS : undefined,
    rows: docxRows,
  });
}
