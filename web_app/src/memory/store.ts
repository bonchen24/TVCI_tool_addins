import { randomUUID } from 'node:crypto';
import type { DatabaseLike } from '@/db/schema';
import { getDatabase } from '@/db/client';
import { addUserWord, listUserWords } from '@/spellcheck/dictionary-storage';
import { searchVietnamese } from '@/utils/vietnamese-search';
import {
  deleteAllPostgresUserData,
  deletePostgresResource,
  exportAllPostgresResources,
  getPostgresMemorySettings,
  isPostgresConfigured,
  listPostgresResources,
  readPostgresResource,
  renamePostgresResource,
  savePostgresMemorySettings,
  savePostgresResource,
  updatePostgresResource,
} from '@/storage/postgres';
import {
  createDefaultUserMemorySettings,
  type MemoryCategory,
  type PersonalMemoryBackupV1,
  type ResourceEntry,
  type ResourceInput,
  type UserMemorySettings,
} from './types';

function normalizeTitle(title: string): string {
  const cleaned = title.trim().slice(0, 120);
  if (!cleaned) throw new Error('Tiêu đề không được để trống.');
  return cleaned;
}

function normalizeTags(tags?: string[]): string[] {
  if (!Array.isArray(tags)) return [];
  return [...new Set(tags.map((t) => String(t).trim().slice(0, 48)).filter(Boolean))].slice(0, 20);
}

function parseJsonSafe<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function rowToMetadata(row: Record<string, unknown>): ResourceEntry {
  return {
    fileId: String(row.id),
    category: row.category as MemoryCategory,
    title: String(row.title),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    schemaVersion: Number(row.schema_version) || 1,
    tags: typeof row.tags === 'string' ? parseJsonSafe<string[]>(row.tags, []) : [],
    ...(typeof row.doc_type === 'string' && row.doc_type ? { docType: row.doc_type } : {}),
    ...(typeof row.source_format === 'string' && row.source_format
      ? { sourceFormat: row.source_format as ResourceEntry['sourceFormat'] }
      : {}),
  };
}

export function normalizeSettingsPayload(
  input: Partial<UserMemorySettings> | undefined,
  base = createDefaultUserMemorySettings()
): UserMemorySettings {
  const profileIn = input?.profile || ({} as Partial<UserMemorySettings['profile']>);
  const styleIn = input?.writingStyle || ({} as Partial<UserMemorySettings['writingStyle']>);
  const prefsIn = input?.preferences || ({} as Partial<UserMemorySettings['preferences']>);

  const org = profileIn.organization;
  const validOrg = org === 'TVCI' || org === 'IEMM' || org === 'TKV' || org === 'DANG' ? org : '';

  const tone = styleIn.defaultTone;
  const validTone =
    tone === 'formal' || tone === 'concise' || tone === 'persuasive' || tone === 'internal_memo' || tone === 'custom'
      ? tone
      : base.writingStyle.defaultTone;

  return {
    profile: {
      fullName: String(profileIn.fullName ?? base.profile.fullName).slice(0, 120),
      jobTitle: String(profileIn.jobTitle ?? base.profile.jobTitle).slice(0, 120),
      department: String(profileIn.department ?? base.profile.department).slice(0, 120),
      organization: org !== undefined ? validOrg : base.profile.organization,
      defaultLocation: String(profileIn.defaultLocation ?? base.profile.defaultLocation).slice(0, 80),
      defaultSymbolPrefix: String(profileIn.defaultSymbolPrefix ?? base.profile.defaultSymbolPrefix).slice(0, 60),
      commonRecipients: Array.isArray(profileIn.commonRecipients)
        ? profileIn.commonRecipients.map((r) => String(r).trim().slice(0, 140)).filter(Boolean).slice(0, 20)
        : base.profile.commonRecipients,
    },
    writingStyle: {
      defaultTone: validTone,
      customInstruction: String(styleIn.customInstruction ?? base.writingStyle.customInstruction).slice(0, 800),
      presentationNotes: String(styleIn.presentationNotes ?? base.writingStyle.presentationNotes).slice(0, 500),
    },
    preferences: {
      useProfileInAi: typeof prefsIn.useProfileInAi === 'boolean' ? prefsIn.useProfileInAi : base.preferences.useProfileInAi,
      useKnowledgeInAi: typeof prefsIn.useKnowledgeInAi === 'boolean' ? prefsIn.useKnowledgeInAi : base.preferences.useKnowledgeInAi,
      defaultRuleProfile: String(prefsIn.defaultRuleProfile ?? base.preferences.defaultRuleProfile).slice(0, 80),
    },
    updatedAt: new Date().toISOString(),
  };
}

export async function listMemoryResources(
  userId: string,
  category: MemoryCategory,
  search = '',
  db: DatabaseLike = getDatabase()
): Promise<ResourceEntry[]> {
  if (isPostgresConfigured()) {
    return listPostgresResources(userId, category, search);
  }
  const rows = db
    .prepare(
      `SELECT id, category, title, tags, doc_type, source_format, schema_version, created_at, updated_at
       FROM user_resources
       WHERE user_id = ? AND category = ?
       ORDER BY updated_at DESC`
    )
    .all(userId, category) as Array<Record<string, unknown>>;

  const entries = rows.map(rowToMetadata);
  const q = search.trim();
  if (!q) return entries;
  return entries.filter(
    (entry) =>
      searchVietnamese(q, entry.title) ||
      (entry.tags ?? []).some((tag) => searchVietnamese(q, tag))
  );
}

export async function saveMemoryResource(
  userId: string,
  category: MemoryCategory,
  input: ResourceInput,
  db: DatabaseLike = getDatabase()
): Promise<ResourceEntry> {
  if (isPostgresConfigured()) {
    return savePostgresResource(userId, category, input);
  }
  const id = randomUUID();
  const title = normalizeTitle(input.title);
  const tags = normalizeTags(input.tags);
  const now = new Date().toISOString();
  const serializedContent = JSON.stringify(input.content);

  db.prepare(
    `INSERT INTO user_resources (id, user_id, category, title, content, tags, doc_type, source_format, schema_version, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
  ).run(
    id,
    userId,
    category,
    title,
    serializedContent,
    JSON.stringify(tags),
    input.docType || null,
    input.sourceFormat || null,
    now,
    now
  );

  return {
    fileId: id,
    category,
    title,
    createdAt: now,
    updatedAt: now,
    schemaVersion: 1,
    tags,
    ...(input.docType ? { docType: input.docType } : {}),
    ...(input.sourceFormat ? { sourceFormat: input.sourceFormat } : {}),
  };
}

export async function readMemoryResource(
  userId: string,
  category: MemoryCategory,
  fileId: string,
  db: DatabaseLike = getDatabase()
): Promise<ResourceEntry> {
  if (isPostgresConfigured()) {
    return readPostgresResource(userId, category, fileId);
  }
  const row = db
    .prepare(
      `SELECT id, category, title, content, tags, doc_type, source_format, schema_version, created_at, updated_at
       FROM user_resources
       WHERE user_id = ? AND category = ? AND id = ?`
    )
    .get(userId, category, fileId) as Record<string, unknown> | undefined;
  if (!row) throw new Error('Resource not found.');
  return {
    ...rowToMetadata(row),
    content: parseJsonSafe(String(row.content), row.content),
  };
}

export async function updateMemoryResource(
  userId: string,
  category: MemoryCategory,
  fileId: string,
  input: ResourceInput,
  db: DatabaseLike = getDatabase()
): Promise<ResourceEntry> {
  if (isPostgresConfigured()) {
    return updatePostgresResource(userId, category, fileId, input);
  }
  const title = normalizeTitle(input.title);
  const tags = normalizeTags(input.tags);
  const now = new Date().toISOString();
  const serializedContent = JSON.stringify(input.content);

  const result = db
    .prepare(
      `UPDATE user_resources
       SET title = ?, content = ?, tags = ?, updated_at = ?
       WHERE user_id = ? AND category = ? AND id = ?`
    )
    .run(title, serializedContent, JSON.stringify(tags), now, userId, category, fileId) as { changes?: number };

  if (!result.changes) throw new Error('Resource not found.');
  const updated = await readMemoryResource(userId, category, fileId, db);
  return {
    fileId: updated.fileId,
    category: updated.category,
    title: updated.title,
    createdAt: updated.createdAt,
    updatedAt: updated.updatedAt,
    schemaVersion: updated.schemaVersion,
    tags: updated.tags,
  };
}

export async function renameMemoryResource(
  userId: string,
  category: MemoryCategory,
  fileId: string,
  titleInput: string,
  db: DatabaseLike = getDatabase()
): Promise<void> {
  if (isPostgresConfigured()) {
    return renamePostgresResource(userId, category, fileId, titleInput);
  }
  const title = normalizeTitle(titleInput);
  const now = new Date().toISOString();
  const result = db
    .prepare(`UPDATE user_resources SET title = ?, updated_at = ? WHERE user_id = ? AND category = ? AND id = ?`)
    .run(title, now, userId, category, fileId) as { changes?: number };
  if (!result.changes) throw new Error('Resource not found.');
}

export async function deleteMemoryResource(
  userId: string,
  category: MemoryCategory,
  fileId: string,
  db: DatabaseLike = getDatabase()
): Promise<void> {
  if (isPostgresConfigured()) {
    return deletePostgresResource(userId, category, fileId);
  }
  const result = db
    .prepare(`DELETE FROM user_resources WHERE user_id = ? AND category = ? AND id = ?`)
    .run(userId, category, fileId) as { changes?: number };
  if (!result.changes) throw new Error('Resource not found.');
}

export async function getMemorySettings(
  userId: string,
  db: DatabaseLike = getDatabase()
): Promise<UserMemorySettings> {
  if (isPostgresConfigured()) {
    return getPostgresMemorySettings(userId);
  }
  const defaults = createDefaultUserMemorySettings();
  const row = db
    .prepare(`SELECT profile_json, writing_style_json, preferences_json, updated_at FROM user_memory_settings WHERE user_id = ?`)
    .get(userId) as { profile_json: string; writing_style_json: string; preferences_json: string; updated_at: string } | undefined;
  if (!row) return defaults;
  return normalizeSettingsPayload(
    {
      profile: parseJsonSafe(row.profile_json, defaults.profile),
      writingStyle: parseJsonSafe(row.writing_style_json, defaults.writingStyle),
      preferences: parseJsonSafe(row.preferences_json, defaults.preferences),
    },
    defaults
  );
}

export async function saveMemorySettings(
  userId: string,
  input: Partial<UserMemorySettings>,
  db: DatabaseLike = getDatabase()
): Promise<UserMemorySettings> {
  const current = await getMemorySettings(userId, db);
  const next = normalizeSettingsPayload(input, current);
  if (isPostgresConfigured()) {
    return savePostgresMemorySettings(userId, next);
  }
  db.prepare(
    `INSERT INTO user_memory_settings (user_id, profile_json, writing_style_json, preferences_json, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       profile_json = excluded.profile_json,
       writing_style_json = excluded.writing_style_json,
       preferences_json = excluded.preferences_json,
       updated_at = excluded.updated_at`
  ).run(
    userId,
    JSON.stringify(next.profile),
    JSON.stringify(next.writingStyle),
    JSON.stringify(next.preferences),
    next.updatedAt
  );
  return next;
}

export async function exportMemoryBackup(
  userId: string,
  db: DatabaseLike = getDatabase()
): Promise<PersonalMemoryBackupV1> {
  const settings = await getMemorySettings(userId, db);
  let resources: ResourceEntry[];
  if (isPostgresConfigured()) {
    resources = await exportAllPostgresResources(userId);
  } else {
    const rows = db
      .prepare(
        `SELECT id, category, title, content, tags, doc_type, source_format, schema_version, created_at, updated_at
         FROM user_resources WHERE user_id = ? ORDER BY updated_at DESC`
      )
      .all(userId) as Array<Record<string, unknown>>;
    resources = rows.map((row) => ({
      ...rowToMetadata(row),
      content: parseJsonSafe(String(row.content), row.content),
    }));
  }
  const dictionaryWords = listUserWords(userId, db);
  return {
    format: 'tvci-personal-memory-backup-v1',
    exportedAt: new Date().toISOString(),
    settings,
    resources,
    dictionaryWords,
  };
}

export async function importMemoryBackup(
  userId: string,
  backup: unknown,
  db: DatabaseLike = getDatabase()
): Promise<{ importedResources: number; importedWords: number }> {
  if (!backup || typeof backup !== 'object' || (backup as Partial<PersonalMemoryBackupV1>).format !== 'tvci-personal-memory-backup-v1') {
    throw new Error('Tệp sao lưu không đúng định dạng TVCI Backup v1.');
  }
  const payload = backup as Partial<PersonalMemoryBackupV1>;
  if (payload.settings) {
    await saveMemorySettings(userId, payload.settings, db);
  }

  let importedResources = 0;
  const items = Array.isArray(payload.resources) ? payload.resources.slice(0, 200) : [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const cat = item.category;
    if (cat !== 'documents' && cat !== 'templates' && cat !== 'knowledge' && cat !== 'references') continue;
    if (typeof item.title !== 'string' || !item.title.trim() || item.content === undefined) continue;
    await saveMemoryResource(
      userId,
      cat,
      {
        title: item.title,
        content: item.content,
        tags: item.tags,
        docType: item.docType,
        sourceFormat: item.sourceFormat,
      },
      db
    );
    importedResources += 1;
  }

  let importedWords = 0;
  const words = Array.isArray(payload.dictionaryWords) ? payload.dictionaryWords.slice(0, 500) : [];
  for (const word of words) {
    if (typeof word !== 'string') continue;
    try {
      addUserWord(userId, word, db);
      importedWords += 1;
    } catch {
      // Ignore duplicate or invalid words cleanly during backup restore.
    }
  }

  return { importedResources, importedWords };
}

export async function wipeAllMemoryData(
  userId: string,
  db: DatabaseLike = getDatabase()
): Promise<void> {
  if (isPostgresConfigured()) {
    await deleteAllPostgresUserData(userId);
  }
  db.prepare(`DELETE FROM user_resources WHERE user_id = ?`).run(userId);
  db.prepare(`DELETE FROM user_memory_settings WHERE user_id = ?`).run(userId);
  db.prepare(`DELETE FROM spellcheck_user_dictionary WHERE user_id = ?`).run(userId);
}
