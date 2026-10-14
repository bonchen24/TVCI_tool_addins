import { describe, expect, it } from 'vitest';
import {
  createRecoveryStore,
  type RecoverySnapshotInput,
  type RecoveryStorageAdapter,
} from './recovery-store';

type StoredRecord = Record<string, unknown> & {
  userId: string;
  localDocumentId: string;
  revision: number;
  updatedAt: number;
};

class MemoryRecoveryStorage implements RecoveryStorageAdapter {
  private readonly records = new Map<string, unknown>();
  saveError: unknown;

  async list(userId: string): Promise<unknown[]> {
    return [...this.records.values()].filter(
      (record) => this.asRecord(record)?.userId === userId,
    );
  }

  async get(userId: string, localDocumentId: string, revision: number): Promise<unknown | undefined> {
    return this.records.get(this.key(userId, localDocumentId, revision));
  }

  async save(record: unknown, maxSnapshotsPerUser: number, now: number, ttlMs: number): Promise<void> {
    if (this.saveError) throw this.saveError;

    const next = this.asRecord(record);
    if (!next) throw new Error('Expected a recovery record');

    const userRecords = [...this.records.entries()].filter(
      ([, value]) => this.asRecord(value)?.userId === next.userId,
    );
    const liveRecords = userRecords.filter(([, value]) => {
      const stored = this.asRecord(value);
      return stored !== undefined && now - stored.updatedAt < ttlMs;
    });

    for (const [key] of userRecords) {
      if (!liveRecords.some(([liveKey]) => liveKey === key)) this.records.delete(key);
    }

    const nextKey = this.key(next.userId, next.localDocumentId, next.revision);
    const older = liveRecords
      .filter(([key]) => key !== nextKey)
      .sort((left, right) => (this.asRecord(left[1])?.updatedAt ?? 0) - (this.asRecord(right[1])?.updatedAt ?? 0));
    while (older.length >= maxSnapshotsPerUser) {
      const [key] = older.shift()!;
      this.records.delete(key);
    }

    this.records.set(nextKey, record);
  }

  async remove(userId: string, localDocumentId: string, revision: number): Promise<boolean> {
    return this.records.delete(this.key(userId, localDocumentId, revision));
  }

  seed(record: unknown): void {
    const value = this.asRecord(record);
    if (!value) throw new Error('Seed needs a valid storage key');
    this.records.set(this.key(value.userId, value.localDocumentId, value.revision), record);
  }

  private key(userId: string, localDocumentId: string, revision: number): string {
    return JSON.stringify([userId, localDocumentId, revision]);
  }

  private asRecord(value: unknown): StoredRecord | undefined {
    if (typeof value !== 'object' || value === null) return undefined;
    const record = value as Partial<StoredRecord>;
    if (
      typeof record.userId !== 'string' ||
      typeof record.localDocumentId !== 'string' ||
      typeof record.revision !== 'number'
    ) return undefined;
    return record as StoredRecord;
  }
}

function snapshot(localDocumentId = 'doc-1', revision = 1, text = 'Bản nháp') {
  return {
    localDocumentId,
    title: 'Công văn',
    content: {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
    },
    sourceDriveFileId: 'drive-file-7',
    revision,
  };
}

describe('local recovery store', () => {
  it('saves, retrieves, and deletes a snapshot without marking it as a Drive save', async () => {
    const storage = new MemoryRecoveryStorage();
    const store = createRecoveryStore({ storage, now: () => 1_000 });

    const saved = await store.put('user-a', snapshot());

    expect(saved).toMatchObject({ ok: true, value: { updatedAt: 1_000, schemaVersion: 1 } });
    expect(await store.get('user-a', 'doc-1', 1)).toMatchObject({
      ok: true,
      value: { title: 'Công văn', sourceDriveFileId: 'drive-file-7' },
    });
    expect(await store.remove('user-a', 'doc-1', 1)).toEqual({ ok: true, value: true });
    expect(await store.get('user-a', 'doc-1', 1)).toEqual({ ok: true, value: null });
    expect(await store.remove('user-a', 'doc-1', 1)).toEqual({ ok: true, value: false });
  });

  it('expires snapshots after the configured TTL and removes expired records', async () => {
    const storage = new MemoryRecoveryStorage();
    let now = 5_000;
    const store = createRecoveryStore({ storage, now: () => now, ttlMs: 100 });
    await store.put('user-a', snapshot());

    now = 5_101;

    expect(await store.list('user-a')).toEqual({ ok: true, value: [] });
    expect(await store.get('user-a', 'doc-1', 1)).toEqual({ ok: true, value: null });
  });

  it('keeps snapshots isolated by user ID even when document keys match', async () => {
    const store = createRecoveryStore({ storage: new MemoryRecoveryStorage(), now: () => 9_000 });
    await store.put('user-a', snapshot('same-doc', 1, 'Nội dung A'));
    await store.put('user-b', snapshot('same-doc', 1, 'Nội dung B'));

    expect(await store.get('user-a', 'same-doc', 1)).toMatchObject({
      ok: true,
      value: { content: { content: [{ content: [{ text: 'Nội dung A' }] }] } },
    });
    expect(await store.get('user-b', 'same-doc', 1)).toMatchObject({
      ok: true,
      value: { content: { content: [{ content: [{ text: 'Nội dung B' }] }] } },
    });
    expect(await store.list('user-a')).toMatchObject({ ok: true, value: [{ localDocumentId: 'same-doc' }] });
  });

  it('reports quota failures without throwing or exposing snapshot content', async () => {
    const storage = new MemoryRecoveryStorage();
    storage.saveError = Object.assign(new Error('storage full'), { name: 'QuotaExceededError' });
    const store = createRecoveryStore({ storage });

    await expect(store.put('user-a', snapshot())).resolves.toEqual({ ok: false, reason: 'quota' });
  });

  it('persists only the recovery fields and drops credential-shaped extra properties', async () => {
    const storage = new MemoryRecoveryStorage();
    const store = createRecoveryStore({ storage, now: () => 1_000 });
    const input = Object.assign(snapshot(), {
      apiKey: 'secret-api-key',
      accessToken: 'secret-access-token',
      refreshToken: 'secret-refresh-token',
    }) as RecoverySnapshotInput;

    expect((await store.put('user-a', input)).ok).toBe(true);
    expect(JSON.stringify(await storage.list('user-a'))).not.toMatch(/secret-(?:api-key|access-token|refresh-token)/);
  });

  it('skips and removes malformed records during listing', async () => {
    const storage = new MemoryRecoveryStorage();
    storage.seed({
      userId: 'user-a',
      localDocumentId: 'broken-doc',
      revision: 3,
      title: 'Corrupted',
      content: { type: 'doc', content: 'not-an-array' },
      updatedAt: 1_000,
      schemaVersion: 1,
    });
    const store = createRecoveryStore({ storage, now: () => 1_000 });

    expect(await store.list('user-a')).toEqual({ ok: true, value: [] });
    expect(await storage.get('user-a', 'broken-doc', 3)).toBeUndefined();
  });

  it('enforces per-snapshot size and per-user snapshot count limits', async () => {
    const storage = new MemoryRecoveryStorage();
    let now = 10_000;
    const store = createRecoveryStore({
      storage,
      now: () => now,
      maxSnapshotBytes: 300,
      maxSnapshotsPerUser: 2,
    });

    expect(await store.put('user-a', snapshot('too-large', 1, 'x'.repeat(500)))).toEqual({
      ok: false,
      reason: 'too-large',
    });
    await store.put('user-a', snapshot('doc-1', 1));
    now += 1;
    await store.put('user-a', snapshot('doc-2', 1));
    now += 1;
    await store.put('user-a', snapshot('doc-3', 1));

    expect(await store.list('user-a')).toMatchObject({
      ok: true,
      value: [{ localDocumentId: 'doc-3' }, { localDocumentId: 'doc-2' }],
    });
  });

  it('reports unavailable IndexedDB as a recoverable result', async () => {
    const store = createRecoveryStore({ indexedDB: null });

    expect(await store.list('user-a')).toEqual({ ok: false, reason: 'unavailable' });
    expect(await store.put('user-a', snapshot())).toEqual({ ok: false, reason: 'unavailable' });
  });
});
