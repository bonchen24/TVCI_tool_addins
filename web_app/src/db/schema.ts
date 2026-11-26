import { cleanupLegacyGoogleDriveTables } from './legacy-drive-migration';

export interface DatabaseLike {
  exec(sql: string): void;
  prepare(sql: string): {
    run(...params: unknown[]): unknown;
    get(...params: unknown[]): unknown;
    all(...params: unknown[]): unknown[];
  };
}

const LEGACY_CONTENT_TABLES = [
  'document_versions',
  'user_templates',
  'audit_logs',
  'documents',
] as const;

/**
 * Removes legacy unused content tables and Google Drive OAuth/connection tables,
 * then initializes the account + app-managed personal memory SQLite schema.
 */
export function initializeDatabase(db: DatabaseLike): void {
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA secure_delete = ON;');

  const existingTables = new Set(
    db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((row) => (row as { name: string }).name)
  );
  const hasLegacyContent = LEGACY_CONTENT_TABLES.some((table) => existingTables.has(table));

  if (hasLegacyContent) {
    for (const table of LEGACY_CONTENT_TABLES) {
      db.exec(`DROP TABLE IF EXISTS ${table};`);
    }
    db.exec('VACUUM;');
    db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  }

  cleanupLegacyGoogleDriveTables(db, existingTables);

  db.exec('PRAGMA journal_mode = WAL;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL COLLATE NOCASE UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'superadmin')),
      status TEXT NOT NULL DEFAULT 'enabled' CHECK (status IN ('enabled', 'disabled')),
      must_change_password INTEGER NOT NULL DEFAULT 0 CHECK (must_change_password IN (0, 1)),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

    CREATE TABLE IF NOT EXISTS recovery_credentials (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      code_hash TEXT NOT NULL,
      issued_at TEXT NOT NULL,
      issued_by TEXT,
      consumed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS terms_acceptances (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      version TEXT NOT NULL,
      accepted_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_terms_user_time ON terms_acceptances(user_id, accepted_at DESC);

    CREATE TABLE IF NOT EXISTS spellcheck_user_dictionary (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      normalized_term TEXT NOT NULL,
      term TEXT NOT NULL CHECK (length(term) BETWEEN 1 AND 80),
      added_at TEXT NOT NULL,
      PRIMARY KEY (user_id, normalized_term)
    );
    CREATE INDEX IF NOT EXISTS idx_spellcheck_dictionary_user ON spellcheck_user_dictionary(user_id, normalized_term);

    CREATE TABLE IF NOT EXISTS user_resources (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category TEXT NOT NULL CHECK (category IN ('documents', 'templates', 'knowledge', 'references')),
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      tags TEXT NOT NULL DEFAULT '[]',
      doc_type TEXT,
      source_format TEXT,
      schema_version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_user_resources_owner_cat ON user_resources(user_id, category, updated_at DESC);

    CREATE TABLE IF NOT EXISTS user_memory_settings (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      profile_json TEXT NOT NULL DEFAULT '{}',
      writing_style_json TEXT NOT NULL DEFAULT '{}',
      preferences_json TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL
    );
  `);
}
