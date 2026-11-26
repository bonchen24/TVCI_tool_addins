// @vitest-environment node
import { createCipheriv, createHash, randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { initializeDatabase, type DatabaseLike } from '@/db/schema';
import { registerAccount } from '@/auth/service';

const nodeRequire = createRequire(process.cwd() + '/package.json');
const { DatabaseSync } = nodeRequire('node:sqlite');

function encryptLegacyTokens(payload: Record<string, unknown>, keyBase64: string) {
  const key = Buffer.from(keyBase64, 'base64');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  return {
    ciphertext: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
  };
}

describe('Google Drive Memory removal & legacy credential cleanup', () => {
  let db: (DatabaseLike & { close(): void }) | undefined;

  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.DRIVE_TOKEN_ENCRYPTION_KEY;
    db?.close();
    db = undefined;
  });

  it('removes Google Drive API routes, source module, and PersonalStoragePanel', () => {
    expect(existsSync('app/api/drive/connect/route.ts')).toBe(false);
    expect(existsSync('app/api/drive/callback/route.ts')).toBe(false);
    expect(existsSync('app/api/drive/disconnect/route.ts')).toBe(false);
    expect(existsSync('app/api/drive/status/route.ts')).toBe(false);
    expect(existsSync('app/api/drive/[category]/route.ts')).toBe(false);
    expect(existsSync('app/api/drive/[category]/[id]/route.ts')).toBe(false);
    expect(existsSync('src/drive/api.ts')).toBe(false);
    expect(existsSync('src/drive/oauth.ts')).toBe(false);
    expect(existsSync('src/drive/google-api.ts')).toBe(false);
    expect(existsSync('src/components/drive/PersonalStoragePanel.tsx')).toBe(false);
  });

  it('drops oauth_states and drive_connections while keeping user accounts and attempting best-effort token revocation without touching Drive files', async () => {
    db = new DatabaseSync(':memory:');
    const conn = db!;
    conn.exec(`
      CREATE TABLE users (id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user', status TEXT NOT NULL DEFAULT 'enabled', must_change_password INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE recovery_credentials (user_id TEXT PRIMARY KEY, code_hash TEXT NOT NULL, issued_at TEXT NOT NULL, issued_by TEXT, consumed_at TEXT);
      CREATE TABLE terms_acceptances (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, version TEXT NOT NULL, accepted_at TEXT NOT NULL);
      CREATE TABLE spellcheck_user_dictionary (user_id TEXT NOT NULL, normalized_term TEXT NOT NULL, term TEXT NOT NULL, added_at TEXT NOT NULL, PRIMARY KEY (user_id, normalized_term));
      CREATE TABLE drive_connections (user_id TEXT PRIMARY KEY, credentials_ciphertext TEXT NOT NULL, credentials_iv TEXT NOT NULL, credentials_tag TEXT NOT NULL, root_folder_id TEXT, folders_json TEXT NOT NULL DEFAULT '{}', connected_at TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE TABLE oauth_states (state_hash TEXT PRIMARY KEY, session_hash TEXT NOT NULL, user_id TEXT NOT NULL, expires_at TEXT NOT NULL, created_at TEXT NOT NULL);
    `);

    const account = await registerAccount({
      username: 'legacy_drive_user',
      password: 'LegacyPassword!2026',
      acceptedTerms: true,
    }, conn);

    const key = randomBytes(32).toString('base64');
    process.env.DRIVE_TOKEN_ENCRYPTION_KEY = key;
    const encrypted = encryptLegacyTokens({
      accessToken: 'legacy-access',
      refreshToken: 'legacy-refresh-token',
      expiresAt: Date.now() + 60_000,
    }, key);

    conn.prepare('INSERT INTO drive_connections (user_id, credentials_ciphertext, credentials_iv, credentials_tag, root_folder_id, folders_json, connected_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(account.user.id, encrypted.ciphertext, encrypted.iv, encrypted.tag, 'root-1', '{}', '2026-10-01T00:00:00.000Z', '2026-10-01T00:00:00.000Z');
    conn.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
      .run(createHash('sha256').update('sess').digest('hex'), account.user.id, '2099-01-01T00:00:00.000Z', '2026-10-01T00:00:00.000Z');
    conn.prepare('INSERT INTO oauth_states (state_hash, session_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
      .run('state-h', createHash('sha256').update('sess').digest('hex'), account.user.id, '2099-01-01T00:00:00.000Z', '2026-10-01T00:00:00.000Z');

    const calls: Array<{ url: string; method?: string; body?: string }> = [];
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), method: init?.method, body: String(init?.body || '') });
      return new Response(null, { status: 200 });
    }));

    initializeDatabase(conn);
    await new Promise((r) => setTimeout(r, 20));

    const tables = conn.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r: any) => r.name);
    expect(tables).not.toContain('drive_connections');
    expect(tables).not.toContain('oauth_states');
    expect(tables).toContain('user_resources');
    expect(tables).toContain('user_memory_settings');
    expect(conn.prepare('SELECT username FROM users WHERE id = ?').get(account.user.id)).toMatchObject({ username: 'legacy_drive_user' });
    expect(calls.some((c) => c.url.includes('oauth2.googleapis.com/revoke') && c.body?.includes('legacy-refresh-token'))).toBe(true);
    expect(calls.some((c) => /drive\/v3\/files|trash/i.test(c.url))).toBe(false);
  });
});
