import type { AiDraftingStyle } from '@/ai/drafting-wizard';
import type { ProofreadIssue } from '@/ai/types';
import type { TemplateFormValues } from '@/templates/types';

export type WizardStep = 1 | 2 | 3 | 4 | 5;

export interface DraftingWizardResult {
  templateId: string;
  fields: TemplateFormValues;
  body: string;
}

export interface WizardCandidate {
  text: string;
  mode: 'full' | 'selection' | 'proofread';
  selectionRange?: { start: number; end: number };
  originalSelection?: string;
  label: string;
  issues?: ProofreadIssue[];
}

export interface WizardVersionEntry {
  id: string;
  content: string;
  label: string;
  createdAt: number;
}

export interface WizardState {
  step: WizardStep;
  templateId: string;
  fieldsTemplateId: string;
  fields: Record<string, string>;
  userTouchedFields: string[];
  sourceText: string;
  draftedFromSource: string;
  extractedFromSource: string;
  style: AiDraftingStyle;
  customStyle: string;
  body: string;
  candidate: WizardCandidate | null;
  history: WizardVersionEntry[];
  instruction: string;
  loading: boolean;
  loadingLabel: string | null;
  error: string | null;
  usedAiForInitial: boolean;
}

export const WIZARD_STEPS: Array<{ step: WizardStep; title: string; shortTitle: string }> = [
  { step: 1, title: 'Chọn biểu mẫu', shortTitle: 'Biểu mẫu' },
  { step: 2, title: 'Nhập nội dung', shortTitle: 'Nội dung' },
  { step: 3, title: 'AI soạn thảo', shortTitle: 'Soạn thảo' },
  { step: 4, title: 'Hiệu chỉnh', shortTitle: 'Hiệu chỉnh' },
  { step: 5, title: 'Xác nhận A4', shortTitle: 'Xác nhận A4' },
];
