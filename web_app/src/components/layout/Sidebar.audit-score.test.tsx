import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ValidationIssue } from '@/rules/models';
import { Sidebar } from './Sidebar';

const finding: ValidationIssue = {
  id: 'paper-size',
  ruleId: 'page.paperSize',
  targetId: 'page',
  componentType: 'PAGE',
  message: 'Khổ giấy chưa đúng quy định',
  severity: 'error',
  autoFixable: false,
  actual: 'Letter',
  expected: 'A4',
};

const evaluatedAt = new Date('2026-10-14T00:00:00.000Z');

function renderAuditSidebar(props: {
  healthScore?: number;
  issueCount?: number;
  issues?: ValidationIssue[];
  lastEvaluatedAt?: Date | null;
} = {}) {
  return render(
    <Sidebar
      isOpen
      activeTab="audit"
      onTabChange={() => undefined}
      onClose={() => undefined}
      {...props}
    />,
  );
}

describe('sidebar audit score', () => {
  it('shows an available score when the completed audit found no issues', () => {
    renderAuditSidebar({ healthScore: 100, lastEvaluatedAt: evaluatedAt });

    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('Chưa phát hiện lỗi trong phạm vi kiểm tra')).toBeInTheDocument();
  });

  it('shows an available score and keeps findings visible when issues exist', () => {
    renderAuditSidebar({
      healthScore: 82,
      issueCount: 1,
      issues: [finding],
      lastEvaluatedAt: evaluatedAt,
    });

    expect(screen.getByText('82%')).toBeInTheDocument();
    expect(screen.getByText(finding.message)).toBeInTheDocument();
  });

  it.each([
    ['NaN', Number.NaN, 'NaN%'],
    ['Infinity', Number.POSITIVE_INFINITY, 'Infinity%'],
    ['a negative value', -1, '-1%'],
    ['a value over 100', 101, '101%'],
  ])('never renders a percentage for %s and still shows findings', (_name, healthScore, invalidText) => {
    renderAuditSidebar({
      healthScore,
      issueCount: 1,
      issues: [finding],
      lastEvaluatedAt: evaluatedAt,
    });

    expect(screen.getByText('Chưa đủ dữ liệu')).toBeInTheDocument();
    expect(screen.queryByText(invalidText)).not.toBeInTheDocument();
    expect(screen.getByText(finding.message)).toBeInTheDocument();
  });

  it('distinguishes a missing score before the first completed audit', () => {
    renderAuditSidebar({ issues: [], lastEvaluatedAt: null });

    expect(screen.getByText('Chưa đánh giá')).toBeInTheDocument();
    expect(screen.queryByText('100%')).not.toBeInTheDocument();
    expect(screen.getByText('Chưa có kết quả kiểm tra')).toBeInTheDocument();
  });

  it('reports insufficient data after an audit with no findings but no valid score', () => {
    renderAuditSidebar({ healthScore: Number.NaN, issues: [], lastEvaluatedAt: evaluatedAt });

    expect(screen.getByText('Chưa đủ dữ liệu')).toBeInTheDocument();
    expect(screen.getByText('Chưa phát hiện lỗi trong phạm vi kiểm tra')).toBeInTheDocument();
  });
});
