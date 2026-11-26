import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TemplateReviewStep } from './TemplateReviewStep';
import { fillTemplateFieldsInDoc, extractTemplateValuesFromDoc, renderTemplateToTiptapDoc } from '@/templates/engine';
import { getTemplateById } from '@/templates/catalog';

describe('Task 06: TemplateReviewStep, A4DocumentPreview, and two-way sync', () => {
  it('filters out primary body field, groups fields, marks missing required fields, and renders official A4 preview', () => {
    render(
      <TemplateReviewStep
        templateId="tvci-cv"
        fields={{
          agencyName: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
          parentAgencyName: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
          SO_KY_HIEU: '',
          place: 'Hà Nội',
          NGAY_BAN_HANH: '',
          TRICH_YEU: 'Thông báo thời gian thử nghiệm',
          KINH_GUI: 'Công ty TNHH Đại Dương',
          signerRole: 'GIÁM ĐỐC',
          NGUOI_KY: 'Nguyễn Văn A',
          NOI_NHAN: '- Như trên;\n- Lưu: VT.',
        }}
        body="Nội dung thân công văn về thiết bị EURO-415CBG."
        onChangeField={vi.fn()}
      />
    );

    // Must NOT duplicate primary body field (NOI_DUNG) in Step 5 metadata form
    expect(screen.queryByLabelText('Nội dung công văn')).not.toBeInTheDocument();

    // Missing required field indicators for unissued SO_KY_HIEU and NGAY_BAN_HANH
    expect(screen.getAllByText('Cần bổ sung').length).toBeGreaterThanOrEqual(2);

    // Official A4 preview renders full template components (Quốc hiệu, Cơ quan, Trích yếu, Kính gửi, Body, Người ký)
    const previewSheet = screen.getByTestId('wizard-a4-preview-sheet');
    expect(previewSheet).toHaveStyle({ width: '210mm', minHeight: '297mm' });
    expect(previewSheet).toHaveTextContent('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM');
    expect(previewSheet).toHaveTextContent('Độc lập - Tự do - Hạnh phúc');
    expect(previewSheet).toHaveTextContent('TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP');
    expect(previewSheet).toHaveTextContent('V/v Thông báo thời gian thử nghiệm');
    expect(previewSheet).toHaveTextContent('Công ty TNHH Đại Dương');
    expect(previewSheet).toHaveTextContent('EURO-415CBG');
    expect(previewSheet).toHaveTextContent('Nguyễn Văn A');
  });

  it('switches mobile tabs between Thông tin and Xem trước', () => {
    render(
      <TemplateReviewStep
        templateId="iemm-01"
        fields={{}}
        body="Điều 1. Ban hành quy định."
        onChangeField={vi.fn()}
      />
    );

    // Body field for quyet_dinh (QUYET_DINH_DIEU) must not be duplicated in Step 5
    expect(screen.queryByLabelText('Các điều khoản quyết định')).not.toBeInTheDocument();

    const infoTab = screen.getByRole('tab', { name: 'Thông tin' });
    const previewTab = screen.getByRole('tab', { name: 'Xem trước' });
    expect(infoTab).toHaveAttribute('aria-selected', 'true');

    fireEvent.click(previewTab);
    expect(previewTab).toHaveAttribute('aria-selected', 'true');
    expect(infoTab).toHaveAttribute('aria-selected', 'false');
  });

  it('supports two-way sync between form fields and rendered Tiptap A4 document even when date starts blank', () => {
    const template = getTemplateById('tvci-cv')!;
    const initialDoc = renderTemplateToTiptapDoc(template, {
      agencyName: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
      SO_KY_HIEU: '',
      place: 'Hà Nội',
      NGAY_BAN_HANH: '',
      TRICH_YEU: 'Thử nghiệm thiết bị',
      KINH_GUI: 'Công ty A',
      NOI_DUNG: 'Đoạn nội dung 1.',
      signerRole: 'GIÁM ĐỐC',
      NGUOI_KY: 'Trần B',
      NOI_NHAN: '- Như trên;',
    });

    // Update blank date & doc number in form -> updates A4 AST
    const { doc: updatedDoc } = fillTemplateFieldsInDoc(initialDoc, {
      SO_KY_HIEU: '88/TVCI-VP',
      place: 'Quảng Ninh',
      NGAY_BAN_HANH: '27/11/2026',
      TRICH_YEU: 'Thử nghiệm thiết bị mới',
      KINH_GUI: 'Công ty B',
      NGUOI_KY: 'Lê C',
    });

    const jsonText = JSON.stringify(updatedDoc);
    expect(jsonText).toContain('Số: 88/TVCI-VP');
    expect(jsonText).toContain('Quảng Ninh, ngày 27 tháng 11 năm 2026');
    expect(jsonText).toContain('V/v Thử nghiệm thiết bị mới');
    expect(jsonText).toContain('Công ty B');
    expect(jsonText).toContain('Lê C');

    // Extract back from edited A4 AST -> syncs back into form values
    const extracted = extractTemplateValuesFromDoc(updatedDoc, template, {});
    expect(extracted.SO_KY_HIEU).toBe('88/TVCI-VP');
    expect(extracted.place).toBe('Quảng Ninh');
    expect(extracted.NGAY_BAN_HANH).toBe('27/11/2026');
    expect(extracted.TRICH_YEU).toBe('Thử nghiệm thiết bị mới');
    expect(extracted.KINH_GUI).toBe('Công ty B');
    expect(extracted.NGUOI_KY).toBe('Lê C');
    expect(extracted.NOI_DUNG).toContain('Đoạn nội dung 1.');
  });
});
