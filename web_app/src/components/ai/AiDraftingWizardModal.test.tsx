import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AiDraftingWizardModal, type DraftingWizardResult } from './AiDraftingWizardModal';

function selectTemplateAndPasteSource(customSource?: string) {
  // Step 1: Click on the TVCI template card
  fireEvent.click(screen.getByRole('button', { name: /Công văn TVCI chuẩn/i }));
  fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }));

  // Step 2: Paste source content
  const sourceInput = screen.getByRole('textbox', { name: 'Nội dung nguồn' });
  fireEvent.change(sourceInput, {
    target: {
      value: customSource || 'Kính gửi: Công ty A\nKính gửi: Trung tâm B\nMã thiết bị EUROCOOL EC-900.',
    },
  });
}

function openAiConfigPanel() {
  const toggleBtn = screen.getByRole('button', { name: /Cấu hình AI/i });
  if (toggleBtn.getAttribute('aria-expanded') !== 'true') {
    fireEvent.click(toggleBtn);
  }
}

describe('AI drafting wizard modal (5-step comprehensive suite)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });

  it('continues in manual mode through steps 3 and 4 without calling AI when no API key is configured', () => {
    const onApply = vi.fn();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={onApply} />);

    expect(screen.getByRole('heading', { name: 'Trợ lý soạn thảo văn bản' })).toBeVisible();
    selectTemplateAndPasteSource();
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục soạn thủ công' }));

    // Step 3: Comparison
    expect(screen.getByRole('heading', { name: /Đối chiếu nội dung nguồn/i })).toBeVisible();
    expect(fetchMock).not.toHaveBeenCalled();

    // Advance to Step 4: Refinement
    fireEvent.click(screen.getByRole('button', { name: 'Hiệu chỉnh bản thảo' }));
    expect(screen.getByRole('heading', { name: /Hiệu chỉnh và hoàn thiện nội dung/i })).toBeVisible();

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
    openAiConfigPanel();
    fireEvent.change(screen.getByLabelText('Khóa API'), { target: { value: 'user-key' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo bản thảo AI' }));

    // Wait for step 3
    await screen.findByRole('heading', { name: /Đối chiếu nội dung nguồn/i });
    expect(screen.getByText('Bản nháp ban đầu từ AI')).toBeVisible();

    // Go to step 4
    fireEvent.click(screen.getByRole('button', { name: 'Hiệu chỉnh bản thảo' }));
    expect(screen.getByRole('heading', { name: /Hiệu chỉnh và hoàn thiện nội dung/i })).toBeVisible();

    const draft = screen.getByRole('textbox', { name: 'Bản nháp nội dung' });
    fireEvent.change(draft, { target: { value: 'Bản nháp ban đầu đã được sửa tay' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Yêu cầu chỉnh sửa' }), {
      target: { value: 'Giữ nguyên dữ kiện, rút gọn câu.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Viết lại toàn bộ' }));

    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Bản AI đề xuất' })).toHaveValue('Bản AI chỉnh sửa mới'));
    expect(draft).toHaveValue('Bản nháp ban đầu đã được sửa tay');
    expect(onApply).not.toHaveBeenCalled();

    // Accept candidate
    fireEvent.click(screen.getByRole('button', { name: 'Chấp nhận đề xuất' }));
    expect(draft).toHaveValue('Bản AI chỉnh sửa mới');

    // Go to step 5
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra và hoàn thiện văn bản' }));
    expect(screen.getByRole('heading', { name: /Xác nhận thông tin và xem trước A4/i })).toBeVisible();
    expect(screen.getByLabelText(/Kính gửi/i)).toHaveValue('Công ty A\nTrung tâm B');
    expect(screen.getByLabelText(/Ngày ban hành/i)).toHaveValue('');

    // Apply
    fireEvent.click(screen.getByRole('button', { name: 'Đưa vào văn bản A4' }));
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

    // Filter IEMM official template (iemm-03)
    fireEvent.click(screen.getByRole('button', { name: 'IEMM' }));
    fireEvent.click(screen.getByRole('button', { name: /Công văn hành chính/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }));

    // Step 2: Paste IEMM sample
    fireEvent.change(screen.getByRole('textbox', { name: 'Nội dung nguồn' }), {
      target: { value: iemmSample },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục soạn thủ công' }));

    // Step 3 -> Step 4
    fireEvent.click(screen.getByRole('button', { name: 'Hiệu chỉnh bản thảo' }));
    expect(screen.getByRole('heading', { name: /Hiệu chỉnh và hoàn thiện nội dung/i })).toBeVisible();

    // Step 4 -> Step 5
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra và hoàn thiện văn bản' }));
    expect(screen.getByRole('heading', { name: /Xác nhận thông tin và xem trước A4/i })).toBeVisible();

    expect(screen.getByLabelText(/Kính gửi/i)).toHaveValue(
      'Chi cục Hải quan CK cảng Hải Phòng khu vực I\nCông ty TNHH ĐT Xuất nhập khẩu Đại Dương'
    );
    expect(screen.getByLabelText(/Trích yếu nội dung/i)).toHaveValue(
      'Thông báo thời gian thử nghiệm hiệu suất năng lượng'
    );
    expect(screen.getByLabelText(/Ngày ban hành/i)).toHaveValue('');

    fireEvent.click(screen.getByRole('button', { name: 'Đưa vào văn bản A4' }));
    expect(onApply).toHaveBeenCalledOnce();
    const result = onApply.mock.calls[0][0];
    expect(result.templateId).toBe('iemm-03');
    expect(result.body).toContain('EURO-415CBG');
    expect(result.body).toContain('EURO- 498WPM');
  });

  it('retains the reviewed draft and session when workspace declines an overwrite', () => {
    const onApply = vi.fn(() => false);
    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={onApply} />);
    selectTemplateAndPasteSource();
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục soạn thủ công' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hiệu chỉnh bản thảo' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Bản nháp nội dung' }), {
      target: { value: 'Nội dung đã duyệt' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra và hoàn thiện văn bản' }));
    fireEvent.click(screen.getByRole('button', { name: 'Đưa vào văn bản A4' }));

    expect(onApply).toHaveBeenCalledOnce();
    expect(screen.getByRole('heading', { name: /Xác nhận thông tin và xem trước A4/i })).toBeVisible();
    expect(screen.getByTestId('wizard-a4-preview-sheet')).toHaveTextContent('Nội dung đã duyệt');
  });

  it('does not enable AI action for mock keys and rejects mock-mode responses', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      content: 'Nội dung mô phỏng',
      model: 'mock-administrative-v1',
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={vi.fn()} />);
    selectTemplateAndPasteSource();
    openAiConfigPanel();

    const keyInput = screen.getByLabelText('Khóa API');
    fireEvent.change(keyInput, { target: { value: 'mock' } });
    expect(screen.getByRole('button', { name: 'Tạo bản thảo AI' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Tiếp tục soạn thủ công' })).toBeEnabled();

    fireEvent.change(keyInput, { target: { value: 'real-looking-key' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo bản thảo AI' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/mô phỏng/i);
    expect(screen.queryByRole('heading', { name: /Đối chiếu nội dung nguồn/i })).not.toBeInTheDocument();
  });

  it('preserves draft & pending candidate across temporary Close/Reopen without storing API key, while Bắt đầu lại clears draft', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ content: 'Bản thảo ban đầu' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ content: 'Đề xuất chưa duyệt' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const onClose = vi.fn();
    const { unmount } = render(<AiDraftingWizardModal onClose={onClose} onApply={vi.fn()} />);
    selectTemplateAndPasteSource('Nội dung nguồn phiên làm việc');
    openAiConfigPanel();
    fireEvent.change(screen.getByLabelText('Khóa API'), { target: { value: 'secret-session-key' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo bản thảo AI' }));
    await screen.findByRole('heading', { name: /Đối chiếu nội dung nguồn/i });

    fireEvent.click(screen.getByRole('button', { name: 'Hiệu chỉnh bản thảo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Viết lại toàn bộ' }));
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Bản AI đề xuất' })).toHaveValue('Đề xuất chưa duyệt'));

    // Temporary close preserves draft & candidate in sessionStorage (without apiKey)
    fireEvent.click(screen.getByRole('button', { name: 'Đóng trợ lý soạn thảo' }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(JSON.stringify(sessionStorage)).not.toContain('secret-session-key');
    unmount();

    // Reopen restores Step 4, draft, and pending AI proposal
    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={vi.fn()} />);
    expect(screen.getByRole('heading', { name: /Hiệu chỉnh và hoàn thiện nội dung/i })).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Bản nháp nội dung' })).toHaveValue('Bản thảo ban đầu');
    expect(screen.getByRole('textbox', { name: 'Bản AI đề xuất' })).toHaveValue('Đề xuất chưa duyệt');

    // Reset ("Bắt đầu lại") asks confirmation and clears session draft
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: /Bắt đầu lại/i }));
    expect(confirmSpy).toHaveBeenCalledOnce();
    expect(screen.getByRole('heading', { name: /Chọn biểu mẫu chính thức/i })).toBeVisible();
  });

  it('rewrites only the selected passage and preserves all unselected paragraphs verbatim', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ content: 'Đoạn 2 đã tối ưu gọn gàng.' }), { status: 200 })
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={vi.fn()} />);
    selectTemplateAndPasteSource('Đoạn 1 mở đầu.\nĐoạn 2 hơi dài và lủng củng.\nĐoạn 3 kết thúc.');
    openAiConfigPanel();
    fireEvent.change(screen.getByLabelText('Khóa API'), { target: { value: 'real-key' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục soạn thủ công' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hiệu chỉnh bản thảo' }));

    const draft = screen.getByRole('textbox', { name: 'Bản nháp nội dung' }) as HTMLTextAreaElement;
    const target = 'Đoạn 2 hơi dài và lủng củng.';
    const start = draft.value.indexOf(target);
    const end = start + target.length;
    draft.setSelectionRange(start, end);
    fireEvent.select(draft);

    fireEvent.click(screen.getByRole('button', { name: /Viết lại đoạn đang chọn/i }));
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Bản AI đề xuất' })).toHaveValue(
        'Đoạn 1 mở đầu.\nĐoạn 2 đã tối ưu gọn gàng.\nĐoạn 3 kết thúc.'
      )
    );

    fireEvent.click(screen.getByRole('button', { name: 'Chấp nhận đề xuất' }));
    expect(draft).toHaveValue('Đoạn 1 mở đầu.\nĐoạn 2 đã tối ưu gọn gàng.\nĐoạn 3 kết thúc.');
  });

  it('migrates compatible user-edited fields and preserves source/body when changing templates mid-flow', () => {
    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={vi.fn()} />);
    selectTemplateAndPasteSource('Kính gửi: Công ty A\nNội dung giữ nguyên khi đổi mẫu.');
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục soạn thủ công' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hiệu chỉnh bản thảo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra và hoàn thiện văn bản' }));

    fireEvent.change(screen.getByLabelText('Người ký'), { target: { value: 'Nguyễn Văn Ký' } });

    // Jump back to Step 1 and switch to IEMM Công văn hành chính
    fireEvent.click(screen.getByRole('button', { name: /Chọn biểu mẫu/i }));
    fireEvent.click(screen.getByRole('button', { name: 'IEMM' }));
    fireEvent.click(screen.getByRole('button', { name: /Công văn hành chính/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }));

    // Step 2 keeps sourceText intact
    expect(screen.getByRole('textbox', { name: 'Nội dung nguồn' })).toHaveValue(
      'Kính gửi: Công ty A\nNội dung giữ nguyên khi đổi mẫu.'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục soạn thủ công' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hiệu chỉnh bản thảo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra và hoàn thiện văn bản' }));

    // Compatible field NGUOI_KY survived template switch
    expect(screen.getByLabelText('Người ký')).toHaveValue('Nguyễn Văn Ký');
  });

  it('warns when sourceText changes after draft creation and supports cancelling in-flight AI requests', async () => {
    let rejectOrResolvePending: ((res: Response) => void) | null = null;
    const fetchMock = vi.fn().mockImplementation(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((resolve, reject) => {
          rejectOrResolvePending = resolve;
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        })
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={vi.fn()} />);
    selectTemplateAndPasteSource('Nguồn ban đầu');
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục soạn thủ công' }));

    // Back to Step 2 and edit sourceText -> stale notice appears
    fireEvent.click(screen.getByRole('button', { name: 'Quay lại' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Nội dung nguồn' }), {
      target: { value: 'Nguồn đã sửa đổi mới' },
    });
    expect(screen.getByText(/Nội dung nguồn đã thay đổi/i)).toBeVisible();

    // Update draft from new source
    fireEvent.click(screen.getByRole('button', { name: /Cập nhật theo nguồn mới/i }));

    // Enter API key and trigger AI request, then cancel it
    openAiConfigPanel();
    fireEvent.change(screen.getByLabelText('Khóa API'), { target: { value: 'real-key' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo bản thảo AI' }));

    const cancelBtn = await screen.findByRole('button', { name: /Hủy yêu cầu/i });
    fireEvent.click(cancelBtn);

    await waitFor(() => expect(screen.queryByRole('button', { name: /Hủy yêu cầu/i })).not.toBeInTheDocument());
    expect(screen.getByRole('textbox', { name: 'Nội dung nguồn' })).toHaveValue('Nguồn đã sửa đổi mới');
    void rejectOrResolvePending;
  });

  it('renders quick API key link, quick guide, and discovers models inside collapsible AiConfigurationPanel', async () => {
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
    openAiConfigPanel();

    const link = screen.getByRole('link', { name: /Lấy API key OpenAI/i });
    expect(link).toHaveAttribute('href', 'https://platform.openai.com/api-keys');

    const refreshBtn = screen.getByRole('button', { name: 'Kiểm tra và làm mới danh sách mô hình' });
    expect(refreshBtn).toBeDisabled();

    fireEvent.change(screen.getByLabelText('Khóa API'), { target: { value: 'sk-real-user-key' } });
    expect(refreshBtn).toBeEnabled();
    fireEvent.click(refreshBtn);

    await waitFor(() => expect(screen.getByText(/Đã làm mới 3 mô hình khả dụng từ API/i)).toBeInTheDocument());
    expect(screen.getByLabelText('Mô hình AI')).toHaveValue('gpt-4o');

    // Switch to Gemini and toggle quick guide
    fireEvent.change(screen.getByLabelText('Nhà cung cấp AI'), { target: { value: 'gemini' } });
    expect(screen.getByRole('link', { name: /Lấy API key Gemini/i })).toHaveAttribute(
      'href',
      'https://aistudio.google.com/app/apikey'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Hướng dẫn nhanh cách lấy API key' }));
    expect(screen.getByText(/Hướng dẫn lấy API key Google Gemini/i)).toBeInTheDocument();
  });

  it('handles 429 quota error gracefully without losing source or draft content', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Rate limit exceeded' }), { status: 429 })
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={vi.fn()} />);
    selectTemplateAndPasteSource('Dữ liệu quan trọng cần giữ');
    openAiConfigPanel();
    fireEvent.change(screen.getByLabelText('Khóa API'), { target: { value: 'real-key' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo bản thảo AI' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/hạn ngạch|quota/i);
    expect(screen.getByRole('textbox', { name: 'Nội dung nguồn' })).toHaveValue('Dữ liệu quan trọng cần giữ');
  });

  it('renders searchable comboboxes and date picker in step 5', () => {
    const onApply = vi.fn<(result: DraftingWizardResult) => boolean>(() => true);
    render(<AiDraftingWizardModal onClose={vi.fn()} onApply={onApply} />);

    selectTemplateAndPasteSource('Nội dung thử nghiệm bước 5.');
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục soạn thủ công' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hiệu chỉnh bản thảo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra và hoàn thiện văn bản' }));

    const agencyCombo = screen.getByRole('combobox', { name: 'Cơ quan ban hành' });
    fireEvent.keyDown(agencyCombo, { key: 'ArrowDown' });
    fireEvent.click(screen.getByRole('option', { name: /TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP \(TVCI\)/i }));

    const placeCombo = screen.getByRole('combobox', { name: 'Địa danh' });
    fireEvent.keyDown(placeCombo, { key: 'ArrowDown' });
    fireEvent.change(placeCombo, { target: { value: 'Thị xã Đông Triều' } });
    fireEvent.click(screen.getByRole('button', { name: /Dùng giá trị mới/i }));
    expect(placeCombo).toHaveValue('Thị xã Đông Triều');

    const dateInput = screen.getByLabelText(/Ngày ban hành/i);
    fireEvent.change(dateInput, { target: { value: '25/11/2026' } });

    fireEvent.click(screen.getByRole('button', { name: 'Đưa vào văn bản A4' }));

    expect(onApply).toHaveBeenCalledTimes(1);
    expect(onApply.mock.calls[0][0].fields).toMatchObject({
      agencyName: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
      place: 'Thị xã Đông Triều',
      NGAY_BAN_HANH: '25/11/2026',
    });
  });
});
