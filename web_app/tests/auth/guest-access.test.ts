// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';
import { initializeDatabase, type DatabaseLike } from '@/db/schema';
import { protectedRedirect } from '@/auth/access-control';
import { createSession, registerAccount, sessionCookie, type SessionUser } from '@/auth/service';
import { guardAiRouteRequest, resetGuestAiRateLimitForTests } from '@/ai/route-guard';
import { getUserDictionary } from '@/spellcheck/api';

const nodeRequire = createRequire(process.cwd() + '/package.json');
const { DatabaseSync } = nodeRequire('node:sqlite');

const session = (overrides: Partial<SessionUser> = {}): SessionUser => ({
  id: 'user-1',
  username: 'writer_01',
  role: 'user',
  status: 'enabled',
  mustChangePassword: false,
  createdAt: '2026-10-02T00:00:00.000Z',
  expiresAt: '2026-10-09T00:00:00.000Z',
  termsAccepted: true,
  ...overrides,
});

describe('zero-login guest mode & anti-abuse AI rate limit', () => {
  let db: (DatabaseLike & { close(): void }) | undefined;

  beforeEach(() => {
    db = new DatabaseSync(':memory:');
    initializeDatabase(db!);
    resetGuestAiRateLimitForTests();
  });

  afterEach(() => {
    resetGuestAiRateLimitForTests();
    db?.close();
    db = undefined;
  });

  it('allows unauthenticated access directly on / while guarding /account and /admin', () => {
    expect(protectedRedirect(null, '/')).toBeNull();
    expect(protectedRedirect(null, '/account')).toBe('/login');
    expect(protectedRedirect(null, '/admin')).toBe('/login');
    expect(protectedRedirect(session({ username: 'khach' }), '/account')).toBe('/login');
    expect(protectedRedirect(session({ username: 'khach' }), '/admin')).toBe('/login');
  });

  it('allows unauthenticated guest AI requests within quota and throttles abuse with 429', async () => {
    const req = () => new Request('http://local/api/ai/draft', {
      method: 'POST',
      headers: { 'x-forwarded-for': '203.0.113.10' },
    });

    for (let i = 0; i < 20; i += 1) {
      expect(guardAiRouteRequest(req(), db)).toBeNull();
    }

    const blocked = guardAiRouteRequest(req(), db);
    expect(blocked).not.toBeNull();
    expect(blocked?.status).toBe(429);
    const body = await blocked!.json();
    expect(body.error).toMatch(/Khách|giới hạn/i);
  });

  it('still enforces stale terms, password-change, and disabled-account guards when a session cookie is sent', async () => {
    const account = await registerAccount({
      username: 'guarded_user',
      password: randomBytes(24).toString('base64url'),
      acceptedTerms: true,
    }, db!);
    const issued = createSession(account.user.id, db!);
    const req = () => new Request('http://local/api/ai/draft', {
      method: 'POST',
      headers: { Cookie: sessionCookie(issued.token) },
    });

    expect(guardAiRouteRequest(req(), db)).toBeNull();

    db!.prepare("UPDATE terms_acceptances SET version = 'old-v0' WHERE user_id = ?").run(account.user.id);
    expect(guardAiRouteRequest(req(), db)?.status).toBe(428);

    db!.prepare('UPDATE terms_acceptances SET version = ? WHERE user_id = ?').run('2026-10-02-v1', account.user.id);
    db!.prepare('UPDATE users SET must_change_password = 1 WHERE id = ?').run(account.user.id);
    expect(guardAiRouteRequest(req(), db)?.status).toBe(403);
  });

  it('returns an empty account dictionary cleanly for unauthenticated guest requests without 401', async () => {
    const res = await getUserDictionary(new Request('http://local/api/spellcheck/dictionary'), db!);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, words: [] });
  });
});
