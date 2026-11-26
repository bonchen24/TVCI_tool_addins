export type MemoryCategory = 'documents' | 'templates' | 'knowledge' | 'references';

export interface ResourceEntry {
  fileId: string;
  category: MemoryCategory;
  title: string;
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
  tags?: string[];
  docType?: string;
  sourceFormat?: 'editor' | 'docx' | 'pdf' | 'text' | 'json';
  content?: unknown;
}

export interface ResourceInput {
  title: string;
  content: unknown;
  tags?: string[];
  docType?: string;
  sourceFormat?: 'editor' | 'docx' | 'pdf' | 'text' | 'json';
}

export interface UserProfileMemory {
  fullName: string;
  jobTitle: string;
  department: string;
  organization: 'TVCI' | 'IEMM' | 'TKV' | 'DANG' | '';
  defaultLocation: string;
  defaultSymbolPrefix: string;
  commonRecipients: string[];
}

export type WritingToneOption = 'formal' | 'concise' | 'persuasive' | 'internal_memo' | 'custom';

export interface UserWritingStyleMemory {
  defaultTone: WritingToneOption;
  customInstruction: string;
  presentationNotes: string;
}

export interface UserMemoryPreferences {
  useProfileInAi: boolean;
  useKnowledgeInAi: boolean;
  defaultRuleProfile: string;
}

export interface UserMemorySettings {
  profile: UserProfileMemory;
  writingStyle: UserWritingStyleMemory;
  preferences: UserMemoryPreferences;
  updatedAt: string;
}

export interface PersonalMemoryBackupV1 {
  format: 'tvci-personal-memory-backup-v1';
  exportedAt: string;
  settings: UserMemorySettings;
  resources: ResourceEntry[];
  dictionaryWords: string[];
}

export function createDefaultUserMemorySettings(now = new Date()): UserMemorySettings {
  return {
    profile: {
      fullName: '',
      jobTitle: '',
      department: '',
      organization: '',
      defaultLocation: '',
      defaultSymbolPrefix: '',
      commonRecipients: [],
    },
    writingStyle: {
      defaultTone: 'formal',
      customInstruction: '',
      presentationNotes: '',
    },
    preferences: {
      useProfileInAi: true,
      useKnowledgeInAi: true,
      defaultRuleProfile: 'NĐ 30/2020 TVCI',
    },
    updatedAt: now.toISOString(),
  };
}
