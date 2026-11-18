// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';
import { initializeDatabase, type DatabaseLike } from '@/db/schema';
import { login } from '@/auth/api';

const nodeRequire = createRequire(process.cwd() + '/package.json');
const { DatabaseSync } = nodeRequire('node:sqlite');

describe('authentication route bootstrap', () => {
  let database: (DatabaseLike & { close(): void }) | undefined;
  afterEach(() => {
    database?.close(); database = undefined;
    delete process.env.SUPERADMIN_USERNAME;
    delete process.env.SUPERADMIN_INITIAL_PASSWORD;
  });

  it('creates the configured superadmin during login without assuming terms consent', async () => {
    database = new DatabaseSync(':memory:');
    initializeDatabase(database!);
    process.env.SUPERADMIN_USERNAME = 'env_admin';
    process.env.SUPERADMIN_INITIAL_PASSWORD = randomBytes(24).toString('base64url');

    const response = await login(new Request('http://localhost/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'env_admin', password: process.env.SUPERADMIN_INITIAL_PASSWORD }),
    }), database!);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.user).toMatchObject({ username: 'env_admin', role: 'superadmin', mustChangePassword: true });
    expect(response.headers.get('set-cookie')).toContain('HttpOnly');
    expect(database!.prepare('SELECT COUNT(*) AS count FROM terms_acceptances').get()).toMatchObject({ count: 0 });
  });

  it('logs in guest account over HTTP without Secure cookie flag and recovers disabled guest state', async () => {
    database = new DatabaseSync(':memory:');
    initializeDatabase(database!);

    const first = await login(new Request('http://localhost:2350/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ guest: true }),
    }), database!);
    const firstBody = await first.json();
    expect(first.status).toBe(200);
    expect(firstBody.user).toMatchObject({ username: 'khach', role: 'user', status: 'enabled' });
    const cookie = first.headers.get('set-cookie') || '';
    expect(cookie).toContain('HttpOnly');
    expect(cookie).not.toContain('Secure');

    database!.prepare("UPDATE users SET status = 'disabled' WHERE username = 'khach'").run();
    const second = await login(new Request('https://hanhchinh.tvci.id.vn/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ guest: true }),
    }), database!);
    const secondBody = await second.json();
    expect(second.status).toBe(200);
    expect(secondBody.user).toMatchObject({ username: 'khach', status: 'enabled' });
    expect(second.headers.get('set-cookie')).toContain('Secure');
  });
});
