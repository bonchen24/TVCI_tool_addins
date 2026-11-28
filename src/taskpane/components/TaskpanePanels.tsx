import React, { useMemo, useRef, useState } from "react";
import {
  isOfficialTemplateVerified,
  isTemplateSelectable,
  searchTemplates,
  type TemplateRecord,
} from "../../templates/library";
import type { AiProviderName } from "../../ai/direct-client";
import type { DocumentSettings } from "../../models/document-settings";
import { ACTIVE_RULE_PROFILES, type RuleProfileId } from "../../rules/profiles";
import {
  exportAddinMemoryAsBackupJson,
  importBackupJsonIntoAddin,
} from "../../profiles/webapp-memory-sync";

export interface TemplatesPanelProps {
  templates: TemplateRecord[];
  activeTemplateId?: string;
  busy: boolean;
  onCreateFromTemplate: (template: TemplateRecord) => void;
  onOpenFormForTemplate: (template: TemplateRecord) => void;
  onGoToConvert: () => void;
}

function formatOrganizationLabel(org: string): string {
  return org === "DANG" ? "Đảng" : org;
}

export function TemplatesPanel({
  templates,
  activeTemplateId,
  busy,
  onCreateFromTemplate,
  onOpenFormForTemplate,
  onGoToConvert,
}: TemplatesPanelProps): React.ReactElement {
  const [keyword, setKeyword] = useState("");
  const [orgFilter, setOrgFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const selectable = useMemo(() => templates.filter(isTemplateSelectable), [templates]);
  const orgs = useMemo(
    () => Array.from(new Set(selectable.map((t) => t.organization).filter(Boolean))).sort(),
    [selectable],
  );
  const docTypes = useMemo(
    () => Array.from(new Set(selectable.map((t) => t.documentType).filter(Boolean))).sort(),
    [selectable],
  );

  const filtered = useMemo(() => {
    const byKeyword = keyword.trim() ? searchTemplates(selectable, { query: keyword }) : selectable;
    return byKeyword.filter((t) => {
      if (orgFilter !== "all" && t.organization !== orgFilter) return false;
      if (typeFilter !== "all" && t.documentType !== typeFilter) return false;
      return true;
    });
  }, [selectable, keyword, orgFilter, typeFilter]);

  const hasActiveFilter = Boolean(keyword.trim() || orgFilter !== "all" || typeFilter !== "all");

  return (
    <section className="taskpanePanel" aria-label="Danh mục biểu mẫu">
      <div className="tpSectionHeader">
        <div>
          <h2 className="tpTitle">Kho biểu mẫu</h2>
          <p className="tpSubtitle">Tìm kiếm không dấu, tạo văn bản hoặc điền thông tin.</p>
        </div>
        <button type="button" className="tpBtn tpBtnSecondary" onClick={onGoToConvert} disabled={busy}>
          Chuyển đổi
        </button>
      </div>

      <div className="tpFilterStack">
        <input
          type="search"
          className="tpInput"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Tìm biểu mẫu (vd: cong van, to trinh...)"
          aria-label="Tìm kiếm biểu mẫu"
        />
        <div className="tpFilterRow">
          <select
            className="tpSelect"
            value={orgFilter}
            onChange={(e) => setOrgFilter(e.target.value)}
            aria-label="Lọc theo đơn vị"
          >
            <option value="all">Tất cả đơn vị</option>
            {orgs.map((org) => (
              <option key={org} value={org}>{formatOrganizationLabel(org)}</option>
            ))}
          </select>
          <select
            className="tpSelect"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Lọc theo loại văn bản"
          >
            <option value="all">Tất cả loại</option>
            {docTypes.map((dt) => (
              <option key={dt} value={dt}>{dt}</option>
            ))}
          </select>
        </div>
        <div className="tpFilterSummary">
          <span>{filtered.length}/{selectable.length} biểu mẫu</span>
          {hasActiveFilter && (
            <button
              type="button"
              className="tpLinkBtn"
              onClick={() => {
                setKeyword("");
                setOrgFilter("all");
                setTypeFilter("all");
              }}
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      </div>

      <div className="tpList">
        {filtered.length === 0 ? (
          <div className="tpEmpty">Không tìm thấy biểu mẫu phù hợp.</div>
        ) : (
          filtered.map((tpl) => {
            const verified = isOfficialTemplateVerified(tpl);
            const active = tpl.id === activeTemplateId;
            return (
              <div key={tpl.id} className={`tpCard${active ? " is-selected" : ""}`}>
                <div className="tpCardHead">
                  <span className="tpCardTitle">{tpl.name}</span>
                  <span className={`tpTag ${verified ? "tpTagVerified" : "tpTagUser"}`}>
                    {verified ? "Chuẩn" : "Cá nhân"}
                  </span>
                </div>
                <div className="tpCardMeta">
                  {formatOrganizationLabel(tpl.organization)} · {tpl.documentType}
                  {tpl.symbolHint ? ` · ${tpl.symbolHint}` : ""}
                </div>
                <div className="tpCardActions">
                  <button
                    type="button"
                    className="tpBtn tpBtnPrimary"
                    onClick={() => onCreateFromTemplate(tpl)}
                    disabled={busy}
                  >
                    Tạo văn bản theo mẫu
                  </button>
                  <button
                    type="button"
                    className="tpBtn tpBtnSecondary"
                    onClick={() => onOpenFormForTemplate(tpl)}
                    disabled={busy}
                  >
                    Nhập thông tin
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

export interface SettingsPanelProps {
  ruleProfileId: RuleProfileId;
  onRuleProfileChange: (id: RuleProfileId) => void;
  documentSettings: DocumentSettings;
  aiProvider: AiProviderName;
  aiModel: string;
  aiApiKey: string;
  onOpenAiSettings: () => void;
  onOpenDocSettings: () => void;
  onOpenWebApp: (url: string) => void;
  onExportDocx: () => void;
  onNotify?: (message: string) => void;
  busy: boolean;
}

const WEBAPP_URL_KEY = "tvci_webapp_url";

export function SettingsPanel({
  ruleProfileId,
  onRuleProfileChange,
  documentSettings,
  aiProvider,
  aiModel,
  aiApiKey,
  onOpenAiSettings,
  onOpenDocSettings,
  onOpenWebApp,
  onExportDocx,
  onNotify,
  busy,
}: SettingsPanelProps): React.ReactElement {
  const [webAppUrl, setWebAppUrl] = useState(() => {
    try {
      return localStorage.getItem(WEBAPP_URL_KEY) || "http://localhost:1350";
    } catch {
      return "http://localhost:1350";
    }
  });
  const [memoryStatus, setMemoryStatus] = useState<string>("");
  const backupFileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveUrl = (next: string) => {
    setWebAppUrl(next);
    try {
      localStorage.setItem(WEBAPP_URL_KEY, next.trim());
    } catch {}
  };

  const handleExportMemoryJson = async () => {
    try {
      const json = await exportAddinMemoryAsBackupJson();
      const blob = new Blob([json], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `tvci-personal-memory-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      const msg = "Đã xuất tệp sao lưu hồ sơ & tri thức (.json).";
      setMemoryStatus(msg);
      onNotify?.(msg);
    } catch {
      setMemoryStatus("Không thể xuất tệp sao lưu cục bộ.");
    }
  };

  const handleImportMemoryJson = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const res = await importBackupJsonIntoAddin(raw);
      const msg = `Đã đồng bộ ${res.importedProfiles} hồ sơ và ${res.importedKnowledge} mục tri thức.`;
      setMemoryStatus(msg);
      onNotify?.(msg);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Tệp sao lưu JSON không hợp lệ.";
      setMemoryStatus(msg);
      onNotify?.(msg);
    } finally {
      event.target.value = "";
    }
  };

  return (
    <section className="taskpanePanel" aria-label="Thiết lập Add-in">
      <div className="tpSectionHeader">
        <div>
          <h2 className="tpTitle">Thiết lập</h2>
          <p className="tpSubtitle">Dùng độc lập trên máy cá nhân, không cần đăng nhập.</p>
        </div>
      </div>

      <div className="tpCard">
        <div className="tpCardHead">
          <span className="tpCardTitle">Quy chuẩn thể thức</span>
        </div>
        <label className="tpLabel" htmlFor="tp-rule-profile">Bộ quy tắc áp dụng</label>
        <select
          id="tp-rule-profile"
          className="tpSelect"
          value={ruleProfileId}
          onChange={(e) => onRuleProfileChange(e.target.value as RuleProfileId)}
        >
          {ACTIVE_RULE_PROFILES.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <div className="tpCardMeta" style={{ marginTop: 6 }}>
          Đơn vị hiện tại: {documentSettings.agency.issuingAgency || "Chưa cấu hình"}
        </div>
        <div className="tpCardActions">
          <button type="button" className="tpBtn tpBtnSecondary" onClick={onOpenDocSettings} disabled={busy}>
            Cấu hình cơ quan &amp; người ký
          </button>
        </div>
      </div>

      <div className="tpCard">
        <div className="tpCardHead">
          <span className="tpCardTitle">Trí tuệ nhân tạo (Cá nhân)</span>
          <span className={`tpTag ${aiApiKey ? "tpTagVerified" : "tpTagWarn"}`}>
            {aiApiKey ? "Đã cấu hình" : "Chưa có key"}
          </span>
        </div>
        <div className="tpCardMeta">
          Provider: {aiProvider.toUpperCase()} · Model: {aiModel}
        </div>
        <div className="tpCardActions">
          <button type="button" className="tpBtn tpBtnPrimary" onClick={onOpenAiSettings} disabled={busy}>
            Cấu hình AI &amp; API Key
          </button>
        </div>
      </div>

      <div className="tpCard">
        <div className="tpCardHead">
          <span className="tpCardTitle">Kết nối Web App &amp; Lưu trữ</span>
        </div>
        <label className="tpLabel" htmlFor="tp-webapp-url">Địa chỉ Web App</label>
        <input
          id="tp-webapp-url"
          type="url"
          className="tpInput"
          value={webAppUrl}
          onChange={(e) => handleSaveUrl(e.target.value)}
          placeholder="http://localhost:1350"
        />
        <div className="tpCardActions">
          <button type="button" className="tpBtn tpBtnPrimary" onClick={() => onOpenWebApp(webAppUrl)}>
            Mở Web App
          </button>
          <button type="button" className="tpBtn tpBtnSecondary" onClick={onExportDocx} disabled={busy}>
            Tải file DOCX
          </button>
        </div>
        <input
          ref={backupFileInputRef}
          type="file"
          accept=".json,application/json"
          style={{ display: "none" }}
          onChange={(e) => void handleImportMemoryJson(e)}
        />
        <div className="tpCardActions" style={{ marginTop: 8 }}>
          <button
            type="button"
            className="tpBtn tpBtnSecondary"
            onClick={() => void handleExportMemoryJson()}
            disabled={busy}
          >
            Xuất sao lưu JSON
          </button>
          <button
            type="button"
            className="tpBtn tpBtnSecondary"
            onClick={() => backupFileInputRef.current?.click()}
            disabled={busy}
          >
            Nhập sao lưu JSON
          </button>
        </div>
        {memoryStatus && (
          <div className="tpCardMeta" style={{ marginTop: 6 }} role="status">
            {memoryStatus}
          </div>
        )}
      </div>
    </section>
  );
}
