import pg from 'pg';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import type { DriveCategory } from '@/drive/folders';
import type { ResourceEntry } from '@/drive/resources';

const { Pool } = pg;

let poolInstance: pg.Pool | null = null;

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
  if (process.env.STORAGE_PROVIDER === 'drive') return false;
  return Boolean(
    process.env.STORAGE_PROVIDER === 'postgres' ||
    process.env.POSTGRES_HOST ||
    process.env.DATABASE_URL ||
    fs.existsSync('/.dockerenv')
  );
}

export interface PostgresResourceInput {
  title: string;
  content: unknown;
  tags?: string[];
}

export async function listPostgresResources(userId: string, category: DriveCategory, search = ''): Promise<ResourceEntry[]> {
  const pool = getPostgresPool();
  const query = search.trim()
    ? `SELECT id, category, title, tags, schema_version, created_at, updated_at
       FROM user_resources
       WHERE user_id = $1 AND category = $2 AND title ILIKE $3
       ORDER BY updated_at DESC`
    : `SELECT id, category, title, tags, schema_version, created_at, updated_at
       FROM user_resources
       WHERE user_id = $1 AND category = $2
       ORDER BY updated_at DESC`;
  const params = search.trim() ? [userId, category, `%${search.trim()}%`] : [userId, category];
  const result = await pool.query(query, params);
  return result.rows.map((row) => ({
    fileId: row.id,
    category: row.category as DriveCategory,
    title: row.title,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    schemaVersion: Number(row.schema_version) || 1,
    tags: Array.isArray(row.tags) ? row.tags : [],
  }));
}

export async function savePostgresResource(userId: string, category: DriveCategory, input: PostgresResourceInput): Promise<ResourceEntry> {
  const pool = getPostgresPool();
  const id = randomUUID();
  const title = input.title.trim().slice(0, 120);
  const tags = input.tags || [];
  const content = typeof input.content === 'string' ? JSON.stringify(input.content) : JSON.stringify(input.content);

  const query = `
    INSERT INTO user_resources (id, user_id, category, title, content, tags, schema_version, created_at, updated_at)
    VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, 1, NOW(), NOW())
    RETURNING id, category, title, tags, schema_version, created_at, updated_at
  `;
  const result = await pool.query(query, [id, userId, category, title, content, JSON.stringify(tags)]);
  const row = result.rows[0];
  return {
    fileId: row.id,
    category: row.category as DriveCategory,
    title: row.title,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    schemaVersion: Number(row.schema_version) || 1,
    tags: Array.isArray(row.tags) ? row.tags : [],
  };
}

export async function readPostgresResource(userId: string, category: DriveCategory, id: string): Promise<ResourceEntry> {
  const pool = getPostgresPool();
  const query = `SELECT id, category, title, content, tags, schema_version, created_at, updated_at
                 FROM user_resources
                 WHERE user_id = $1 AND category = $2 AND id = $3`;
  const result = await pool.query(query, [userId, category, id]);
  if (result.rows.length === 0) throw new Error('Resource not found.');
  const row = result.rows[0];
  return {
    fileId: row.id,
    category: row.category as DriveCategory,
    title: row.title,
    content: row.content,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    schemaVersion: Number(row.schema_version) || 1,
    tags: Array.isArray(row.tags) ? row.tags : [],
  };
}

export async function updatePostgresResource(userId: string, category: DriveCategory, id: string, input: PostgresResourceInput): Promise<ResourceEntry> {
  const pool = getPostgresPool();
  const title = input.title.trim().slice(0, 120);
  const tags = input.tags || [];
  const content = typeof input.content === 'string' ? JSON.stringify(input.content) : JSON.stringify(input.content);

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
    category: row.category as DriveCategory,
    title: row.title,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    schemaVersion: Number(row.schema_version) || 1,
    tags: Array.isArray(row.tags) ? row.tags : [],
  };
}

export async function renamePostgresResource(userId: string, category: DriveCategory, id: string, title: string): Promise<void> {
  const pool = getPostgresPool();
  const query = `UPDATE user_resources SET title = $4, updated_at = NOW() WHERE user_id = $1 AND category = $2 AND id = $3`;
  const result = await pool.query(query, [userId, category, id, title.trim().slice(0, 120)]);
  if (result.rowCount === 0) throw new Error('Resource not found.');
}

export async function deletePostgresResource(userId: string, category: DriveCategory, id: string): Promise<void> {
  const pool = getPostgresPool();
  const query = `DELETE FROM user_resources WHERE user_id = $1 AND category = $2 AND id = $3`;
  const result = await pool.query(query, [userId, category, id]);
  if (result.rowCount === 0) throw new Error('Resource not found.');
}
