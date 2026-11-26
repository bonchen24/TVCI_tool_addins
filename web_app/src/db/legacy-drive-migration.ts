import { createDecipheriv } from 'node:crypto';
import type { DatabaseLike } from './schema';

interface LegacyDriveRow {
  user_id: string;
  credentials_ciphertext: string;
  credentials_iv: string;
  credentials_tag: string;
}

function decryptLegacyRefreshToken(row: LegacyDriveRow, rawKey: string): string | null {
  try {
    const trimmed = rawKey.trim();
    const key = /^[0-9a-f]{64}$/i.test(trimmed)
      ? Buffer.from(trimmed, 'hex')
      : Buffer.from(trimmed, 'base64');
    if (key.length !== 32) return null;

    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(row.credentials_iv, 'base64'));
    decipher.setAuthTag(Buffer.from(row.credentials_tag, 'base64'));
    const plain = Buffer.concat([
      decipher.update(Buffer.from(row.credentials_ciphertext, 'base64')),
      decipher.final(),
    ]).toString('utf8');
    const parsed = JSON.parse(plain) as { refreshToken?: unknown; accessToken?: unknown };
    if (typeof parsed.refreshToken === 'string' && parsed.refreshToken) return parsed.refreshToken;
    if (typeof parsed.accessToken === 'string' && parsed.accessToken) return parsed.accessToken;
    return null;
  } catch {
    return null;
  }
}

function bestEffortRevokeLegacyToken(token: string): void {
  if (typeof fetch !== 'function') return;
  try {
    void Promise.resolve(
      fetch('https://oauth2.googleapis.com/revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ token }),
      })
    ).catch(() => {
      // Best-effort revocation only; local table cleanup must still proceed.
    });
  } catch {
    // Ignore synchronous mock/environment errors.
  }
}

/**
 * Safely migrates away from legacy Google Drive Memory:
 * - Best-effort revokes any decryptable OAuth token when DRIVE_TOKEN_ENCRYPTION_KEY is still available.
 * - Never calls Google Drive file deletion APIs (existing user Drive files remain untouched).
 * - Drops obsolete `oauth_states` and `drive_connections` tables while keeping account data intact.
 */
export function cleanupLegacyGoogleDriveTables(db: DatabaseLike, existingTables: Set<string>): void {
  if (existingTables.has('oauth_states')) {
    db.exec('DROP TABLE IF EXISTS oauth_states;');
  }

  if (!existingTables.has('drive_connections')) return;

  const encryptionKey = process.env.DRIVE_TOKEN_ENCRYPTION_KEY;
  if (encryptionKey) {
    try {
      const rows = db
        .prepare('SELECT user_id, credentials_ciphertext, credentials_iv, credentials_tag FROM drive_connections')
        .all() as LegacyDriveRow[];
      for (const row of rows) {
        const token = decryptLegacyRefreshToken(row, encryptionKey);
        if (token) bestEffortRevokeLegacyToken(token);
      }
    } catch {
      // Malformed/unreadable legacy rows are simply purged below.
    }
  }

  db.exec('DELETE FROM drive_connections;');
  db.exec('DROP TABLE IF EXISTS drive_connections;');
}
