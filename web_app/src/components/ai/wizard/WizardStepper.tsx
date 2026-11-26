'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { WIZARD_STEPS, type WizardStep } from './types';

export interface WizardStepperProps {
  currentStep: WizardStep;
  maxReachedStep?: WizardStep;
  onStepClick?: (step: WizardStep) => void;
  disabled?: boolean;
}

export function WizardStepper({
  currentStep,
  maxReachedStep = currentStep,
  onStepClick,
  disabled = false,
}: WizardStepperProps) {
  const activeStepMeta = WIZARD_STEPS.find((item) => item.step === currentStep);

  return (
    <nav
      aria-label="Tiến trình soạn thảo 5 bước"
      className="shrink-0 border-b border-slate-200 bg-slate-50/80 px-3 py-2 sm:px-6"
    >
      <ol className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {WIZARD_STEPS.map(({ step, title }) => {
          const isCurrent = currentStep === step;
          const isCompleted = currentStep > step;
          const canJump = Boolean(onStepClick) && !disabled && step !== currentStep && step <= maxReachedStep;

          return (
            <li
              key={step}
              aria-current={isCurrent ? 'step' : undefined}
              className="min-w-0"
            >
              <button
                type="button"
                disabled={!canJump}
                onClick={() => {
                  if (canJump && onStepClick) onStepClick(step);
                }}
                className={`flex w-full min-h-[38px] items-center justify-center gap-1.5 rounded-md px-1.5 py-1 text-center text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:min-h-[34px] sm:px-2.5 ${
                  isCurrent
                    ? 'bg-primary-50 text-primary-900 ring-1 ring-primary-300'
                    : isCompleted
                      ? 'bg-emerald-50/80 text-emerald-900 hover:bg-emerald-100/70'
                      : 'text-slate-500'
                } ${canJump ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <span
                  className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                    isCurrent
                      ? 'bg-primary-600 text-white'
                      : isCompleted
                        ? 'bg-emerald-600 text-white'
                        : 'border border-slate-300 bg-white text-slate-600'
                  }`}
                >
                  {isCompleted ? <Check className="h-3 w-3" aria-hidden="true" /> : step}
                </span>
                <span className="hidden truncate sm:inline">{title}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {activeStepMeta && (
        <p className="mt-1.5 text-center text-xs font-semibold text-primary-900 sm:hidden">
          {activeStepMeta.step}. {activeStepMeta.title}
        </p>
      )}
    </nav>
  );
}
