import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AiDraftingWizardModal, type DraftingWizardResult } from './AiDraftingWizardModal';

function selectTemplateAndPasteSource(customSource?: string) {
  // Step 1: Click on the TVCI template card
  const templateCard = screen.getByText('Công văn TVCI chuẩn');
  fireEvent.click(templateCard);
  fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }));

  // Step 2: Paste source content
  const sourceInput = screen.getByRole('textbox', { name: 'Nội dung nguồn' });
  fireEvent.change(sourceInput, {
    target: {
      value: customSource || 'Kính gửi: Công ty A\nKính gửi: Trung tâm B\nMã thiết bị EUROCOOL EC-900.',
    },
  });
}

describe('AI drafting wizard modal', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });

  it('continues in manual mode through step 3 and 4 without calling AI when no API key is configured', () => {
    const onApply = vi.fn();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={onApply} />);

    selectTemplateAndPasteSource();
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục soạn thủ công' }));

    // Reaches Step 3: Comparison / Preview
    expect(screen.getByRole('heading', { name: /Bước 3 · Đối chiếu/i })).toBeVisible();
    expect(fetchMock).not.toHaveBeenCalled();

    // Advance to Step 4: Refinement
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }));
    expect(screen.getByRole('heading', { name: /Bước 4 · Hiệu chỉnh/i })).toBeVisible();

    const draft = screen.getByRole('textbox', { name: 'Bản nháp nội dung' });
    expect(draft).toHaveValue('Kính gửi: Công ty A\nKính gửi: Trung tâm B\nMã thiết bị EUROCOOL EC-900.');
    expect(onApply).not.toHaveBeenCalled();
  });

  it('keeps the active edited draft until a separate AI revision is explicitly accepted', async () => {
    const onApply = vi.fn((result: DraftingWizardResult) => Boolean(result));
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ content: 'Bản nháp ban đầu từ AI' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ content: 'Bản AI chỉnh sửa mới' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={onApply} />);

    selectTemplateAndPasteSource();
    fireEvent.change(screen.getByLabelText('Khóa API'), { target: { value: 'user-key' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo bản nháp bằng AI' }));

    // Wait for step 3
    await screen.findByRole('heading', { name: /Bước 3 · Đối chiếu/i });
    expect(screen.getByText('Bản nháp ban đầu từ AI')).toBeVisible();

    // Go to step 4
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }));
    expect(screen.getByRole('heading', { name: /Bước 4 · Hiệu chỉnh/i })).toBeVisible();

    const draft = screen.getByRole('textbox', { name: 'Bản nháp nội dung' });
    fireEvent.change(draft, { target: { value: 'Bản nháp ban đầu đã được sửa tay' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Yêu cầu chỉnh sửa' }), {
      target: { value: 'Giữ nguyên dữ kiện, rút gọn câu.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Viết lại toàn văn' }));

    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Bản AI đề xuất' })).toHaveValue('Bản AI chỉnh sửa mới'));
    expect(draft).toHaveValue('Bản nháp ban đầu đã được sửa tay');
    expect(onApply).not.toHaveBeenCalled();

    // Accept candidate
    fireEvent.click(screen.getByRole('button', { name: 'Chấp nhận đề xuất' }));
    expect(draft).toHaveValue('Bản AI chỉnh sửa mới');
    expect(screen.getByText('Bản nháp ban đầu đã được sửa tay')).toBeVisible();

    // Go to step 5
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }));
    expect(screen.getByRole('heading', { name: /Bước 5 · Xác nhận trường/i })).toBeVisible();
    expect(screen.getByLabelText('Kính gửi')).toHaveValue('Công ty A\nTrung tâm B');
    expect(screen.getByLabelText('Ngày ban hành')).toHaveValue('');

    // Apply
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận và tạo văn bản' }));
    expect(onApply).toHaveBeenCalledOnce();
    expect(onApply.mock.calls[0][0]).toMatchObject({
      templateId: 'tvci-cv',
      body: 'Bản AI chỉnh sửa mới',
      fields: { KINH_GUI: 'Công ty A\nTrung tâm B', NGAY_BAN_HANH: '' },
    });
  });

  it('verifies the full IEMM sample flow with bulleted recipients and technical models', async () => {
    const onApply = vi.fn((result: DraftingWizardResult) => Boolean(result));
    const iemmSample = [
      'V/v: Thông báo thời gian thử nghiệm hiệu suất năng lượng',
      'Kính gửi:',
      '- Chi cục Hải quan CK cảng Hải Phòng khu vực I.',
      '- Công ty TNHH ĐT Xuất nhập khẩu Đại Dương.',
      '',
      'Ngày tiếp nhận hồ sơ: 19/01/2021.',
      'Lô hàng: 02 tủ kết đông lạnh liên hợp.',
      'Nhãn hiệu: EUROCOOL.',
      'Model: EURO-415CBG và EURO- 498WPM.',
      'Nguyên nhân kéo dài thử nghiệm: ảnh hưởng dịch Covid-19, phòng thử nghiệm làm việc luân phiên.',
      'Dự kiến trả kết quả: 27/02/2021.',
    ].join('\n');

    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={onApply} />);

    // Select IEMM official template (iemm-03)
    fireEvent.click(screen.getByText('Viện IEMM'));
    fireEvent.click(screen.getByText('Công văn hành chính'));
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }));

    // Step 2: Paste IEMM sample
    fireEvent.change(screen.getByRole('textbox', { name: 'Nội dung nguồn' }), {
      target: { value: iemmSample },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục soạn thủ công' }));

    // Step 3 -> Step 4
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }));
    expect(screen.getByRole('heading', { name: /Bước 4 · Hiệu chỉnh/i })).toBeVisible();

    // Step 4 -> Step 5
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }));
    expect(screen.getByRole('heading', { name: /Bước 5 · Xác nhận trường/i })).toBeVisible();

    // Verify fields
    expect(screen.getByLabelText('Kính gửi')).toHaveValue(
      'Chi cục Hải quan CK cảng Hải Phòng khu vực I\nCông ty TNHH ĐT Xuất nhập khẩu Đại Dương'
    );
    expect(screen.getByLabelText('Trích yếu nội dung')).toHaveValue(
      'Thông báo thời gian thử nghiệm hiệu suất năng lượng'
    );
    expect(screen.getByLabelText('Ngày ban hành')).toHaveValue('');

    // Apply
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận và tạo văn bản' }));
    expect(onApply).toHaveBeenCalledOnce();
    const result = onApply.mock.calls[0][0];
    expect(result.templateId).toBe('iemm-03');
    expect(result.body).toContain('EURO-415CBG');
    expect(result.body).toContain('EURO- 498WPM');
  });

  it('retains the reviewed draft when the workspace declines an overwrite', () => {
    const onApply = vi.fn(() => false);
    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={onApply} />);
    selectTemplateAndPasteSource();
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục soạn thủ công' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Bản nháp nội dung' }), {
      target: { value: 'Nội dung đã duyệt' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận và tạo văn bản' }));

    expect(onApply).toHaveBeenCalledOnce();
    expect(screen.getByRole('heading', { name: /Bước 5 · Xác nhận trường/i })).toBeVisible();
    expect(screen.getByText('Nội dung đã duyệt')).toBeVisible();
  });

  it('does not enable the AI action for a mock or placeholder API key', () => {
    vi.stubGlobal('fetch', vi.fn());
    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={vi.fn()} />);
    selectTemplateAndPasteSource();
    fireEvent.change(screen.getByLabelText('Khóa API'), { target: { value: 'mock' } });

    expect(screen.getByRole('button', { name: 'Tạo bản nháp bằng AI' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Tiếp tục soạn thủ công' })).toBeEnabled();
  });

  it('rejects a mock-mode response from the existing AI endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      content: 'Nội dung mô phỏng',
      model: 'mock-administrative-v1',
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={vi.fn()} />);
    selectTemplateAndPasteSource();
    fireEvent.change(screen.getByLabelText('Khóa API'), { target: { value: 'real-looking-key' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo bản nháp bằng AI' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/mô phỏng/i);
    expect(screen.queryByRole('heading', { name: /Bước 3 · Đối chiếu/i })).not.toBeInTheDocument();
  });

  it('asks before closing a wizard that contains un-applied work', () => {
    const onClose = vi.fn();
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<AiDraftingWizardModal onClose={onClose} onApply={vi.fn()} />);
    selectTemplateAndPasteSource();
    fireEvent.click(screen.getByRole('button', { name: 'Đóng trình soạn thảo AI' }));

    expect(confirmSpy).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
    confirmSpy.mockRestore();
  });

  it('renders quick API key link and toggles quick guide', () => {
    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={vi.fn()} />);
    selectTemplateAndPasteSource();

    // Default provider is OpenAI
    const link = screen.getByRole('link', { name: /Lấy API key OpenAI/i });
    expect(link).toHaveAttribute('href', 'https://platform.openai.com/api-keys');
    expect(link).toHaveAttribute('target', '_blank');

    // Switch provider to Gemini
    fireEvent.change(screen.getByLabelText('Nhà cung cấp AI'), { target: { value: 'gemini' } });
    const geminiLink = screen.getByRole('link', { name: /Lấy API key Gemini/i });
    expect(geminiLink).toHaveAttribute('href', 'https://aistudio.google.com/app/apikey');

    // Toggle quick guide
    const guideBtn = screen.getByRole('button', { name: 'Hướng dẫn nhanh cách lấy API key' });
    expect(screen.queryByText(/Hướng dẫn lấy API key Google Gemini/i)).not.toBeInTheDocument();

    fireEvent.click(guideBtn);
    expect(screen.getByText(/Hướng dẫn lấy API key Google Gemini/i)).toBeInTheDocument();
    expect(screen.getByText(/Đăng nhập tài khoản Google và nhấn "Create API key"/i)).toBeInTheDocument();

    // Close guide
    fireEvent.click(screen.getByRole('button', { name: 'Đóng hướng dẫn' }));
    expect(screen.queryByText(/Hướng dẫn lấy API key Google Gemini/i)).not.toBeInTheDocument();
  });

  it('allows selecting AI model, shows recommendations and supports custom model ID', () => {
    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={vi.fn()} />);
    selectTemplateAndPasteSource();

    // Default provider is OpenAI, model defaults to gpt-4o-mini
    const modelSelect = screen.getByLabelText('Mô hình AI');
    expect(modelSelect).toHaveValue('gpt-4o-mini');
    expect(screen.getByText('★ Khuyên dùng')).toBeInTheDocument();

    // Switch to Gemini: model switches to gemini-2.0-flash
    fireEvent.change(screen.getByLabelText('Nhà cung cấp AI'), { target: { value: 'gemini' } });
    expect(modelSelect).toHaveValue('gemini-2.0-flash');

    // Switch model within Gemini to gemini-1.5-pro
    fireEvent.change(modelSelect, { target: { value: 'gemini-1.5-pro' } });
    expect(modelSelect).toHaveValue('gemini-1.5-pro');

    // Select custom model option
    fireEvent.change(modelSelect, { target: { value: '__custom__' } });
    const customInput = screen.getByLabelText('Mã model tùy chỉnh');
    expect(customInput).toBeInTheDocument();

    fireEvent.change(customInput, { target: { value: 'gemini-exp-1206' } });
    expect(customInput).toHaveValue('gemini-exp-1206');
  });

  it('discovers and refreshes usable models from the API for the entered key', async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url === '/api/ai/models') {
        return new Response(JSON.stringify({
          models: ['gpt-4o', 'gpt-4o-mini', 'o3-mini'],
          recommended: 'gpt-4o',
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      return new Response(JSON.stringify({}), { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={vi.fn()} />);
    selectTemplateAndPasteSource();

    const refreshBtn = screen.getByRole('button', { name: 'Kiểm tra và làm mới danh sách mô hình' });
    expect(refreshBtn).toBeDisabled();

    // Enter API key
    fireEvent.change(screen.getByLabelText('Khóa API'), { target: { value: 'sk-real-user-key' } });
    expect(refreshBtn).toBeEnabled();

    // Click refresh
    fireEvent.click(refreshBtn);

    await waitFor(() => {
      expect(screen.getByText(/Đã làm mới 3 mô hình khả dụng từ API/i)).toBeInTheDocument();
    });

    const modelSelect = screen.getByLabelText('Mô hình AI');
    expect(modelSelect).toHaveValue('gpt-4o');
  });

  it('renders searchable comboboxes with droplist and custom input plus date picker in step 5', () => {
    const onApply = vi.fn((_result: DraftingWizardResult) => true);
    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={onApply} />);

    selectTemplateAndPasteSource('Nội dung thử nghiệm bước 5.');
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục soạn thủ công' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }));

    expect(screen.getByRole('heading', { name: /Bước 5/i })).toBeInTheDocument();

    const agencyCombo = screen.getByRole('combobox', { name: 'Cơ quan ban hành' });
    fireEvent.keyDown(agencyCombo, { key: 'ArrowDown' });
    fireEvent.click(screen.getByRole('option', { name: /TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP \(TVCI\)/i }));

    const placeCombo = screen.getByRole('combobox', { name: 'Địa danh' });
    fireEvent.keyDown(placeCombo, { key: 'ArrowDown' });
    fireEvent.change(placeCombo, { target: { value: 'Thị xã Đông Triều' } });
    fireEvent.click(screen.getByRole('button', { name: /Dùng giá trị mới/i }));
    expect(placeCombo).toHaveValue('Thị xã Đông Triều');

    const dateInput = screen.getByLabelText('Ngày ban hành');
    fireEvent.change(dateInput, { target: { value: '25/11/2026' } });

    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận và tạo văn bản' }));

    expect(onApply).toHaveBeenCalledTimes(1);
    expect(onApply.mock.calls[0][0].fields).toMatchObject({
      agencyName: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
      place: 'Thị xã Đông Triều',
      NGAY_BAN_HANH: '25/11/2026',
    });
  });
});
