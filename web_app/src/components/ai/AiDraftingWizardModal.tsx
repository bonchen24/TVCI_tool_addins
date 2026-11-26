'use client';

import React from 'react';
import { WizardShell } from './wizard/WizardShell';
import { WizardStepper } from './wizard/WizardStepper';
import { WizardFooter } from './wizard/WizardFooter';
import { TemplateSelectionStep } from './wizard/TemplateSelectionStep';
import { SourceInputStep } from './wizard/SourceInputStep';
import { DraftComparisonStep } from './wizard/DraftComparisonStep';
import { DraftRefinementStep } from './wizard/DraftRefinementStep';
import { TemplateReviewStep } from './wizard/TemplateReviewStep';
import { useDraftingWizard } from './wizard/useDraftingWizard';
import type { DraftingWizardResult } from './wizard/types';

export type { DraftingWizardResult } from './wizard/types';

export function AiDraftingWizardModal({
  onClose,
  onApply,
  returnFocusRef,
  getPersonalContext,
}: {
  onClose: () => void;
  onApply: (result: DraftingWizardResult) => boolean;
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
  getPersonalContext?: (docType: string, promptOrSource: string) => string | undefined;
}) {
  const wizard = useDraftingWizard({ onClose, onApply, getPersonalContext });
  const { state } = wizard;

  const canContinue =
    state.step === 1
      ? wizard.selectedTemplateIsVerified
      : state.step === 2
        ? Boolean(state.sourceText.trim())
        : state.step === 3 || state.step === 4
          ? Boolean(state.body.trim())
          : wizard.selectedTemplateIsVerified && Boolean(state.body.trim());

  return (
    <WizardShell
      title="Trợ lý soạn thảo văn bản"
      hasWork={wizard.hasWork}
      loading={state.loading}
      onClose={wizard.requestClose}
      onReset={wizard.resetDraftSession}
      returnFocusRef={returnFocusRef}
      stepper={
        <WizardStepper
          currentStep={state.step}
          maxReachedStep={wizard.maxReachedStep}
          disabled={state.loading}
          onStepClick={wizard.requestStepNavigation}
        />
      }
      footer={
        <WizardFooter
          step={state.step}
          loading={state.loading}
          loadingLabel={state.loadingLabel}
          hasWork={wizard.hasWork}
          canContinue={canContinue}
          canRunAi={wizard.hasRealKey}
          error={state.error}
          onBack={wizard.handleBack}
          onContinue={wizard.handleContinue}
          onRunInitialAi={() => { void wizard.runInitialDraft(); }}
          onApply={wizard.handleApply}
          onCancelRequest={wizard.cancelRequest}
        />
      }
    >
      {state.step === 1 && (
        <TemplateSelectionStep
          selectedTemplateId={state.templateId}
          onSelectTemplate={wizard.selectTemplate}
        />
      )}

      {state.step === 2 && (
        <SourceInputStep
          templateName={wizard.selectedTemplate?.name || 'Chưa chọn biểu mẫu'}
          templateOrg={wizard.selectedTemplate?.organization || ''}
          sourceText={state.sourceText}
          style={state.style}
          customStyle={state.customStyle}
          loading={state.loading}
          staleNotice={{
            show: wizard.hasStaleDraft,
            onRegenerateAi: () => { void wizard.runInitialDraft(); },
            onRefreshFromSource: wizard.refreshDraftFromNewSource,
            onKeepCurrentDraft: wizard.keepCurrentDraftForNewSource,
          }}
          onChangeTemplate={() => wizard.requestStepNavigation(1)}
          onChangeSourceText={(value) => wizard.updateState({ sourceText: value, error: null })}
          onChangeStyle={(style) => wizard.updateState({ style, error: null })}
          onChangeCustomStyle={(customStyle) => wizard.updateState({ customStyle, error: null })}
          onError={(error) => wizard.updateState({ error })}
        />
      )}

      {state.step === 3 && (
        <DraftComparisonStep
          sourceText={state.sourceText}
          body={state.body}
          usedAiForInitial={state.usedAiForInitial}
          canRegenerate={wizard.hasRealKey}
          loading={state.loading}
          onRegenerate={() => { void wizard.runInitialDraft({ forceFromStep3: true }); }}
        />
      )}

      {state.step === 4 && (
        <DraftRefinementStep
          body={state.body}
          style={state.style}
          customStyle={state.customStyle}
          instruction={state.instruction}
          candidate={state.candidate}
          history={state.history}
          selectedRange={wizard.selectedRange}
          hasRealKey={wizard.hasRealKey}
          loading={state.loading}
          pendingStepTarget={wizard.pendingStepTarget}
          onChangeBody={(body) => wizard.updateState({ body, error: null })}
          onChangeStyle={(style) => wizard.updateState({ style, error: null })}
          onChangeCustomStyle={(customStyle) => wizard.updateState({ customStyle, error: null })}
          onChangeInstruction={(instruction) => wizard.updateState({ instruction, error: null })}
          onSelectRange={wizard.setSelectedRange}
          onRunAction={(action) => { void wizard.runRefineAction(action); }}
          onRunProofread={() => { void wizard.runProofread(); }}
          onAcceptCandidate={wizard.acceptCandidate}
          onRejectCandidate={wizard.rejectCandidate}
          onUndo={wizard.undoLastVersion}
          onRestoreVersion={wizard.restoreVersion}
          onResolvePendingNavigation={wizard.resolvePendingNavigation}
          onError={(error) => wizard.updateState({ error })}
        />
      )}

      {state.step === 5 && (
        <TemplateReviewStep
          templateId={state.templateId}
          fields={state.fields}
          body={state.body}
          onChangeField={wizard.setFieldValue}
        />
      )}
    </WizardShell>
  );
}
