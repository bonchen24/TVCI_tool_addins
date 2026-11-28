'use client';

import React from 'react';
import { CheckCircle2, CircleHelp, AlertTriangle, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface StatusBarProps {
  wordCount: number;
  paragraphCount: number;
  healthScore: number;
  profileName?: string;
  activeProfile?: string;
  issueCount?: number;
  onProfileChange?: (profileId: string) => void;
  onOpenAudit?: () => void;
}

export function StatusBar({
  wordCount,
  paragraphCount,
  healthScore,
  profileName = 'NĐ 30/2020 TVCI',
  activeProfile = 'NĐ 30/2020 TVCI',
  issueCount = 0,
  onProfileChange,
  onOpenAudit,
}: StatusBarProps) {
  const hasValidHealthScore = Number.isFinite(healthScore) && healthScore >= 0 && healthScore <= 100;
  const isHighEstimate = hasValidHealthScore && healthScore >= 90;
  const isAmber = hasValidHealthScore && healthScore >= 70 && healthScore < 90;
  const isRose = hasValidHealthScore && healthScore < 70;
  const displayedScore = hasValidHealthScore ? `${healthScore}%` : 'Chưa rõ';
  const auditTooltip = hasValidHealthScore
    ? `Điểm chỉ ước tính theo các nội dung trong phạm vi kiểm tra hiện tại (${healthScore}%). Kết quả không xác nhận văn bản đạt chuẩn hoặc đã được ban hành. Bấm để mở danh sách chi tiết.`
    : 'Điểm chưa xác định. Kết quả chỉ phản ánh các nội dung trong phạm vi kiểm tra hiện tại, không xác nhận văn bản đạt chuẩn hoặc đã được ban hành. Bấm để mở danh sách chi tiết.';
  const scoreAccessibleName = hasValidHealthScore
    ? `Điểm ước tính trong phạm vi kiểm tra hiện tại: ${healthScore}%. Không xác nhận văn bản đạt chuẩn hoặc đã được ban hành.${issueCount > 0 ? ` Có ${issueCount} mục cần lưu ý.` : ''}`
    : `Điểm chưa xác định. Không xác nhận văn bản đạt chuẩn hoặc đã được ban hành.${issueCount > 0 ? ` Có ${issueCount} mục cần lưu ý.` : ''}`;

  return (
    <footer className="flex h-8 min-w-0 shrink-0 items-center justify-between gap-2 overflow-hidden border-t border-slate-200 bg-white px-2.5 text-xs text-slate-600 select-none z-10 sm:px-4">
      <div className="flex min-w-0 shrink items-center gap-2 overflow-hidden sm:gap-4">
        <span className="shrink-0 whitespace-nowrap tabular-nums">
          Từ: <strong className="text-slate-800">{wordCount}</strong>
        </span>
        <span data-testid="status-paragraph-count" className="hidden shrink-0 whitespace-nowrap tabular-nums sm:inline">
          Đoạn: <strong className="text-slate-800">{paragraphCount}</strong>
        </span>
        <span data-testid="status-paper-size" className="hidden shrink-0 whitespace-nowrap md:inline">
          Khổ giấy: <strong className="text-slate-800">A4 (210×297mm)</strong>
        </span>
      </div>

      <div className="flex min-w-0 shrink items-center justify-end gap-1.5 overflow-hidden sm:gap-3">
        <div className="flex min-w-0 shrink items-center gap-1.5 overflow-hidden">
          <span className="hidden shrink-0 sm:inline">Tiêu chuẩn:</span>
          {onProfileChange ? (
            <select
              value={activeProfile}
              onChange={(e) => onProfileChange(e.target.value)}
              aria-label="Tiêu chuẩn quy cách"
              className="h-6 w-[6rem] min-w-0 max-w-full truncate rounded border border-slate-200 bg-slate-50 px-1.5 text-xs font-semibold text-slate-800 cursor-pointer hover:border-primary-400 focus:outline-none focus:ring-1 focus:ring-primary-500 sm:w-auto sm:max-w-[12rem]"
            >
              <option value="NĐ 30/2020 TVCI">NĐ 30/2020 TVCI</option>
              <option value="Tập đoàn TKV">Tập đoàn TKV</option>
              <option value="Viện IEMM">Viện IEMM</option>
              <option value="Văn bản Đảng">Văn bản Đảng</option>
            </select>
          ) : (
            <strong className="min-w-0 truncate text-slate-800">{profileName}</strong>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenAudit}
          aria-label={scoreAccessibleName}
          className={cn(
            'flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
            (isHighEstimate || !hasValidHealthScore) && 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100',
            isAmber && 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100',
            isRose && 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
          )}
          title={auditTooltip}
        >
          {isHighEstimate && <CheckCircle2 className="w-3.5 h-3.5 text-slate-600" />}
          {!hasValidHealthScore && <CircleHelp className="w-3.5 h-3.5 text-slate-500" />}
          {isAmber && <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
          {isRose && <AlertCircle className="w-3.5 h-3.5 text-rose-600" />}
          {hasValidHealthScore && <span data-testid="status-score-label" className="shrink-0">Ước tính </span>}
          <span className="tabular-nums">{displayedScore}</span>
          {issueCount > 0 && (
            <span className="ml-0.5 text-[11px] opacity-80 font-semibold tabular-nums">({issueCount})</span>
          )}
        </button>
      </div>
    </footer>
  );
}
