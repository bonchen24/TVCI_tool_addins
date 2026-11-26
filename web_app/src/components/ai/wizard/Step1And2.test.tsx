import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { searchTemplates } from '@/templates/catalog';
import { TemplateSelectionStep } from './TemplateSelectionStep';
import { SourceInputStep } from './SourceInputStep';
import { resetAiRuntimeConfigForTests, setAiRuntimeApiKey, setAiRuntimeProvider } from '@/ai/runtime-config-store';

describe('Task 03: Template selection, catalog ordering, and source input', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined' && typeof localStorage.clear === 'function') {
      localStorage.clear();
    }
    sessionStorage.clear();
    resetAiRuntimeConfigForTests();
  });

  it('prioritizes TVCI templates before other organizations when searching with or without diacritics', () => {
    const allResults = searchTemplates('', { organization: 'all', category: 'all' });
    const firstNonTvciIndex = allResults.findIndex((t) => t.organization !== 'TVCI');
    const lastTvciIndex = allResults.map((t) => t.organization).lastIndexOf('TVCI');
    expect(lastTvciIndex).toBeGreaterThanOrEqual(0);
    expect(firstNonTvciIndex).toBeGreaterThan(lastTvciIndex);

    const congVanUnaccented = searchTemplates('cong van');
    expect(congVanUnaccented[0].organization).toBe('TVCI');
    expect(congVanUnaccented.some((t) => t.id === 'iemm-03')).toBe(true);
  });

  it('renders a single unified template selector without duplicate dropdown and supports clearing filters', () => {
    const onSelectTemplate = vi.fn();
    render(
      <TemplateSelectionStep
        selectedTemplateId="tvci-cv"
        onSelectTemplate={onSelectTemplate}
      />
    );

    expect(document.querySelector('#wizard-template-select')).toBeNull();
    expect(screen.getByRole('button', { name: /Công văn TVCI chuẩn/i })).toHaveAttribute('aria-pressed', 'true');

    const searchInput = screen.getByRole('searchbox', { name: 'Tìm kiếm biểu mẫu' });
    fireEvent.change(searchInput, { target: { value: 'khong ton tai xyz' } });

    expect(screen.getByText(/Không tìm thấy biểu mẫu phù hợp/i)).toBeVisible();
    const clearBtn = screen.getByRole('button', { name: /Xóa bộ lọc/i });
    fireEvent.click(clearBtn);

    expect(searchInput).toHaveValue('');
    expect(screen.getByRole('button', { name: /Công văn TVCI chuẩn/i })).toBeVisible();
  });

  it('keeps AI configuration collapsed by default, shares in-memory config, and never saves API keys to storage', () => {
    setAiRuntimeProvider('gemini');
    setAiRuntimeApiKey('in-memory-gemini-key');

    const onChangeSource = vi.fn();
    render(
      <SourceInputStep
        templateName="Công văn TVCI chuẩn"
        templateOrg="TVCI"
        sourceText="Nội dung nguồn"
        style="formal"
        customStyle=""
        loading={false}
        onChangeTemplate={vi.fn()}
        onChangeSourceText={onChangeSource}
        onChangeStyle={vi.fn()}
        onChangeCustomStyle={vi.fn()}
        onError={vi.fn()}
      />
    );

    // Collapsed by default: API key input is not visible until expanded
    expect(screen.queryByLabelText('Khóa API')).not.toBeInTheDocument();
    expect(screen.getByText(/Google Gemini/i)).toBeVisible();

    // Expand AI config panel
    fireEvent.click(screen.getByRole('button', { name: /Cấu hình AI/i }));
    const keyInput = screen.getByLabelText('Khóa API');
    expect(keyInput).toHaveValue('in-memory-gemini-key');

    // Never persisted to localStorage or sessionStorage
    if (typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function') {
      expect(localStorage.getItem('tvci_ai_key')).toBeNull();
    }
    expect(JSON.stringify(sessionStorage)).not.toContain('in-memory-gemini-key');
  });
});
