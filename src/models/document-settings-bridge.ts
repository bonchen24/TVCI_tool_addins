/**
 * Document Settings Bridge
 * Synchronizes administrative metadata between DocumentSettingsModal, Dialog, and FormDraftingView.
 */

import {
  saveDefaultSettings,
  getDefaultSettings,
  type DocumentSettings,
} from "./document-settings";
import type { TemplateFormValues } from "../templates/form-schema";
import { cleanDocumentNumber } from "../templates/form-validation";

export const DOCUMENT_SETTINGS_UPDATED_EVENT = "tvci-document-settings-updated";

export interface DocumentSettingsEventTarget {
  addEventListener(type: string, listener: (event: Event) => void): void;
  removeEventListener(type: string, listener: (event: Event) => void): void;
  dispatchEvent(event: Event): boolean;
}

export function applyDocumentSettingsDefaultMessage(
  data: { type?: string; settings?: DocumentSettings },
  saveFn?: (settings: DocumentSettings) => void,
  target?: DocumentSettingsEventTarget | Window
): DocumentSettings | null {
  if (data?.type !== "save_settings_default" || !data.settings) return null;
  const settings = data.settings;
  if (saveFn) {
    saveFn(settings);
  } else {
    saveDefaultSettings(settings);
  }
  const eventTarget = target ?? (typeof window !== "undefined" ? window : null);
  if (eventTarget) {
    let customEvent: Event;
    if (typeof CustomEvent !== "undefined") {
      customEvent = new CustomEvent(DOCUMENT_SETTINGS_UPDATED_EVENT, { detail: settings });
    } else {
      customEvent = { type: DOCUMENT_SETTINGS_UPDATED_EVENT, detail: settings } as unknown as Event;
    }
    eventTarget.dispatchEvent(customEvent);
  }
  return settings;
}

export function subscribeToDocumentSettings(
  listener: (settings: DocumentSettings) => void,
  target?: DocumentSettingsEventTarget | Window
): () => void {
  const eventTarget = target ?? (typeof window !== "undefined" ? window : null);
  if (!eventTarget) return () => {};
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<DocumentSettings>).detail;
    if (detail) listener(detail);
  };
  eventTarget.addEventListener(DOCUMENT_SETTINGS_UPDATED_EVENT, handler);
  return () => {
    eventTarget.removeEventListener(DOCUMENT_SETTINGS_UPDATED_EVENT, handler);
  };
}

export function documentSettingsToFormValues(settings: DocumentSettings): TemplateFormValues {
  const result: TemplateFormValues = {};
  if (settings.agency?.parentAgency) result.CO_QUAN_CHU_QUAN = settings.agency.parentAgency;
  if (settings.agency?.issuingAgency) result.CO_QUAN_BAN_HANH = settings.agency.issuingAgency;
  if (settings.symbol?.location) result.DIA_DANH = settings.symbol.location;
  if (settings.symbol?.date) result.NGAY_BAN_HANH = settings.symbol.date;
  if (settings.symbol?.number || settings.symbol?.prefix) {
    const num = settings.symbol.number?.trim() || "";
    const prefix = settings.symbol.prefix?.trim() || "";
    if (num && prefix) {
      if (!/^\d+$/.test(num) && num.toUpperCase().includes(prefix.toUpperCase())) {
        result.SO_KY_HIEU = num;
      } else {
        result.SO_KY_HIEU = `${num}/${prefix}`;
      }
    } else if (num) {
      result.SO_KY_HIEU = num;
    } else if (prefix) {
      result.SO_KY_HIEU = prefix;
    }
  }
  if (settings.docTitle) result.TRICH_YEU = settings.docTitle;
  if (settings.signer?.title) result.CHUC_VU_NGUOI_KY = settings.signer.title;
  if (settings.signer?.fullName) result.NGUOI_KY = settings.signer.fullName;
  if (settings.recipients && settings.recipients.length > 0) {
    result.NOI_NHAN = settings.recipients.join("\n");
  }
  return result;
}

export function formValuesToDocumentSettings(
  values: TemplateFormValues,
  currentSettings?: DocumentSettings
): DocumentSettings {
  const base = currentSettings ?? getDefaultSettings();
  const updated: DocumentSettings = JSON.parse(JSON.stringify(base));

  if (values.CO_QUAN_CHU_QUAN !== undefined && values.CO_QUAN_CHU_QUAN !== null) {
    const val = String(values.CO_QUAN_CHU_QUAN).trim();
    if (val) updated.agency.parentAgency = val;
  }
  if (values.CO_QUAN_BAN_HANH !== undefined && values.CO_QUAN_BAN_HANH !== null) {
    const val = String(values.CO_QUAN_BAN_HANH).trim();
    if (val) updated.agency.issuingAgency = val;
  }
  if (values.DIA_DANH !== undefined && values.DIA_DANH !== null) {
    const val = String(values.DIA_DANH).trim();
    if (val) updated.symbol.location = val;
  }
  if (values.NGAY_BAN_HANH !== undefined && values.NGAY_BAN_HANH !== null) {
    const val = String(values.NGAY_BAN_HANH).trim();
    if (val) updated.symbol.date = val;
  }
  if (values.SO_KY_HIEU !== undefined && values.SO_KY_HIEU !== null) {
    const raw = cleanDocumentNumber(String(values.SO_KY_HIEU));
    if (raw) {
      const slash = raw.indexOf("/");
      if (slash >= 0) {
        updated.symbol.number = raw.slice(0, slash).trim();
        updated.symbol.prefix = raw.slice(slash + 1).trim();
      } else if (/^(\d+|[.\u2026]+)$/.test(raw)) {
        updated.symbol.number = raw;
      } else {
        updated.symbol.prefix = raw;
        updated.symbol.number = "";
      }
    }
  }
  if (values.TRICH_YEU !== undefined && values.TRICH_YEU !== null) {
    const val = String(values.TRICH_YEU).trim();
    if (val) updated.docTitle = val;
  }
  if (values.CHUC_VU_NGUOI_KY !== undefined && values.CHUC_VU_NGUOI_KY !== null) {
    const val = String(values.CHUC_VU_NGUOI_KY).trim();
    if (val) updated.signer.title = val;
  }
  const signerName = values.HO_TEN_NGUOI_KY ?? values.NGUOI_KY;
  if (signerName !== undefined && signerName !== null) {
    const val = String(signerName).trim();
    if (val) updated.signer.fullName = val;
  }
  if (values.NOI_NHAN !== undefined && values.NOI_NHAN !== null) {
    const raw = values.NOI_NHAN;
    if (Array.isArray(raw)) {
      const filtered = raw.map((r) => r.trim()).filter(Boolean);
      if (filtered.length > 0) updated.recipients = filtered;
    } else if (typeof raw === "string") {
      const filtered = raw.split(/\r?\n/).map((r) => r.trim()).filter(Boolean);
      if (filtered.length > 0) updated.recipients = filtered;
    }
  }

  return updated;
}
