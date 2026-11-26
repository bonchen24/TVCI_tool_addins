import {
  exportAddinMemoryAsBackupJson,
  importBackupJsonIntoAddin,
  parsePersonalMemoryBackup,
} from "../../src/profiles/webapp-memory-sync";
import { profileStorage } from "../../src/profiles/profile-storage";
import {
  listCustomKnowledgeRecords,
  saveCustomKnowledgeRecord,
} from "../../src/knowledge/storage";

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => {
        store.clear();
      },
    },
  });
}

describe("Word Add-in Web App personal memory backup & sync", () => {
  beforeEach(() => {
    installMemoryLocalStorage();
  });

  test("rejects invalid JSON backup formats cleanly", () => {
    expect(() => parsePersonalMemoryBackup("{}")).toThrow(/tvci-personal-memory-backup-v1/);
    expect(() => parsePersonalMemoryBackup("not-json")).toThrow();
  });

  test("exports local Word Add-in profile and knowledge into tvci-personal-memory-backup-v1 JSON", async () => {
    profileStorage.saveProfile({
      id: "prof-1",
      fullName: "Nguyễn Văn An",
      jobTitle: "Trưởng phòng Pháp chế",
      organization: "TVCI",
      department: "Ban Pháp chế",
      defaultLocation: "Hà Nội",
      commonSigners: [{ title: "Tổng Giám đốc", name: "Trần Minh" }],
      commonRecipients: ["Ban Giám đốc", "Lưu: VT"],
      defaultSymbolPrefix: "BC",
      isDefault: true,
    });
    await saveCustomKnowledgeRecord({
      id: "k-local-1",
      title: "Chuẩn mở đầu công văn",
      content: "Kính gửi các đơn vị trực thuộc theo phân cấp TVCI.",
      category: "phrase",
      scope: "TVCI",
      tags: ["cong-van"],
    });

    const raw = await exportAddinMemoryAsBackupJson();
    const parsed = parsePersonalMemoryBackup(raw);

    expect(parsed.format).toBe("tvci-personal-memory-backup-v1");
    expect(parsed.settings.profile.fullName).toBe("Nguyễn Văn An");
    expect(parsed.settings.profile.organization).toBe("TVCI");
    expect(
      parsed.resources.some((r) => r.category === "knowledge" && r.title === "Chuẩn mở đầu công văn")
    ).toBe(true);
  });

  test("imports PersonalMemoryBackupV1 JSON into Word Add-in profiles and local knowledge without Google Drive", async () => {
    const incomingBackup = JSON.stringify({
      format: "tvci-personal-memory-backup-v1",
      exportedAt: "2026-11-27T00:00:00.000Z",
      settings: {
        profile: {
          fullName: "Lê Thu Hà",
          jobTitle: "Chuyên viên Tổng hợp",
          department: "Văn phòng",
          organization: "IEMM",
          defaultLocation: "Quảng Ninh",
          defaultSymbolPrefix: "IEMM",
          commonRecipients: ["Ban Tổng Giám đốc"],
        },
        writingStyle: {
          defaultTone: "formal",
          customInstruction: "Câu ngắn gọn, đúng thể thức Nghị định 30.",
          presentationNotes: "",
        },
        preferences: {
          useProfileInAi: true,
          useKnowledgeInAi: true,
          defaultRuleProfile: "tvci-standard",
        },
        updatedAt: "2026-11-27T00:00:00.000Z",
      },
      resources: [
        {
          fileId: "k-web-1",
          category: "knowledge",
          title: "Quy định trích yếu IEMM",
          createdAt: "2026-11-27T00:00:00.000Z",
          updatedAt: "2026-11-27T00:00:00.000Z",
          schemaVersion: 1,
          tags: ["iemm", "trich-yeu"],
          content: "Trích yếu cần nêu rõ đối tượng và phạm vi áp dụng.",
        },
      ],
      dictionaryWords: ["TVCI", "IEMM"],
    });

    const result = await importBackupJsonIntoAddin(incomingBackup);
    expect(result.importedProfiles).toBe(1);
    expect(result.importedKnowledge).toBe(1);

    const active = profileStorage.getActiveProfile();
    expect(active?.fullName).toBe("Lê Thu Hà");
    expect(active?.organization).toBe("IEMM");
    expect(active?.commonRecipients).toContain("Ban Tổng Giám đốc");

    const records = await listCustomKnowledgeRecords();
    expect(records.some((r) => r.title === "Quy định trích yếu IEMM")).toBe(true);
  });
});
