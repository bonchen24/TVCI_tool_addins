import pg from 'pg';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import type { MemoryCategory, ResourceEntry, ResourceInput, UserMemorySettings } from '@/memory/types';
import { createDefaultUserMemorySettings } from '@/memory/types';
import { searchVietnamese } from '@/utils/vietnamese-search';

const { Pool } = pg;

let poolInstance: pg.Pool | null = null;
let schemaInitialized = false;

export function getPostgresPool(): pg.Pool {
  if (!poolInstance) {
    const isDocker = fs.existsSync('/.dockerenv');
    const defaultHost = isDocker ? 'supabase-db' : '127.0.0.1';
    const defaultPort = isDocker ? 5432 : 15432;

    const host = process.env.POSTGRES_HOST || defaultHost;
    const port = Number(process.env.POSTGRES_PORT || defaultPort);
    const user = process.env.POSTGRES_USER || 'postgres';
    const password = process.env.POSTGRES_PASSWORD || 'your-super-secret-and-long-postgres-password';
    const database = process.env.POSTGRES_DB || 'tvci_docmaster';

    poolInstance = new Pool(
      process.env.DATABASE_URL
        ? { connectionString: process.env.DATABASE_URL, max: 10 }
        : { host, port, user, password, database, max: 10, connectionTimeoutMillis: 5000 }
    );

    poolInstance.on('error', (err) => {
      console.warn('PostgreSQL idle client notice:', err?.message || err);
    });
  }
  return poolInstance;
}

export function isPostgresConfigured(): boolean {
  if (process.env.STORAGE_PROVIDER === 'sqlite') return false;
  if (process.env.STORAGE_PROVIDER === 'postgres') return true;
  return Boolean(
    process.env.POSTGRES_HOST ||
    process.env.DATABASE_URL ||
    fs.existsSync('/.dockerenv')
  );
}

export async function ensurePostgresMemorySchema(): Promise<void> {
  if (schemaInitialized) return;
  const pool = getPostgresPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_resources (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      content JSONB NOT NULL,
      tags JSONB NOT NULL DEFAULT '[]'::jsonb,
      schema_version INTEGER NOT NULL DEFAULT 1,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_user_resources_user_cat ON user_resources(user_id, category, updated_at DESC);

    CREATE TABLE IF NOT EXISTS user_memory_settings (
      user_id TEXT PRIMARY KEY,
      profile_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      writing_style_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      preferences_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  schemaInitialized = true;
}

export type PostgresResourceInput = ResourceInput;

export async function listPostgresResources(userId: string, category: MemoryCategory, search = ''): Promise<ResourceEntry[]> {
  await ensurePostgresMemorySchema();
  const pool = getPostgresPool();
  const query = `SELECT id, category, title, tags, schema_version, created_at, updated_at
     FROM user_resources
     WHERE user_id = $1 AND category = $2
     ORDER BY updated_at DESC`;
  const result = await pool.query(query, [userId, category]);
  const entries = result.rows.map((row) => ({
    fileId: row.id,
    category: row.category as MemoryCategory,
    title: row.title,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    schemaVersion: Number(row.schema_version) || 1,
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : ([] as string[]),
  }));
  const trimmed = search.trim();
  if (!trimmed) return entries;
  return entries.filter((entry) =>
    searchVietnamese(trimmed, entry.title) ||
    (entry.tags ?? []).some((tag: string) => searchVietnamese(trimmed, tag))
  );
}

export async function savePostgresResource(userId: string, category: MemoryCategory, input: PostgresResourceInput): Promise<ResourceEntry> {
  await ensurePostgresMemorySchema();
  const pool = getPostgresPool();
  const id = randomUUID();
  const title = input.title.trim().slice(0, 120);
  const tags = input.tags || [];
  const content = JSON.stringify(input.content);

  const query = `
    INSERT INTO user_resources (id, user_id, category, title, content, tags, schema_version, created_at, updated_at)
    VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, 1, NOW(), NOW())
    RETURNING id, category, title, tags, schema_version, created_at, updated_at
  `;
  const result = await pool.query(query, [id, userId, category, title, content, JSON.stringify(tags)]);
  const row = result.rows[0];
  return {
    fileId: row.id,
    category: row.category as MemoryCategory,
    title: row.title,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    schemaVersion: Number(row.schema_version) || 1,
    tags: Array.isArray(row.tags) ? row.tags : [],
  };
}

export async function readPostgresResource(userId: string, category: MemoryCategory, id: string): Promise<ResourceEntry> {
  await ensurePostgresMemorySchema();
  const pool = getPostgresPool();
  const query = `SELECT id, category, title, content, tags, schema_version, created_at, updated_at
                 FROM user_resources
                 WHERE user_id = $1 AND category = $2 AND id = $3`;
  const result = await pool.query(query, [userId, category, id]);
  if (result.rows.length === 0) throw new Error('Resource not found.');
  const row = result.rows[0];
  return {
    fileId: row.id,
    category: row.category as MemoryCategory,
    title: row.title,
    content: row.content,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    schemaVersion: Number(row.schema_version) || 1,
    tags: Array.isArray(row.tags) ? row.tags : [],
  };
}

export async function updatePostgresResource(userId: string, category: MemoryCategory, id: string, input: PostgresResourceInput): Promise<ResourceEntry> {
  await ensurePostgresMemorySchema();
  const pool = getPostgresPool();
  const title = input.title.trim().slice(0, 120);
  const tags = input.tags || [];
  const content = JSON.stringify(input.content);

  const query = `
    UPDATE user_resources
    SET title = $4, content = $5::jsonb, tags = $6::jsonb, updated_at = NOW()
    WHERE user_id = $1 AND category = $2 AND id = $3
    RETURNING id, category, title, tags, schema_version, created_at, updated_at
  `;
  const result = await pool.query(query, [userId, category, id, title, content, JSON.stringify(tags)]);
  if (result.rows.length === 0) throw new Error('Resource not found.');
  const row = result.rows[0];
  return {
    fileId: row.id,
    category: row.category as MemoryCategory,
    title: row.title,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    schemaVersion: Number(row.schema_version) || 1,
    tags: Array.isArray(row.tags) ? row.tags : [],
  };
}

export async function renamePostgresResource(userId: string, category: MemoryCategory, id: string, title: string): Promise<void> {
  await ensurePostgresMemorySchema();
  const pool = getPostgresPool();
  const query = `UPDATE user_resources SET title = $4, updated_at = NOW() WHERE user_id = $1 AND category = $2 AND id = $3`;
  const result = await pool.query(query, [userId, category, id, title.trim().slice(0, 120)]);
  if (result.rowCount === 0) throw new Error('Resource not found.');
}

export async function deletePostgresResource(userId: string, category: MemoryCategory, id: string): Promise<void> {
  await ensurePostgresMemorySchema();
  const pool = getPostgresPool();
  const query = `DELETE FROM user_resources WHERE user_id = $1 AND category = $2 AND id = $3`;
  const result = await pool.query(query, [userId, category, id]);
  if (result.rowCount === 0) throw new Error('Resource not found.');
}

export async function getPostgresMemorySettings(userId: string): Promise<UserMemorySettings> {
  await ensurePostgresMemorySchema();
  const pool = getPostgresPool();
  const result = await pool.query(
    `SELECT profile_json, writing_style_json, preferences_json, updated_at
     FROM user_memory_settings WHERE user_id = $1`,
    [userId]
  );
  const defaults = createDefaultUserMemorySettings();
  if (result.rows.length === 0) return defaults;
  const row = result.rows[0];
  return {
    profile: { ...defaults.profile, ...(row.profile_json || {}) },
    writingStyle: { ...defaults.writingStyle, ...(row.writing_style_json || {}) },
    preferences: { ...defaults.preferences, ...(row.preferences_json || {}) },
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : defaults.updatedAt,
  };
}

export async function savePostgresMemorySettings(userId: string, settings: UserMemorySettings): Promise<UserMemorySettings> {
  await ensurePostgresMemorySchema();
  const pool = getPostgresPool();
  const result = await pool.query(
    `INSERT INTO user_memory_settings (user_id, profile_json, writing_style_json, preferences_json, updated_at)
     VALUES ($1, $2::jsonb, $3::jsonb, $4::jsonb, NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       profile_json = excluded.profile_json,
       writing_style_json = excluded.writing_style_json,
       preferences_json = excluded.preferences_json,
       updated_at = NOW()
     RETURNING updated_at`,
    [userId, JSON.stringify(settings.profile), JSON.stringify(settings.writingStyle), JSON.stringify(settings.preferences)]
  );
  return {
    ...settings,
    updatedAt: new Date(result.rows[0].updated_at).toISOString(),
  };
}

export async function exportAllPostgresResources(userId: string): Promise<ResourceEntry[]> {
  await ensurePostgresMemorySchema();
  const pool = getPostgresPool();
  const result = await pool.query(
    `SELECT id, category, title, content, tags, schema_version, created_at, updated_at
     FROM user_resources WHERE user_id = $1 ORDER BY updated_at DESC`,
    [userId]
  );
  return result.rows.map((row) => ({
    fileId: row.id,
    category: row.category as MemoryCategory,
    title: row.title,
    content: row.content,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    schemaVersion: Number(row.schema_version) || 1,
    tags: Array.isArray(row.tags) ? row.tags : [],
  }));
}

export async function deleteAllPostgresUserData(userId: string): Promise<void> {
  if (!isPostgresConfigured()) return;
  await ensurePostgresMemorySchema();
  const pool = getPostgresPool();
  await pool.query(`DELETE FROM user_resources WHERE user_id = $1`, [userId]);
  await pool.query(`DELETE FROM user_memory_settings WHERE user_id = $1`, [userId]);
}
