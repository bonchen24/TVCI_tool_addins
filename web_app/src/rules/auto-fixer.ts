import type { Editor } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { closeHistory } from '@tiptap/pm/history';
import type { FormattingPatch, SupportedAlignment, ValidationIssue } from './models';

const MAX_FONT_SIZE = 72;
const MIN_FONT_SIZE = 6;
const MAX_LINE_SPACING = 2;
const MIN_LINE_SPACING = 1;
const MAX_PARAGRAPH_SPACING = 1000;
const MAX_INDENT_MM = 100;

type NodeTarget = { pos: number; node: ProseMirrorNode };
type AppliedPatch = { changedFields: Set<string>; changed: boolean };

function resolveFixValue(issue: ValidationIssue): string | number | boolean {
  return issue.fixValue ?? issue.expected;
}

function parseTargetNodeIndex(targetId: string | undefined): number | null {
  if (!targetId) return null;
  const match = targetId.trim().match(/^(?:node|paragraph)-(\d+)(?:$|[-_:])/i);
  if (!match) return null;
  const index = Number(match[1]);
  return Number.isSafeInteger(index) && index >= 0 ? index : null;
}

function isExplicitlyNonParagraphTarget(targetId: string | undefined): boolean {
  const normalized = targetId?.trim().toLowerCase() ?? '';
  return normalized === 'page' || normalized.startsWith('missing:');
}

export function resolveIssueNodeIndex(issue: ValidationIssue): number | null {
  const targetIndex = parseTargetNodeIndex(issue.targetId);
  if (issue.paragraphIndex !== undefined) {
    if (!Number.isSafeInteger(issue.paragraphIndex) || issue.paragraphIndex < 0) return null;
    if (isExplicitlyNonParagraphTarget(issue.targetId)) return null;
    if (targetIndex !== null && targetIndex !== issue.paragraphIndex) return null;
    return issue.paragraphIndex;
  }
  return targetIndex;
}

function isFiniteNumber(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function parseAlignment(value: unknown): SupportedAlignment | null {
  if (typeof value !== 'string') return null;
  switch (value.trim().toLowerCase()) {
    case 'left':
      return 'Left';
    case 'right':
      return 'Right';
    case 'center':
    case 'centered':
      return 'Centered';
    case 'justify':
    case 'justified':
      return 'Justified';
    default:
      return null;
  }
}

function isValidFontName(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.trim().length <= 256 &&
    !/[\u0000-\u001f\u007f]/.test(value)
  );
}

function normalizedFormattingPatch(patch: FormattingPatch): FormattingPatch {
  const safe: FormattingPatch = {};
  if (isValidFontName(patch.fontName)) safe.fontName = patch.fontName.trim();

  const fontSize = patch.fontSize ?? patch.fontSizePt;
  if (isFiniteNumber(fontSize, MIN_FONT_SIZE, MAX_FONT_SIZE)) {
    safe.fontSize = fontSize;
    safe.fontSizePt = fontSize;
  }

  const alignment = parseAlignment(patch.alignment);
  if (alignment) safe.alignment = alignment;

  if (isFiniteNumber(patch.firstLineIndentMm, 0, MAX_INDENT_MM)) {
    safe.firstLineIndentMm = patch.firstLineIndentMm;
  }
  if (isFiniteNumber(patch.lineSpacingMultiple, MIN_LINE_SPACING, MAX_LINE_SPACING)) {
    safe.lineSpacingMultiple = patch.lineSpacingMultiple;
  }
  if (isFiniteNumber(patch.spaceBefore, 0, MAX_PARAGRAPH_SPACING)) {
    safe.spaceBefore = patch.spaceBefore;
  }
  if (isFiniteNumber(patch.spaceAfter, 0, MAX_PARAGRAPH_SPACING)) {
    safe.spaceAfter = patch.spaceAfter;
  }
  if (typeof patch.bold === 'boolean') safe.bold = patch.bold;
  if (typeof patch.italic === 'boolean') safe.italic = patch.italic;
  if (typeof patch.underline === 'boolean') safe.underline = patch.underline;

  return safe;
}

function hasFormattingProperties(patch: FormattingPatch): boolean {
  return Object.keys(patch).some((key) => key !== 'paragraphIndex' && key !== 'textReplacement');
}

export function issueToPatch(issue: ValidationIssue): FormattingPatch {
  const paragraphIndex = resolveIssueNodeIndex(issue);
  if (paragraphIndex === null) return {};

  const patch: FormattingPatch = { paragraphIndex };
  const rawValue = resolveFixValue(issue);
  const ruleId = issue.ruleId.trim();
  const upperRuleId = ruleId.toUpperCase();

  const isTextRule =
    upperRuleId.startsWith('TEXT.') ||
    upperRuleId.includes('PUNCTUATION') ||
    upperRuleId.includes('COLON') ||
    upperRuleId === 'SIGNER.ROLE.UPPERCASE';
  if (isTextRule) {
    if (typeof rawValue === 'string') patch.textReplacement = rawValue;
    return patch.textReplacement === undefined ? {} : patch;
  }

  const field = ruleId.startsWith('component.')
    ? ruleId.split('.').at(-1)?.toLowerCase()
    : ruleId.replace(/^body\./i, '').toLowerCase();

  if (upperRuleId === 'FONT_NAME' || upperRuleId.endsWith('.FONTNAME') || upperRuleId.endsWith('.FONT')) {
    if (isValidFontName(rawValue)) patch.fontName = rawValue.trim();
  } else if (upperRuleId === 'BODY_ALIGNMENT' || upperRuleId.endsWith('.ALIGNMENT')) {
    const alignment = parseAlignment(rawValue);
    if (alignment) patch.alignment = alignment;
  } else if (upperRuleId === 'BODY_INDENT' || upperRuleId.includes('FIRSTLINEINDENT')) {
    if (isFiniteNumber(rawValue, 0, MAX_INDENT_MM)) patch.firstLineIndentMm = rawValue;
  } else if (
    upperRuleId === 'BODY_LINE_SPACING' ||
    upperRuleId.endsWith('.LINESPACINGMULTIPLE')
  ) {
    if (isFiniteNumber(rawValue, MIN_LINE_SPACING, MAX_LINE_SPACING)) {
      patch.lineSpacingMultiple = rawValue;
    }
  } else if (upperRuleId.endsWith('.SPACEBEFORE')) {
    if (isFiniteNumber(rawValue, 0, MAX_PARAGRAPH_SPACING)) patch.spaceBefore = rawValue;
  } else if (upperRuleId.endsWith('.SPACEAFTER')) {
    if (isFiniteNumber(rawValue, 0, MAX_PARAGRAPH_SPACING)) patch.spaceAfter = rawValue;
  } else if (
    upperRuleId === 'FONT_SIZE' ||
    upperRuleId.endsWith('.FONTSIZE') ||
    upperRuleId.endsWith('.SIZE')
  ) {
    if (isFiniteNumber(rawValue, MIN_FONT_SIZE, MAX_FONT_SIZE)) {
      patch.fontSize = rawValue;
      patch.fontSizePt = rawValue;
    }
  } else if (upperRuleId.endsWith('.BOLD')) {
    if (typeof rawValue === 'boolean') patch.bold = rawValue;
  } else if (upperRuleId.endsWith('.ITALIC')) {
    if (typeof rawValue === 'boolean') patch.italic = rawValue;
  } else if (upperRuleId.endsWith('.UNDERLINE')) {
    if (typeof rawValue === 'boolean') patch.underline = rawValue;
  } else {
    switch (field) {
      case 'fontname':
        if (isValidFontName(rawValue)) patch.fontName = rawValue.trim();
        break;
      case 'fontsize':
      case 'fontsizept':
        if (isFiniteNumber(rawValue, MIN_FONT_SIZE, MAX_FONT_SIZE)) {
          patch.fontSize = rawValue;
          patch.fontSizePt = rawValue;
        }
        break;
      case 'alignment': {
        const alignment = parseAlignment(rawValue);
        if (alignment) patch.alignment = alignment;
        break;
      }
      case 'spacebefore':
        if (isFiniteNumber(rawValue, 0, MAX_PARAGRAPH_SPACING)) patch.spaceBefore = rawValue;
        break;
      case 'spaceafter':
        if (isFiniteNumber(rawValue, 0, MAX_PARAGRAPH_SPACING)) patch.spaceAfter = rawValue;
        break;
      case 'firstlineindentmm':
        if (isFiniteNumber(rawValue, 0, MAX_INDENT_MM)) patch.firstLineIndentMm = rawValue;
        break;
      case 'linespacingmultiple':
        if (isFiniteNumber(rawValue, MIN_LINE_SPACING, MAX_LINE_SPACING)) {
          patch.lineSpacingMultiple = rawValue;
        }
        break;
      case 'bold':
        if (typeof rawValue === 'boolean') patch.bold = rawValue;
        break;
      case 'italic':
        if (typeof rawValue === 'boolean') patch.italic = rawValue;
        break;
      case 'underline':
        if (typeof rawValue === 'boolean') patch.underline = rawValue;
        break;
      default:
        break;
    }
  }

  return hasFormattingProperties(patch) ? patch : {};
}

function isEligibleIssue(issue: ValidationIssue): boolean {
  return issue.autoFixable && (issue.status === undefined || issue.status === 'FAIL');
}

function formattingOnlyPatch(patch: FormattingPatch): FormattingPatch {
  const { paragraphIndex, ...formattingPatch } = patch;
  const safe = normalizedFormattingPatch(formattingPatch);
  return hasFormattingProperties(safe) ? { ...safe, paragraphIndex } : {};
}

export function groupFixableIssues(issues: ValidationIssue[]): Map<number, FormattingPatch> {
  const patchMap = new Map<number, FormattingPatch>();

  for (const issue of issues) {
    if (!isEligibleIssue(issue)) continue;
    const nodeIndex = resolveIssueNodeIndex(issue);
    if (nodeIndex === null) continue;

    const patch = formattingOnlyPatch(issueToPatch(issue));
    if (!hasFormattingProperties(patch)) continue;

    const existing = patchMap.get(nodeIndex) || {};
    patchMap.set(nodeIndex, {
      ...existing,
      ...patch,
      paragraphIndex: nodeIndex,
    });
  }

  return patchMap;
}

function findNodeTarget(doc: ProseMirrorNode, nodeIndex: number): NodeTarget | null {
  if (!Number.isSafeInteger(nodeIndex) || nodeIndex < 0) return null;
  let currentIndex = 0;
  let target: NodeTarget | null = null;

  doc.descendants((node, pos) => {
    if (target !== null) return false;
    if (node.type.name === 'paragraph' || node.type.name === 'heading') {
      if (currentIndex === nodeIndex) {
        target = { pos, node };
        return false;
      }
      currentIndex += 1;
    }
    return true;
  });

  return target;
}

function alignmentAttribute(value: SupportedAlignment): string {
  switch (value) {
    case 'Centered':
      return 'center';
    case 'Justified':
      return 'justify';
    case 'Left':
    case 'Right':
      return value.toLowerCase();
  }
}

function textMarkNeedsChange(node: ProseMirrorNode, markName: string, enabled: boolean): boolean {
  let hasText = false;
  let hasUnmarkedText = false;
  let hasMarkedText = false;

  node.descendants((child) => {
    if (!child.isText) return true;
    hasText = true;
    const marked = child.marks.some((mark) => mark.type.name === markName);
    if (marked) hasMarkedText = true;
    else hasUnmarkedText = true;
    return true;
  });

  return hasText && (enabled ? hasUnmarkedText : hasMarkedText);
}

function replaceTextDifference(
  tr: Editor['state']['tr'],
  pos: number,
  node: ProseMirrorNode,
  replacement: string,
  expectedText?: string
): boolean {
  if (!node.isTextblock || node.content.content.some((child) => !child.isText)) return false;
  const currentText = node.textContent;
  if (expectedText !== undefined && currentText !== expectedText) return false;
  if (currentText === replacement) return false;

  const currentCharacters = Array.from(currentText);
  const replacementCharacters = Array.from(replacement);
  let prefixLength = 0;
  while (
    prefixLength < currentCharacters.length &&
    prefixLength < replacementCharacters.length &&
    currentCharacters[prefixLength] === replacementCharacters[prefixLength]
  ) {
    prefixLength += 1;
  }
  let suffixLength = 0;
  while (
    suffixLength < currentCharacters.length - prefixLength &&
    suffixLength < replacementCharacters.length - prefixLength &&
    currentCharacters[currentCharacters.length - 1 - suffixLength] ===
      replacementCharacters[replacementCharacters.length - 1 - suffixLength]
  ) {
    suffixLength += 1;
  }

  const unchangedPrefix = currentCharacters.slice(0, prefixLength).join('').length;
  const removedText = currentCharacters
    .slice(prefixLength, currentCharacters.length - suffixLength)
    .join('');
  const insertedText = replacementCharacters
    .slice(prefixLength, replacementCharacters.length - suffixLength)
    .join('');
  const from = pos + 1 + unchangedPrefix;
  const to = from + removedText.length;
  if (insertedText.length === 0) tr.delete(from, to);
  else tr.insertText(insertedText, from, to);
  return true;
}

function applyPatchToTransaction(
  tr: Editor['state']['tr'],
  pos: number,
  node: ProseMirrorNode,
  inputPatch: FormattingPatch,
  options: { allowTextReplacement?: boolean; expectedText?: string } = {}
): AppliedPatch {
  const patch = normalizedFormattingPatch(inputPatch);
  if (typeof inputPatch.textReplacement === 'string') {
    patch.textReplacement = inputPatch.textReplacement;
  }
  const changedFields = new Set<string>();
  if (!hasFormattingProperties(patch) && patch.textReplacement === undefined) {
    return { changedFields, changed: false };
  }

  const updates: Record<string, unknown> = { ...node.attrs };
  if (patch.fontName !== undefined && node.attrs.fontFamily !== patch.fontName) {
    updates.fontFamily = patch.fontName;
    changedFields.add('fontName');
  }
  const fontSize = patch.fontSize ?? patch.fontSizePt;
  if (fontSize !== undefined && node.attrs.fontSize !== fontSize) {
    updates.fontSize = fontSize;
    changedFields.add('fontSize');
  }
  if (patch.lineSpacingMultiple !== undefined && node.attrs.lineSpacing !== patch.lineSpacingMultiple) {
    updates.lineSpacing = patch.lineSpacingMultiple;
    changedFields.add('lineSpacingMultiple');
  }
  if (patch.spaceBefore !== undefined && node.attrs.spaceBefore !== patch.spaceBefore) {
    updates.spaceBefore = patch.spaceBefore;
    changedFields.add('spaceBefore');
  }
  if (patch.spaceAfter !== undefined && node.attrs.spaceAfter !== patch.spaceAfter) {
    updates.spaceAfter = patch.spaceAfter;
    changedFields.add('spaceAfter');
  }
  if (patch.firstLineIndentMm !== undefined && node.attrs.firstLineIndentMm !== patch.firstLineIndentMm) {
    updates.firstLineIndentMm = patch.firstLineIndentMm;
    changedFields.add('firstLineIndentMm');
  }
  if (patch.alignment !== undefined) {
    const alignment = alignmentAttribute(patch.alignment);
    if (node.attrs.textAlign !== alignment) {
      updates.textAlign = alignment;
      changedFields.add('alignment');
    }
  }

  const attributesChanged = Object.keys(updates).some((key) => updates[key] !== node.attrs[key]);
  if (attributesChanged) tr.setNodeMarkup(pos, undefined, updates);

  const rangeFrom = pos + 1;
  const rangeTo = pos + node.nodeSize - 1;
  const schema = tr.doc.type.schema;
  for (const [field, markName] of [
    ['bold', 'bold'],
    ['italic', 'italic'],
    ['underline', 'underline'],
  ] as const) {
    const enabled = patch[field];
    const markType = schema.marks[markName];
    if (enabled === undefined || !markType || !textMarkNeedsChange(node, markName, enabled)) continue;
    if (rangeFrom < rangeTo) {
      if (enabled) tr.addMark(rangeFrom, rangeTo, markType.create());
      else tr.removeMark(rangeFrom, rangeTo, markType);
      changedFields.add(field);
    }
  }

  if (
    options.allowTextReplacement &&
    patch.textReplacement !== undefined &&
    replaceTextDifference(tr, pos, node, patch.textReplacement, options.expectedText)
  ) {
    changedFields.add('textReplacement');
  }

  return { changedFields, changed: changedFields.size > 0 };
}

function applyFormattingPatchInternal(
  editor: Editor | null | undefined,
  nodeIndex: number,
  patch: FormattingPatch,
  options: { allowTextReplacement?: boolean; expectedText?: string } = {}
): boolean {
  if (!editor?.state || !editor.view) return false;
  const target = findNodeTarget(editor.state.doc, nodeIndex);
  if (!target) return false;

  const tr = editor.state.tr;
  const result = applyPatchToTransaction(tr, target.pos, target.node, patch, options);
  if (!result.changed) return false;
  editor.view.dispatch(tr);
  return true;
}

export function applyFormattingPatch(editor: Editor | null | undefined, nodeIndex: number, patch: FormattingPatch): void {
  applyFormattingPatchInternal(editor, nodeIndex, patch, { allowTextReplacement: true });
}

export function applySingleFix(editor: Editor | null | undefined, issue: ValidationIssue): boolean {
  if (!editor?.state || !editor.view || !isEligibleIssue(issue)) return false;
  const nodeIndex = resolveIssueNodeIndex(issue);
  if (nodeIndex === null) return false;

  const patch = issueToPatch(issue);
  const allowTextReplacement = patch.textReplacement !== undefined;
  if (!allowTextReplacement && !hasFormattingProperties(normalizedFormattingPatch(patch))) return false;

  return applyFormattingPatchInternal(editor, nodeIndex, patch, {
    allowTextReplacement,
    expectedText: typeof issue.actual === 'string' ? issue.actual : undefined,
  });
}

function formattingFieldNames(patch: FormattingPatch): string[] {
  const fields: string[] = [];
  if (patch.fontName !== undefined) fields.push('fontName');
  if (patch.fontSize !== undefined || patch.fontSizePt !== undefined) fields.push('fontSize');
  if (patch.lineSpacingMultiple !== undefined) fields.push('lineSpacingMultiple');
  if (patch.spaceBefore !== undefined) fields.push('spaceBefore');
  if (patch.spaceAfter !== undefined) fields.push('spaceAfter');
  if (patch.firstLineIndentMm !== undefined) fields.push('firstLineIndentMm');
  if (patch.alignment !== undefined) fields.push('alignment');
  if (patch.bold !== undefined) fields.push('bold');
  if (patch.italic !== undefined) fields.push('italic');
  if (patch.underline !== undefined) fields.push('underline');
  return fields;
}

export function applySafeFixes(
  editor: Editor | null | undefined,
  issues: ValidationIssue[]
): { appliedCount: number; fixedNodeCount: number } {
  if (!editor?.state || !editor.view || !issues?.length) {
    return { appliedCount: 0, fixedNodeCount: 0 };
  }

  const patchMap = groupFixableIssues(issues);
  if (patchMap.size === 0) return { appliedCount: 0, fixedNodeCount: 0 };

  const issueFieldsByNode = new Map<number, Set<string>>();
  for (const issue of issues) {
    if (!isEligibleIssue(issue)) continue;
    const nodeIndex = resolveIssueNodeIndex(issue);
    if (nodeIndex === null) continue;
    const fields = formattingFieldNames(formattingOnlyPatch(issueToPatch(issue)));
    if (fields.length === 0) continue;
    const existing = issueFieldsByNode.get(nodeIndex) ?? new Set<string>();
    fields.forEach((field) => existing.add(field));
    issueFieldsByNode.set(nodeIndex, existing);
  }

  const targets = new Map<number, NodeTarget>();
  let currentIndex = 0;
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === 'paragraph' || node.type.name === 'heading') {
      if (patchMap.has(currentIndex)) targets.set(currentIndex, { pos, node });
      currentIndex += 1;
    }
    return true;
  });

  const tr = closeHistory(editor.state.tr);
  let appliedCount = 0;
  let fixedNodeCount = 0;

  for (const [nodeIndex, patch] of patchMap) {
    const target = targets.get(nodeIndex);
    if (!target) continue;
    const targetNode = tr.doc.nodeAt(target.pos);
    if (!targetNode || (targetNode.type.name !== 'paragraph' && targetNode.type.name !== 'heading')) continue;

    const result = applyPatchToTransaction(tr, target.pos, targetNode, patch);
    if (!result.changed) continue;
    fixedNodeCount += 1;
    const requestedFields = issueFieldsByNode.get(nodeIndex);
    if (requestedFields) {
      for (const field of result.changedFields) {
        if (requestedFields.has(field)) appliedCount += 1;
      }
    }
  }

  if (tr.docChanged) editor.view.dispatch(tr);
  return { appliedCount, fixedNodeCount };
}
