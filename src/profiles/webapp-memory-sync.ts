import type { KnowledgeRecord } from "../knowledge/models";
import { listCustomKnowledgeRecords, saveCustomKnowledgeRecord } from "../knowledge/storage";
import { profileStorage, type UserDraftingProfile } from "./profile-storage";

export type SyncMemoryCategory = "documents" | "templates" | "knowledge" | "references";

export interface SyncResourceEntry {
  fileId: string;
  category: SyncMemoryCategory;
  title: string;
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
  tags?: string[];
  content?: unknown;
}

export interface SyncPersonalMemoryBackupV1 {
  format: "tvci-personal-memory-backup-v1";
  exportedAt: string;
  settings: {
    profile: {
      fullName: string;
      jobTitle: string;
      department: string;
      organization: "TVCI" | "IEMM" | "TKV" | "DANG" | "";
      defaultLocation: string;
      defaultSymbolPrefix: string;
      commonRecipients: string[];
    };
    writingStyle: {
      defaultTone: "formal" | "concise" | "persuasive" | "internal_memo" | "custom";
      customInstruction: string;
      presentationNotes: string;
    };
    preferences: {
      useProfileInAi: boolean;
      useKnowledgeInAi: boolean;
      defaultRuleProfile: string;
    };
    updatedAt: string;
  };
  resources: SyncResourceEntry[];
  dictionaryWords: string[];
}

function mapBackupOrganizationToAddin(org: string | undefined): UserDraftingProfile["organization"] {
  if (org === "IEMM" || org === "DANG") return org;
  return "TVCI";
}

function mapKnowledgeScope(tags: string[] | undefined): KnowledgeRecord["scope"] {
  const upper = (tags ?? []).map((t) => t.toUpperCase());
  if (upper.includes("IEMM")) return "IEMM";
  if (upper.includes("DANG")) return "DANG";
  if (upper.includes("TVCI")) return "TVCI";
  return "COMMON";
}

/** Parses and validates a Web App PersonalMemoryBackupV1 JSON payload. */
export function parsePersonalMemoryBackup(rawJson: string): SyncPersonalMemoryBackupV1 {
  const parsed = JSON.parse(rawJson) as Partial<SyncPersonalMemoryBackupV1>;
  if (!parsed || parsed.format !== "tvci-personal-memory-backup-v1" || !parsed.settings?.profile) {
    throw new Error("Tệp sao lưu không đúng định dạng tvci-personal-memory-backup-v1.");
  }
  return {
    format: "tvci-personal-memory-backup-v1",
    exportedAt: typeof parsed.exportedAt === "string" ? parsed.exportedAt : new Date().toISOString(),
    settings: parsed.settings,
    resources: Array.isArray(parsed.resources) ? parsed.resources : [],
    dictionaryWords: Array.isArray(parsed.dictionaryWords) ? parsed.dictionaryWords : [],
  };
}

/** Exports Word Add-in local drafting profile and custom knowledge into Web App backup JSON. */
export async function exportAddinMemoryAsBackupJson(): Promise<string> {
  const active = profileStorage.getActiveProfile();
  const knowledgeRecords = await listCustomKnowledgeRecords();
  const now = new Date().toISOString();

  const resources: SyncResourceEntry[] = knowledgeRecords.map((item) => ({
    fileId: item.id,
    category: "knowledge",
    title: item.title,
    createdAt: item.createdAt || now,
    updatedAt: item.updatedAt || now,
    schemaVersion: 1,
    tags: Array.from(new Set([...(item.tags || []), item.scope].filter(Boolean))),
    content: item.content,
  }));

  const backup: SyncPersonalMemoryBackupV1 = {
    format: "tvci-personal-memory-backup-v1",
    exportedAt: now,
    settings: {
      profile: {
        fullName: active?.fullName || "",
        jobTitle: active?.jobTitle || "",
        department: active?.department || "",
        organization: active?.organization || "TVCI",
        defaultLocation: active?.defaultLocation || "",
        defaultSymbolPrefix: active?.defaultSymbolPrefix || "",
        commonRecipients: Array.isArray(active?.commonRecipients) ? active.commonRecipients : [],
      },
      writingStyle: {
        defaultTone: "formal",
        customInstruction: "",
        presentationNotes: "",
      },
      preferences: {
        useProfileInAi: true,
        useKnowledgeInAi: true,
        defaultRuleProfile: "tvci-standard",
      },
      updatedAt: now,
    },
    resources,
    dictionaryWords: [],
  };

  return JSON.stringify(backup, null, 2);
}

/** Imports Web App PersonalMemoryBackupV1 JSON into Word Add-in local profile and knowledge stores. */
export async function importBackupJsonIntoAddin(
  rawJson: string
): Promise<{ importedProfiles: number; importedKnowledge: number }> {
  const backup = parsePersonalMemoryBackup(rawJson);
  const p = backup.settings.profile;
  let importedProfiles = 0;

  if (p.fullName || p.jobTitle || p.department || p.defaultLocation || p.commonRecipients?.length) {
    const existing = profileStorage.getActiveProfile();
    profileStorage.saveProfile({
      id: existing?.id || "webapp-synced-profile",
      fullName: p.fullName || existing?.fullName || "",
      jobTitle: p.jobTitle || existing?.jobTitle || "",
      organization: mapBackupOrganizationToAddin(p.organization),
      department: p.department || existing?.department || "",
      defaultLocation: p.defaultLocation || existing?.defaultLocation || "",
      commonSigners: existing?.commonSigners || [],
      commonRecipients: Array.isArray(p.commonRecipients) ? p.commonRecipients : [],
      defaultSymbolPrefix: p.defaultSymbolPrefix || existing?.defaultSymbolPrefix || "",
      isDefault: true,
    });
    importedProfiles = 1;
  }

  let importedKnowledge = 0;
  for (const entry of backup.resources) {
    if (entry.category !== "knowledge" && entry.category !== "references") continue;
    const contentText =
      typeof entry.content === "string" ? entry.content : JSON.stringify(entry.content ?? "", null, 2);
    if (!entry.title?.trim() || !contentText.trim()) continue;
    await saveCustomKnowledgeRecord({
      id: entry.fileId || `webapp-${Date.now()}-${importedKnowledge}`,
      title: entry.title.trim(),
      content: contentText,
      category: entry.category === "references" ? "experience" : "guideline",
      scope: mapKnowledgeScope(entry.tags),
      tags: Array.isArray(entry.tags) ? entry.tags : [],
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
    });
    importedKnowledge += 1;
  }

  return { importedProfiles, importedKnowledge };
}
