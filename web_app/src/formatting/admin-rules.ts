import type { JSONContent } from '@tiptap/core';

export type AdminRuleKind = 'AGENCY' | 'MOTTO' | 'ABSTRACT';

export interface AdminRuleMeasurementOptions {
  fontSizePt?: number;
  maxWidthPt?: number;
  bold?: boolean;
}

export const DEFAULT_ADMIN_DOCUMENT_WIDTH_PT = 467.75;
export const CSS_PIXEL_TO_POINT = 0.75;
export const ADMIN_EDITOR_CELL_HORIZONTAL_PADDING_PT = 4 * 2 * CSS_PIXEL_TO_POINT;

const RULE_TEXT_RATIOS: Record<AdminRuleKind, number> = {
  AGENCY: 0.4,
  MOTTO: 1,
  ABSTRACT: 0.4,
};

function glyphWidthUnits(character: string): number {
  const base = character.normalize('NFD').replace(/\p{M}/gu, '');
  if (/\s/.test(base)) return 0.25;
  if (/^[ilI1!.,:;'|`]$/.test(base)) return 0.25;
  if (/^[-–—]$/.test(base)) return 0.32;
  if (/^[mwMW@%&]$/.test(base)) return 0.78;
  if (/^[A-Z]$/.test(base)) return 0.62;
  if (/^\d$/.test(base)) return 0.5;
  return 0.5;
}

export function estimateTextWidthPoints(text: string, fontSizePt = 13, bold = false): number {
  const weight = bold ? 1.02 : 1;
  const units = Array.from(text).reduce((total, character) => total + glyphWidthUnits(character), 0);
  return units * fontSizePt * weight;
}

function splitOverlongWord(word: string, maxWidthPt: number, fontSizePt: number, bold: boolean): number[] {
  const lines: number[] = [];
  let current = 0;

  for (const character of Array.from(word)) {
    const width = estimateTextWidthPoints(character, fontSizePt, bold);
    if (current > 0 && current + width > maxWidthPt) {
      lines.push(current);
      current = 0;
    }
    current += width;
  }

  if (current > 0) lines.push(current);
  return lines;
}

function measureLongestWrappedLine(
  text: string,
  fontSizePt: number,
  maxWidthPt: number,
  bold: boolean
): number {
  const canWrap = Number.isFinite(maxWidthPt) && maxWidthPt > 0;
  const measuredLines: number[] = [];
  const explicitLines = text.replace(/\r\n?/g, '\n').split('\n');

  for (const explicitLine of explicitLines) {
    if (!canWrap) {
      measuredLines.push(estimateTextWidthPoints(explicitLine, fontSizePt, bold));
      continue;
    }

    let current = 0;
    const words = explicitLine.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      measuredLines.push(0);
      continue;
    }

    for (const word of words) {
      const wordWidth = estimateTextWidthPoints(word, fontSizePt, bold);
      const spaceWidth = current > 0 ? estimateTextWidthPoints(' ', fontSizePt, bold) : 0;
      if (current + spaceWidth + wordWidth <= maxWidthPt) {
        current += spaceWidth + wordWidth;
        continue;
      }

      if (current > 0) measuredLines.push(current);
      if (wordWidth <= maxWidthPt) {
        current = wordWidth;
        continue;
      }

      const pieces = splitOverlongWord(word, maxWidthPt, fontSizePt, bold);
      measuredLines.push(...pieces.slice(0, -1));
      current = pieces[pieces.length - 1] || 0;
    }

    measuredLines.push(current);
  }

  return Math.max(0, ...measuredLines);
}

export function calculateAdminRuleWidthPt(
  kind: AdminRuleKind,
  text: string,
  options: AdminRuleMeasurementOptions = {}
): number {
  const fontSizePt = Number.isFinite(options.fontSizePt) && (options.fontSizePt || 0) > 0
    ? options.fontSizePt!
    : 13;
  const maxWidthPt = Number.isFinite(options.maxWidthPt) && (options.maxWidthPt || 0) > 0
    ? options.maxWidthPt!
    : DEFAULT_ADMIN_DOCUMENT_WIDTH_PT;
  const measuredTextWidth = measureLongestWrappedLine(text, fontSizePt, maxWidthPt, options.bold === true);
  const ratio = RULE_TEXT_RATIOS[kind];
  const widthPt = Math.min(maxWidthPt, measuredTextWidth * ratio);

  return Math.max(1, Math.round(widthPt * 10) / 10);
}

export function getAdminRuleReferenceNode(
  kind: AdminRuleKind,
  precedingNodes: JSONContent[]
): JSONContent | undefined {
  const paragraphs = precedingNodes.filter((node) =>
    (node.type === 'paragraph' || node.type === 'heading') && getNodeText(node).trim().length > 0
  );
  if (paragraphs.length === 0) return undefined;
  if (kind !== 'AGENCY') return paragraphs[paragraphs.length - 1];

  const boldUppercase = paragraphs.filter((node) => {
    const text = getNodeText(node).trim();
    return hasBoldText(node) && /\p{L}/u.test(text) && text === text.toLocaleUpperCase('vi-VN');
  });
  if (boldUppercase.length > 0) return boldUppercase[boldUppercase.length - 1];

  const maxFontSize = Math.max(...paragraphs.map((node) => Number(node.attrs?.fontSize) || 13));
  return paragraphs
    .filter((node) => (Number(node.attrs?.fontSize) || 13) === maxFontSize)
    .at(-1);
}

export function getNodeText(node: JSONContent): string {
  if (node.type === 'text') return node.text || '';
  if (node.type === 'hardBreak') return '\n';
  return (node.content || []).map(getNodeText).join('');
}

export function getNodeFontSizePt(node: JSONContent | undefined, fallback = 13): number {
  const value = Number(node?.attrs?.fontSize);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export function nodeHasBoldText(node: JSONContent | undefined): boolean {
  return node ? hasBoldText(node) : false;
}

function hasBoldText(node: JSONContent): boolean {
  if (node.attrs?.bold === true || node.marks?.some((mark) => mark.type === 'bold')) return true;
  return (node.content || []).some(hasBoldText);
}

function availableWidthForNode(node: JSONContent, fallbackWidthPt: number): number {
  if (node.type !== 'tableCell' && node.type !== 'tableHeader') return fallbackWidthPt;

  const colwidth = node.attrs?.colwidth;
  if (Array.isArray(colwidth)) {
    const pixelWidth = colwidth.reduce((total, value) => total + (Number(value) > 0 ? Number(value) : 0), 0);
    if (pixelWidth > 0) {
      return Math.max(1, pixelWidth * CSS_PIXEL_TO_POINT - ADMIN_EDITOR_CELL_HORIZONTAL_PADDING_PT);
    }
  }

  if (node.attrs?.cellType === 'header-left') {
    return Math.max(1, fallbackWidthPt * 0.4 - ADMIN_EDITOR_CELL_HORIZONTAL_PADDING_PT);
  }
  if (node.attrs?.cellType === 'header-right') {
    return Math.max(1, fallbackWidthPt * 0.6 - ADMIN_EDITOR_CELL_HORIZONTAL_PADDING_PT);
  }
  return fallbackWidthPt;
}

export function getAdminRuleAvailableWidthPt(parent: JSONContent, fallbackWidthPt = DEFAULT_ADMIN_DOCUMENT_WIDTH_PT): number {
  return availableWidthForNode(parent, fallbackWidthPt);
}

function normalizeNode(node: JSONContent, availableWidthPt: number): JSONContent {
  if (!node.content?.length) return { ...node };

  const normalizedContent = node.content.map((child, index) => {
    if (child.type !== 'adminRule') {
      return normalizeNode(child, availableWidthForNode(child, availableWidthPt));
    }

    const attrs = { ...(child.attrs || {}) };
    const kind = (attrs.kind || 'AGENCY') as AdminRuleKind;
    const reference = getAdminRuleReferenceNode(kind, node.content!.slice(0, index));
    const existingWidthPt = Number(attrs.widthPt);
    if (!Number.isFinite(existingWidthPt) || existingWidthPt <= 0) {
      attrs.widthPt = calculateAdminRuleWidthPt(kind, getNodeText(reference || { type: 'paragraph' }), {
        fontSizePt: getNodeFontSizePt(reference),
        maxWidthPt: availableWidthPt,
        bold: nodeHasBoldText(reference),
      });
    } else {
      attrs.widthPt = Math.round(existingWidthPt * 10) / 10;
    }
    delete attrs.widthPercent;

    return { ...child, attrs };
  });

  return { ...node, content: normalizedContent };
}

/** Migrate legacy percentage widths to text-relative absolute points without changing AST structure. */
export function normalizeAdminRuleWidths(
  doc: JSONContent,
  pageWidthPt = DEFAULT_ADMIN_DOCUMENT_WIDTH_PT
): JSONContent {
  return normalizeNode(doc, pageWidthPt);
}
