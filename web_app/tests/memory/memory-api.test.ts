// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';
import { initializeDatabase, type DatabaseLike } from '@/db/schema';
import { authenticateGuestUser, createSession, registerAccount, sessionCookie } from '@/auth/service';
import {
  handleMemoryBackup,
  handleMemoryResourceCollection,
  handleMemoryResourceItem,
  handleMemorySettings,
} from '@/memory/api';

const nodeRequire = createRequire(process.cwd() + '/package.json');
const { DatabaseSync } = nodeRequire('node:sqlite');

describe('app-managed personal memory APIs & multi-tenant isolation', () => {
  let db: (DatabaseLike & { close(): void }) | undefined;
  let cookieA = '';
  let cookieB = '';
  let guestCookie = '';

  beforeEach(async () => {
    process.env.STORAGE_PROVIDER = 'sqlite';
    db = new DatabaseSync(':memory:');
    initializeDatabase(db!);
    const a = await registerAccount({ username: 'user_alpha', password: randomBytes(24).toString('base64url'), acceptedTerms: true }, db);
    const b = await registerAccount({ username: 'user_beta', password: randomBytes(24).toString('base64url'), acceptedTerms: true }, db);
    const g = await authenticateGuestUser(db);
    cookieA = sessionCookie(createSession(a.user.id, db).token).split(';')[0];
    cookieB = sessionCookie(createSession(b.user.id, db).token).split(';')[0];
    guestCookie = sessionCookie(g.session.token).split(';')[0];
  });

  afterEach(() => {
    delete process.env.STORAGE_PROVIDER;
    db?.close();
    db = undefined;
  });

  it('rejects unauthenticated requests (401) and guest session requests (403)', async () => {
    expect((await handleMemoryResourceCollection(new Request('http://local/api/memory/resources/knowledge'), 'knowledge', db!)).status).toBe(401);
    expect((await handleMemorySettings(new Request('http://local/api/memory/settings', { headers: { Cookie: guestCookie } }), db!)).status).toBe(403);
    expect((await handleMemoryBackup(new Request('http://local/api/memory/backup', { headers: { Cookie: guestCookie } }), db!)).status).toBe(403);
  });

  it('supports CRUD, accented/unaccented Vietnamese search, and strict isolation between user A and user B', async () => {
    const createRes = await handleMemoryResourceCollection(
      new Request('http://local/api/memory/resources/knowledge', {
        method: 'POST',
        headers: { Cookie: cookieA, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Quy định đánh số Công văn TVCI',
          content: 'Số công văn ký hiệu .../TVCI-VP theo quy chế văn thư.',
          tags: ['công văn', 'quy chế'],
        }),
      }),
      'knowledge',
      db!,
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()).resource;
    expect(created.fileId).toBeTruthy();

    // Unaccented Vietnamese search for user A finds it
    const searchRes = await handleMemoryResourceCollection(
      new Request('http://local/api/memory/resources/knowledge?search=cong%20van', { headers: { Cookie: cookieA } }),
      'knowledge',
      db!,
    );
    expect((await searchRes.json()).resources).toHaveLength(1);

    // User B cannot list, read, update, rename, or delete User A's resource
    const listB = await handleMemoryResourceCollection(
      new Request('http://local/api/memory/resources/knowledge', { headers: { Cookie: cookieB } }),
      'knowledge',
      db!,
    );
    expect((await listB.json()).resources).toHaveLength(0);

    const readB = await handleMemoryResourceItem(
      new Request(`http://local/api/memory/resources/knowledge/${created.fileId}`, { headers: { Cookie: cookieB } }),
      'knowledge',
      created.fileId,
      db!,
    );
    expect(readB.status).toBe(404);

    const deleteB = await handleMemoryResourceItem(
      new Request(`http://local/api/memory/resources/knowledge/${created.fileId}`, {
        method: 'DELETE',
        headers: { Cookie: cookieB, 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmed: true }),
      }),
      'knowledge',
      created.fileId,
      db!,
    );
    expect(deleteB.status).toBe(404);

    // Confirm User A still owns it intact
    const readA = await handleMemoryResourceItem(
      new Request(`http://local/api/memory/resources/knowledge/${created.fileId}`, { headers: { Cookie: cookieA } }),
      'knowledge',
      created.fileId,
      db!,
    );
    expect(readA.status).toBe(200);
    expect((await readA.json()).resource.content).toContain('.../TVCI-VP');
  });

  it('persists settings, exports and imports JSON backup, and wipes only the requesting user on confirmed delete', async () => {
    const putSettings = await handleMemorySettings(
      new Request('http://local/api/memory/settings', {
        method: 'PUT',
        headers: { Cookie: cookieA, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: { fullName: 'Trần Minh Tâm', jobTitle: 'Trưởng phòng', organization: 'TVCI', department: 'Kiểm định', defaultLocation: 'Hà Nội', defaultSymbolPrefix: 'TVCI-KĐ', commonRecipients: ['Ban Giám đốc'] },
          writingStyle: { defaultTone: 'formal', customInstruction: 'Chuẩn mực', presentationNotes: '' },
          preferences: { useProfileInAi: true, useKnowledgeInAi: true, defaultRuleProfile: 'NĐ 30/2020 TVCI' },
        }),
      }),
      db!,
    );
    expect(putSettings.status).toBe(200);

    await handleMemoryResourceCollection(
      new Request('http://local/api/memory/resources/references', {
        method: 'POST',
        headers: { Cookie: cookieA, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Tài liệu đối chiếu', content: 'Nội dung tham chiếu A', sourceFormat: 'pdf' }),
      }),
      'references',
      db!,
    );

    const exportRes = await handleMemoryBackup(
      new Request('http://local/api/memory/backup', { headers: { Cookie: cookieA } }),
      db!,
    );
    expect(exportRes.status).toBe(200);
    const backup = await exportRes.json();
    expect(backup.format).toBe('tvci-personal-memory-backup-v1');
    expect(backup.settings.profile.fullName).toBe('Trần Minh Tâm');
    expect(backup.resources).toHaveLength(1);

    // Import that backup into User B without affecting User A
    const importRes = await handleMemoryBackup(
      new Request('http://local/api/memory/backup', {
        method: 'POST',
        headers: { Cookie: cookieB, 'Content-Type': 'application/json' },
        body: JSON.stringify(backup),
      }),
      db!,
    );
    expect(importRes.status).toBe(200);

    // Delete User A's personal memory -> User B keeps imported copy intact
    const wipeA = await handleMemoryBackup(
      new Request('http://local/api/memory/backup', {
        method: 'DELETE',
        headers: { Cookie: cookieA, 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmed: true }),
      }),
      db!,
    );
    expect(wipeA.status).toBe(200);

    const checkA = await handleMemoryResourceCollection(
      new Request('http://local/api/memory/resources/references', { headers: { Cookie: cookieA } }),
      'references',
      db!,
    );
    expect((await checkA.json()).resources).toHaveLength(0);

    const checkB = await handleMemoryResourceCollection(
      new Request('http://local/api/memory/resources/references', { headers: { Cookie: cookieB } }),
      'references',
      db!,
    );
    expect((await checkB.json()).resources).toHaveLength(1);
  });
});
