import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { WizardShell } from './WizardShell';
import { WizardStepper } from './WizardStepper';
import { WizardFooter } from './WizardFooter';
import { DocumentOnboardingCard } from '@/components/editor/DocumentOnboardingCard';

describe('WizardShell, Stepper, and Footer', () => {
  it('renders single title "Trợ lý soạn thảo văn bản" without duplicate step pills and traps Escape', () => {
    const onClose = vi.fn();
    const onReset = vi.fn();

    render(
      <WizardShell
        title="Trợ lý soạn thảo văn bản"
        hasWork
        loading={false}
        onClose={onClose}
        onReset={onReset}
        stepper={<WizardStepper currentStep={2} onStepClick={vi.fn()} />}
        footer={
          <WizardFooter
            step={2}
            loading={false}
            hasWork
            canContinue
            canRunAi={false}
            error={null}
            onBack={vi.fn()}
            onContinue={vi.fn()}
            onRunInitialAi={vi.fn()}
            onApply={vi.fn()}
            onCancelRequest={vi.fn()}
          />
        }
      >
        <div>Nội dung bước</div>
      </WizardShell>
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('heading', { name: 'Trợ lý soạn thảo văn bản' })).toBeVisible();
    expect(screen.queryByText(/Bước 2\/5/i)).not.toBeInTheDocument();

    // Header has only Reset & Close buttons
    expect(screen.getByRole('button', { name: /Bắt đầu lại/i })).toBeVisible();
    expect(screen.getByRole('button', { name: /Đóng trợ lý soạn thảo/i })).toBeVisible();

    // Stepper marks current step cleanly and allows clicking completed step 1
    const stepItems = screen.getAllByRole('listitem');
    expect(stepItems).toHaveLength(5);
    expect(stepItems[1]).toHaveAttribute('aria-current', 'step');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('renders step-specific primary CTAs and cancel action when loading in WizardFooter', () => {
    const onCancel = vi.fn();
    const onRunAi = vi.fn();
    const onContinue = vi.fn();

    const { rerender } = render(
      <WizardFooter
        step={2}
        loading={false}
        hasWork
        canContinue
        canRunAi
        error="Lỗi kết nối mạng"
        onBack={vi.fn()}
        onContinue={onContinue}
        onRunInitialAi={onRunAi}
        onApply={vi.fn()}
        onCancelRequest={onCancel}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Lỗi kết nối mạng');
    expect(screen.getByRole('button', { name: 'Quay lại' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Tiếp tục soạn thủ công' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Tạo bản thảo AI' })).toBeEnabled();

    rerender(
      <WizardFooter
        step={2}
        loading
        hasWork
        canContinue
        canRunAi
        error={null}
        onBack={vi.fn()}
        onContinue={onContinue}
        onRunInitialAi={onRunAi}
        onApply={vi.fn()}
        onCancelRequest={onCancel}
      />
    );

    const cancelBtn = screen.getByRole('button', { name: /Hủy yêu cầu/i });
    expect(cancelBtn).toBeEnabled();
    fireEvent.click(cancelBtn);
    expect(onCancel).toHaveBeenCalledOnce();

    rerender(
      <WizardFooter
        step={5}
        loading={false}
        hasWork
        canContinue
        canRunAi={false}
        error={null}
        onBack={vi.fn()}
        onContinue={onContinue}
        onRunInitialAi={onRunAi}
        onApply={vi.fn()}
        onCancelRequest={onCancel}
      />
    );

    expect(screen.getByRole('button', { name: /Đưa vào văn bản A4/i })).toBeEnabled();
  });

  it('exposes Trợ lý soạn thảo văn bản as the primary CTA in DocumentOnboardingCard', () => {
    const onOpenAiDrafting = vi.fn();
    render(
      <DocumentOnboardingCard
        onOpenAiDrafting={onOpenAiDrafting}
        onSelectTemplate={vi.fn()}
        onBlankDocument={vi.fn()}
        onInspectDocument={vi.fn()}
        onDismiss={vi.fn()}
      />
    );

    const primaryBtn = screen.getByRole('button', { name: /Mở Trợ lý soạn thảo/i });
    expect(primaryBtn).toBeVisible();
    fireEvent.click(primaryBtn);
    expect(onOpenAiDrafting).toHaveBeenCalledOnce();
  });
});
