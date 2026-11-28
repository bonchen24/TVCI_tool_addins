import React from "react";

export type TaskpaneTabId = "templates" | "info" | "ai" | "check" | "settings";

export interface TaskpaneNavProps {
  activeTab: TaskpaneTabId;
  onSelectTab: (tab: TaskpaneTabId) => void;
  issueCount?: number;
}

const TABS: Array<{ id: TaskpaneTabId; label: string; shortLabel: string }> = [
  { id: "templates", label: "Biểu mẫu", shortLabel: "Mẫu" },
  { id: "info", label: "Thông tin văn bản", shortLabel: "Thông tin" },
  { id: "ai", label: "Trợ lý AI", shortLabel: "AI" },
  { id: "check", label: "Kiểm tra văn bản", shortLabel: "Kiểm tra" },
  { id: "settings", label: "Thiết lập", shortLabel: "Cài đặt" },
];

export function TaskpaneNav({
  activeTab,
  onSelectTab,
  issueCount = 0,
}: TaskpaneNavProps): React.ReactElement {
  return (
    <nav className="taskpaneNav" role="tablist" aria-label="Điều hướng chính Task Pane">
      {TABS.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={tab.label}
            title={tab.label}
            className={`taskpaneNavBtn${active ? " is-active" : ""}`}
            onClick={() => onSelectTab(tab.id)}
          >
            <span className="taskpaneNavLabel">{tab.shortLabel}</span>
            {tab.id === "check" && issueCount > 0 && (
              <span className="taskpaneNavBadge" aria-label={`${issueCount} vấn đề`}>
                {issueCount > 99 ? "99+" : issueCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
