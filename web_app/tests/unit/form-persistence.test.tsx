import React from 'react';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import EditorWorkspace from '@/components/editor/EditorWorkspace';
import {
  migrateFormValuesAcrossTemplates,
  loadTemplateDraftState,
  saveTemplateDraftState,
  clearTemplateDraftState,
} from '@/templates/form-draft-store';
import { normalizeTemplateFormValues } from '@/templates/form-validation';
import { getFormSchema } from '@/templates/form-schema';
import { ADMINISTRATIVE_TEMPLATES } from '@/templates';

vi.mock('@tiptap/react', () => ({ useEditor: () => null }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock('@/editor/extensions', () => ({ coreEditorExtensions: [], createCoreEditorExtensions: () => [] }));
vi.mock('@/editor/schema', () => ({ defaultDocumentState: { type: 'doc', content: [] } }));
vi.mock('@/hooks/useDocumentAudit', () => ({
  useDocumentAudit: () => ({
    healthScore: 100,
    issueCount: 0,
    issues: [],
    activeProfile: 'NĐ 30/2020 TVCI',
    setProfile: vi.fn(),
    reevaluate: vi.fn(),
  }),
}));
vi.mock('@/docx', () => ({ importDocx: vi.fn(), exportDocx: vi.fn(), downloadDocx: vi.fn() }));
vi.mock('@/rules/auto-fixer', () => ({ applySafeFixes: vi.fn(), applySingleFix: vi.fn() }));
vi.mock('@/components/editor/EditorToolbar', () => ({ EditorToolbar: () => null }));
vi.mock('@/components/editor/A4Canvas', () => ({ A4Canvas: () => null }));
vi.mock('@/components/ai/AiWorkspacePanel', () => ({ AiWorkspacePanel: () => <div>AI workspace</div> }));

function mockDesktopMediaQuery() {
  const previousDescriptor = Object.getOwnPropertyDescriptor(window, 'matchMedia');
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn().mockReturnValue({ matches: true }),
  });

  return () => {
    if (previousDescriptor) Object.defineProperty(window, 'matchMedia', previousDescriptor);
    else Reflect.deleteProperty(window, 'matchMedia');
  };
}

describe('Unit: Form Draft Persistence & Migration', () => {
  let cleanupMedia: () => void;

  beforeEach(() => {
    clearTemplateDraftState();
    sessionStorage.clear();
    cleanupMedia = mockDesktopMediaQuery();
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ success: true, connected: false }), { status: 200 })));
  });

  afterEach(() => {
    cleanupMedia?.();
    vi.restoreAllMocks();
  });

  it('renders a single place input when an official template is selected (deduplicated place input)', () => {
    render(<EditorWorkspace user={{ username: 'test_user', role: 'user' }} />);

    // Open template tab ("Biểu mẫu")
    const templatesTab = screen.getByRole('tab', { name: 'Biểu mẫu' });
    fireEvent.click(templatesTab);

    // Select official template
    const templateCard = screen.getByTestId('template-card-tvci-cv');
    fireEvent.click(templateCard);

    // Assert only one "Địa danh" input is rendered in the form, not duplicated in date controls
    const placeInputs = screen.getAllByPlaceholderText(/Nhập địa danh ban hành/i);
    expect(placeInputs).toHaveLength(1);

    // The date input should be an input with type="date" and without nested "Địa danh" text input
    const dateInput = document.querySelector('input[type="date"]');
    expect(dateInput).not.toBeNull();
  });

  it('preserves form values across sidebar close and reopen (lifted state)', () => {
    render(<EditorWorkspace user={{ username: 'test_user', role: 'user' }} />);

    // Open template tab
    const templatesTab = screen.getByRole('tab', { name: 'Biểu mẫu' });
    fireEvent.click(templatesTab);

    // Select official template
    const templateCard = screen.getByTestId('template-card-tvci-cv');
    fireEvent.click(templateCard);

    // Enter a value in trích yếu
    const trichYeuInput = screen.getByPlaceholderText(/\[V\/v nội dung công văn\]/i);
    fireEvent.change(trichYeuInput, { target: { value: 'Báo cáo kết quả thử nghiệm 2026' } });
    expect(trichYeuInput).toHaveValue('Báo cáo kết quả thử nghiệm 2026');

    // Close the sidebar via header sidebar toggle button
    const closeToggle = screen.getByRole('button', { name: /Ẩn bảng công cụ/i });
    fireEvent.click(closeToggle);

    // Verify sidebar is unmounted from DOM
    expect(document.querySelector('aside')).toBeNull();

    // Reopen sidebar
    const openToggle = screen.getByRole('button', { name: /Hiện bảng công cụ/i });
    fireEvent.click(openToggle);
    expect(document.querySelector('aside')).not.toBeNull();

    // Value should still be preserved
    const restoredTrichYeuInput = screen.getByPlaceholderText(/\[V\/v nội dung công văn\]/i);
    expect(restoredTrichYeuInput).toHaveValue('Báo cáo kết quả thử nghiệm 2026');
  });

  it('migrates form values and synonyms when switching across templates', () => {
    const sourceTemplate = ADMINISTRATIVE_TEMPLATES.find((t) => t.id === 'tvci-cv')!;
    const targetTemplate = ADMINISTRATIVE_TEMPLATES.find((t) => t.id === 'iemm-09')!;

    const sourceValues = {
      place: 'Đà Nẵng',
      NGAY_BAN_HANH: '2026-10-15',
      TRICH_YEU: 'Hội nghị tổng kết quý III',
      signerRole: 'Giám đốc',
      NGUOI_KY: 'Nguyễn Văn A',
      SO_KY_HIEU: '99/TVCI-KHCN',
    };

    const migrated = migrateFormValuesAcrossTemplates(sourceValues, targetTemplate);

    // The active form draft keeps only canonical locality and issue-date values.
    expect(migrated.place).toBe('Đà Nẵng');
    expect(migrated.NGAY_BAN_HANH).toBe('2026-10-15');
    expect(migrated).not.toHaveProperty('DIA_DANH');
    expect(migrated).not.toHaveProperty('NGAY_THANG');

    // Schema-specific DOCX field IDs are projected only at the output boundary.
    const targetSchema = getFormSchema(targetTemplate.schemaId)!;
    const projected = normalizeTemplateFormValues(targetSchema, migrated);
    expect(projected.DIA_DANH).toBe('Đà Nẵng');
    expect(projected.NGAY_THANG).toBe('Đà Nẵng, ngày 15 tháng 10 năm 2026');
    // Target uses TRICH_YEU directly
    expect(migrated.TRICH_YEU).toBe('Hội nghị tổng kết quý III');
    // Target uses CHUC_VU_NGUOI_KY (synonym of signerRole)
    expect(migrated.CHUC_VU_NGUOI_KY).toBe('Giám đốc');
    // Target uses HO_TEN_NGUOI_KY (synonym of NGUOI_KY)
    expect(migrated.HO_TEN_NGUOI_KY).toBe('Nguyễn Văn A');
  });

  it('keeps event venue and time independent from administrative locality and issue date', () => {
    const workProgramTemplate = ADMINISTRATIVE_TEMPLATES.find(
      (template) => template.schemaId === 'chuong_trinh_cong_tac',
    )!;
    expect(workProgramTemplate).toBeDefined();

    const migrated = migrateFormValuesAcrossTemplates(
      {
        place: 'Đà Nẵng',
        NGAY_BAN_HANH: '2026-10-15',
        DIA_DIEM: 'Phòng họp tầng 3',
        THOI_GIAN: '14:30 ngày 20/10/2026',
      },
      workProgramTemplate,
    );

    expect(migrated.place).toBe('Đà Nẵng');
    expect(migrated.NGAY_BAN_HANH).toBe('2026-10-15');
    expect(migrated.DIA_DIEM).toBe('Phòng họp tầng 3');
    expect(migrated.THOI_GIAN).toBe('14:30 ngày 20/10/2026');

    const projected = normalizeTemplateFormValues(
      getFormSchema(workProgramTemplate.schemaId)!,
      migrated,
    );
    expect(projected.DIA_DANH).toBe('Đà Nẵng');
    expect(projected.NGAY_THANG).toBe('Đà Nẵng, ngày 15 tháng 10 năm 2026');
    expect(projected.DIA_DIEM).toBe('Phòng họp tầng 3');
    expect(projected.THOI_GIAN).toBe('14:30 ngày 20/10/2026');
  });

  it('supports session storage persistence and restoration through store API', () => {
    const drafts = {
      'tvci-cv': { place: 'Hải Phòng', TRICH_YEU: 'Thử nghiệm thiết bị' },
    };

    saveTemplateDraftState('tvci-cv', drafts['tvci-cv'], drafts);

    const loaded = loadTemplateDraftState();
    expect(loaded.activeTemplateId).toBe('tvci-cv');
    expect(loaded.draftsByTemplate['tvci-cv'].place).toBe('Hải Phòng');
    expect(loaded.activeFormValues?.TRICH_YEU).toBe('Thử nghiệm thiết bị');

    clearTemplateDraftState();
    const empty = loadTemplateDraftState();
    expect(empty.activeTemplateId).toBeNull();
    expect(empty.activeFormValues).toEqual({});
  });
});
