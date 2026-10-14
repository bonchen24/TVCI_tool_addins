import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Sidebar } from '@/components/layout/Sidebar';
import type { ValidationIssue } from '@/rules/models';

describe('Audit Panel UI: Sidebar Audit Tab & Interactions', () => {
  it('renders health score and issue list with severity badges and component tags', () => {
    const mockIssues: ValidationIssue[] = [
      {
        id: 'iss-1',
        ruleId: 'component.NATIONAL_EMBLEM.fontName',
        targetId: 'node-0',
        paragraphIndex: 0,
        category: 'header',
        componentType: 'NATIONAL_EMBLEM',
        message: '[Quốc hiệu] Sai phông chữ',
        severity: 'error',
        status: 'FAIL',
        autoFixable: true,
        actual: 'Arial',
        expected: 'Times New Roman',
      },
      {
        id: 'iss-2',
        ruleId: 'body.fontSize',
        targetId: 'node-3',
        paragraphIndex: 3,
        category: 'body',
        componentType: 'BODY',
        message: 'Sai cỡ chữ',
        severity: 'warning',
        status: 'FAIL',
        autoFixable: true,
        actual: 16,
        expected: '13-14',
      },
    ];

    render(
      <Sidebar
        isOpen={true}
        activeTab="audit"
        onTabChange={vi.fn()}
        onClose={vi.fn()}
        healthScore={82}
        issueCount={2}
        issues={mockIssues}
      />
    );

    expect(screen.getByText('Điểm chuẩn thể thức')).toBeInTheDocument();
    expect(screen.getByText('82%')).toBeInTheDocument();
    expect(screen.getByText('Danh sách phát hiện (2)')).toBeInTheDocument();

    // Badges & elements
    expect(screen.getByText('Nghiêm trọng')).toBeInTheDocument();
    expect(screen.getByText('Cảnh báo')).toBeInTheDocument();
    expect(screen.getByText('Quốc hiệu')).toBeInTheDocument();
    expect(screen.getByText('Thân bài')).toBeInTheDocument();

    // Actual vs expected
    expect(screen.getByText(/Arial/)).toBeInTheDocument();
    expect(screen.getByText(/Times New Roman/)).toBeInTheDocument();
  });

  it('triggers onApplySafeFix when clicking Sửa an toàn button', () => {
    const handleApplySafeFix = vi.fn();
    const fixableIssue: ValidationIssue = {
      id: 'iss-safe-fix',
      ruleId: 'body.alignment',
      targetId: 'node-1',
      paragraphIndex: 1,
      category: 'body',
      componentType: 'BODY',
      message: 'Sai căn lề đoạn văn',
      severity: 'error',
      status: 'FAIL',
      autoFixable: true,
      actual: 'Left',
      expected: 'Justified',
    };
    render(
      <Sidebar
        isOpen={true}
        activeTab="audit"
        onTabChange={vi.fn()}
        onClose={vi.fn()}
        healthScore={70}
        issueCount={1}
        issues={[fixableIssue]}
        onApplySafeFix={handleApplySafeFix}
      />
    );

    const safeFixBtn = screen.getByRole('button', { name: /Sửa an toàn/i });
    expect(safeFixBtn).toBeEnabled();
    fireEvent.click(safeFixBtn);
    expect(handleApplySafeFix).toHaveBeenCalledTimes(1);
  });

  it('triggers onFixIssue when clicking Sửa mục này on an individual issue card', () => {
    const handleFixIssue = vi.fn();
    const mockIssue: ValidationIssue = {
      id: 'iss-test',
      ruleId: 'body.alignment',
      targetId: 'node-1',
      paragraphIndex: 1,
      category: 'body',
      componentType: 'BODY',
      message: 'Sai căn lề đoạn văn',
      severity: 'error',
      status: 'FAIL',
      autoFixable: true,
      actual: 'Left',
      expected: 'Justified',
    };

    render(
      <Sidebar
        isOpen={true}
        activeTab="audit"
        onTabChange={vi.fn()}
        onClose={vi.fn()}
        healthScore={90}
        issueCount={1}
        issues={[mockIssue]}
        onFixIssue={handleFixIssue}
      />
    );

    const singleFixBtn = screen.getByRole('button', { name: /Sửa mục này/i });
    fireEvent.click(singleFixBtn);
    expect(handleFixIssue).toHaveBeenCalledWith(mockIssue);
  });

  it('shows a neutral scoped result and manual review note when no issues are reported', () => {
    render(
      <Sidebar
        isOpen={true}
        activeTab="audit"
        onTabChange={vi.fn()}
        onClose={vi.fn()}
        healthScore={100}
        issueCount={0}
        issues={[]}
      />
    );

    expect(screen.getByText('Chưa phát hiện lỗi trong phạm vi kiểm tra')).toBeInTheDocument();
    expect(screen.getByText(/chỉ hỗ trợ rà soát, không thay thế thẩm định thủ công/i)).toBeInTheDocument();
    expect(screen.queryByText('100%')).not.toBeInTheDocument();
    const safeFixBtn = screen.getByRole('button', { name: /Sửa an toàn/i });
    expect(safeFixBtn).toBeDisabled();
  });

  it('reports missing issue details instead of showing a fabricated example', () => {
    render(
      <Sidebar
        isOpen={true}
        activeTab="audit"
        onTabChange={vi.fn()}
        onClose={vi.fn()}
        healthScore={100}
        issueCount={2}
        issues={[]}
      />
    );

    expect(screen.getByText(/2 phát hiện được báo cáo nhưng chưa có dữ liệu chi tiết để hiển thị/i)).toBeInTheDocument();
    expect(screen.queryByText(/Tiêu ngữ hiện tại là 14pt/i)).not.toBeInTheDocument();
    expect(screen.getByText(/chỉ hỗ trợ rà soát, không thay thế thẩm định thủ công/i)).toBeInTheDocument();
    expect(screen.queryByText('100%')).not.toBeInTheDocument();
  });

  it('keeps safe and per-issue fix actions unavailable when no issue is auto-fixable', () => {
    const issue: ValidationIssue = {
      id: 'iss-manual-only',
      ruleId: 'body.spacing',
      targetId: 'node-1',
      paragraphIndex: 1,
      category: 'body',
      componentType: 'BODY',
      message: 'Cần rà soát khoảng cách đoạn',
      severity: 'warning',
      status: 'FAIL',
      autoFixable: false,
      actual: 0,
      expected: 6,
    };

    render(
      <Sidebar
        isOpen={true}
        activeTab="audit"
        onTabChange={vi.fn()}
        onClose={vi.fn()}
        issueCount={1}
        issues={[issue]}
        onApplySafeFix={vi.fn()}
        onFixIssue={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: /Sửa an toàn/i })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /Sửa mục này/i })).not.toBeInTheDocument();
    expect(screen.getByText('Cần chỉnh sửa thủ công')).toBeInTheDocument();
  });

  it('does not expose fix actions for an auto-fixable issue when callbacks are missing', () => {
    const issue: ValidationIssue = {
      id: 'iss-no-handlers',
      ruleId: 'body.alignment',
      targetId: 'node-1',
      paragraphIndex: 1,
      category: 'body',
      componentType: 'BODY',
      message: 'Sai căn lề đoạn văn',
      severity: 'error',
      status: 'FAIL',
      autoFixable: true,
      actual: 'Left',
      expected: 'Justified',
    };

    render(
      <Sidebar
        isOpen={true}
        activeTab="audit"
        onTabChange={vi.fn()}
        onClose={vi.fn()}
        issueCount={1}
        issues={[issue]}
      />
    );

    expect(screen.getByRole('button', { name: /Sửa an toàn/i })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /Sửa mục này/i })).not.toBeInTheDocument();
  });

  it('wraps long audit values inside the fixed-width sidebar panel', () => {
    const longMessage = 'Mã_lỗi_có_chuỗi_không_ngắt_'.repeat(8);
    render(
      <Sidebar
        isOpen={true}
        activeTab="audit"
        onTabChange={vi.fn()}
        onClose={vi.fn()}
        issueCount={1}
        issues={[{
          id: 'long-issue',
          ruleId: 'body.longValue',
          targetId: 'node-1',
          paragraphIndex: 1,
          category: 'body',
          componentType: 'BODY',
          message: longMessage,
          severity: 'warning',
          status: 'FAIL',
          autoFixable: false,
          actual: longMessage,
          expected: 'Giá trị theo quy định',
        }]}
      />
    );

    const panel = screen.getByRole('tabpanel');
    const message = screen.getByText(longMessage, { selector: 'p' });

    expect(panel.className).toContain('overflow-x-hidden');
    expect(message.className).toContain('break-words');
    expect(screen.getByText(longMessage, { selector: 'strong' }).className).toContain('break-words');
  });
});
