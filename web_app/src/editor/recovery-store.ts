import type { JSONContent } from '@tiptap/core';

export const RECOVERY_SCHEMA_VERSION = 1;
export const DEFAULT_RECOVERY_TTL_MS = 30 * 24 * 60 * 60 * 1_000;
export const DEFAULT_MAX_RECOVERY_SNAPSHOT_BYTES = 2 * 1024 * 1024;
export const DEFAULT_MAX_RECOVERY_SNAPSHOTS_PER_USER = 20;

const DATABASE_NAME = 'tvci-editor-local-recovery';
const DATABASE_VERSION = 1;
const OBJECT_STORE_NAME = 'snapshots';
const USER_INDEX_NAME = 'userId';

/** A local IndexedDB recovery copy. Its presence does not mean the document was saved to Drive. */
export interface RecoverySnapshot {
  localDocumentId: string;
  title: string;
  content: JSONContent;
  sourceDriveFileId?: string;
  revision: number;
  updatedAt: number;
  schemaVersion: number;
}

export type RecoverySnapshotInput = Pick<
  RecoverySnapshot,
  'localDocumentId' | 'title' | 'content' | 'revision'
> & Pick<RecoverySnapshot, 'sourceDriveFileId'>;

export interface RecoveryStoredSnapshot extends RecoverySnapshot {
  userId: string;
}

export type RecoveryFailureReason = 'unavailable' | 'quota' | 'too-large' | 'invalid' | 'storage';

export type RecoveryResult<T> =
  | { ok: true; value: T }
  | { ok: false; reason: RecoveryFailureReason };

/** Adapter seam for browser storage and deterministic unit tests. */
export interface RecoveryStorageAdapter {
  list(userId: string): Promise<unknown[]>;
  get(userId: string, localDocumentId: string, revision: number): Promise<unknown | undefined>;
  save(
    record: RecoveryStoredSnapshot,
    maxSnapshotsPerUser: number,
    now: number,
    ttlMs: number,
  ): Promise<void>;
  remove(userId: string, localDocumentId: string, revision: number): Promise<boolean>;
}

export interface RecoveryStoreOptions {
  storage?: RecoveryStorageAdapter;
  /** Pass null to explicitly disable IndexedDB, such as in a non-browser runtime. */
  indexedDB?: IDBFactory | null;
  now?: () => number;
  ttlMs?: number;
  maxSnapshotBytes?: number;
  maxSnapshotsPerUser?: number;
}

export interface RecoveryStore {
  list(userId: string): Promise<RecoveryResult<RecoverySnapshot[]>>;
  get(userId: string, localDocumentId: string, revision: number): Promise<RecoveryResult<RecoverySnapshot | null>>;
  put(userId: string, snapshot: RecoverySnapshotInput): Promise<RecoveryResult<RecoverySnapshot>>;
  remove(userId: string, localDocumentId: string, revision: number): Promise<RecoveryResult<boolean>>;
}

/**
 * Stores recovery data in browser-local IndexedDB only. Snapshot content is not sent to a server.
 * IndexedDB data is not represented as a Drive save, and this module makes no encryption claim.
 */
export function createRecoveryStore(options: RecoveryStoreOptions = {}): RecoveryStore {
  const now = options.now ?? Date.now;
  const ttlMs = options.ttlMs ?? DEFAULT_RECOVERY_TTL_MS;
  const maxSnapshotBytes = options.maxSnapshotBytes ?? DEFAULT_MAX_RECOVERY_SNAPSHOT_BYTES;
  const maxSnapshotsPerUser = options.maxSnapshotsPerUser ?? DEFAULT_MAX_RECOVERY_SNAPSHOTS_PER_USER;
  const storage = options.storage ?? new IndexedDbRecoveryStorage(
    options.indexedDB === undefined ? getDefaultIndexedDB() : options.indexedDB,
  );

  assertPositiveLimit(ttlMs, 'ttlMs');
  assertPositiveLimit(maxSnapshotBytes, 'maxSnapshotBytes');
  assertPositiveLimit(maxSnapshotsPerUser, 'maxSnapshotsPerUser');

  return {
    async list(userId) {
      if (!isNonEmptyString(userId)) return failure('invalid');
      const timestamp = readNow(now);
      if (timestamp === undefined) return failure('invalid');

      try {
        const records = await storage.list(userId);
        const snapshots: RecoverySnapshot[] = [];
        const cleanup: Promise<boolean>[] = [];

        for (const record of records) {
          if (!isStoredSnapshot(record) || record.userId !== userId) {
            const key = recoverableKey(record, userId);
            if (key) cleanup.push(storage.remove(userId, key.localDocumentId, key.revision));
            continue;
          }
          if (isExpired(record.updatedAt, timestamp, ttlMs)) {
            cleanup.push(storage.remove(userId, record.localDocumentId, record.revision));
            continue;
          }
          snapshots.push(toPublicSnapshot(record));
        }

        await Promise.all(cleanup);
        snapshots.sort((left, right) => right.updatedAt - left.updatedAt);
        return success(snapshots);
      } catch (error) {
        return failure(reasonFor(error));
      }
    },

    async get(userId, localDocumentId, revision) {
      if (!isValidKey(userId, localDocumentId, revision)) return failure('invalid');
      const timestamp = readNow(now);
      if (timestamp === undefined) return failure('invalid');

      try {
        const record = await storage.get(userId, localDocumentId, revision);
        if (record === undefined) return success(null);
        if (!isStoredSnapshot(record) || record.userId !== userId) {
          if (matchesKey(record, userId, localDocumentId, revision)) {
            await storage.remove(userId, localDocumentId, revision);
          }
          return success(null);
        }
        if (record.localDocumentId !== localDocumentId || record.revision !== revision) return success(null);
        if (isExpired(record.updatedAt, timestamp, ttlMs)) {
          await storage.remove(userId, localDocumentId, revision);
          return success(null);
        }
        return success(toPublicSnapshot(record));
      } catch (error) {
        return failure(reasonFor(error));
      }
    },

    async put(userId, input) {
      if (!isNonEmptyString(userId)) return failure('invalid');
      const timestamp = readNow(now);
      if (timestamp === undefined || !isValidSnapshotInput(input)) return failure('invalid');

      const record = makeStoredSnapshot(userId, input, timestamp);
      if (!record) return failure('invalid');
      if (byteLength(record) > maxSnapshotBytes) return failure('too-large');

      try {
        // Listing first opportunistically prunes expired or corrupt records for this user.
        const existing = await this.list(userId);
        if (!existing.ok) return existing;
        await storage.save(record, maxSnapshotsPerUser, timestamp, ttlMs);
        return success(toPublicSnapshot(record));
      } catch (error) {
        return failure(reasonFor(error));
      }
    },

    async remove(userId, localDocumentId, revision) {
      if (!isValidKey(userId, localDocumentId, revision)) return failure('invalid');
      try {
        return success(await storage.remove(userId, localDocumentId, revision));
      } catch (error) {
        return failure(reasonFor(error));
      }
    },
  };
}

class IndexedDbRecoveryStorage implements RecoveryStorageAdapter {
  private databasePromise?: Promise<IDBDatabase>;

  constructor(private readonly factory: IDBFactory | null) {}

  async list(userId: string): Promise<unknown[]> {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      let result: unknown[] = [];
      const transaction = database.transaction(OBJECT_STORE_NAME, 'readonly');
      const request = transaction.objectStore(OBJECT_STORE_NAME).index(USER_INDEX_NAME).getAll(userId);
      request.onsuccess = () => { result = request.result as unknown[]; };
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(transaction.error ?? request.error);
      transaction.onabort = () => reject(transaction.error ?? request.error);
    });
  }

  async get(userId: string, localDocumentId: string, revision: number): Promise<unknown | undefined> {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      let result: unknown;
      const transaction = database.transaction(OBJECT_STORE_NAME, 'readonly');
      const request = transaction.objectStore(OBJECT_STORE_NAME).get([userId, localDocumentId, revision]);
      request.onsuccess = () => { result = request.result; };
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(transaction.error ?? request.error);
      transaction.onabort = () => reject(transaction.error ?? request.error);
    });
  }

  async save(
    record: RecoveryStoredSnapshot,
    maxSnapshotsPerUser: number,
    now: number,
    ttlMs: number,
  ): Promise<void> {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      let callbackError: unknown;
      const transaction = database.transaction(OBJECT_STORE_NAME, 'readwrite');
      const objectStore = transaction.objectStore(OBJECT_STORE_NAME);
      const request = objectStore.index(USER_INDEX_NAME).getAll(record.userId);

      request.onsuccess = () => {
        try {
          const keyToReplace = recoveryKey(record.userId, record.localDocumentId, record.revision);
          const live: RecoveryStoredSnapshot[] = [];

          for (const rawRecord of request.result as unknown[]) {
            const existing = rawRecord as Partial<RecoveryStoredSnapshot>;
            const key = recoverableKey(existing, record.userId);
            if (!key) continue;
            if (!isStoredSnapshot(existing) || isExpired(existing.updatedAt, now, ttlMs)) {
              objectStore.delete(recoveryKey(record.userId, key.localDocumentId, key.revision));
              continue;
            }
            if (recoveryKey(record.userId, existing.localDocumentId, existing.revision) !== keyToReplace) {
              live.push(existing);
            }
          }

          live.sort((left, right) => left.updatedAt - right.updatedAt);
          while (live.length + 1 > maxSnapshotsPerUser) {
            const oldest = live.shift();
            if (oldest) objectStore.delete(recoveryKey(record.userId, oldest.localDocumentId, oldest.revision));
          }
          objectStore.put(record);
        } catch (error) {
          callbackError = error;
          try { transaction.abort(); } catch { /* The transaction may already be inactive. */ }
        }
      };

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(callbackError ?? transaction.error ?? request.error);
      transaction.onabort = () => reject(callbackError ?? transaction.error ?? request.error);
    });
  }

  async remove(userId: string, localDocumentId: string, revision: number): Promise<boolean> {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      let removed = false;
      const transaction = database.transaction(OBJECT_STORE_NAME, 'readwrite');
      const objectStore = transaction.objectStore(OBJECT_STORE_NAME);
      const key = [userId, localDocumentId, revision];
      const request = objectStore.getKey(key);
      request.onsuccess = () => {
        removed = request.result !== undefined;
        if (removed) objectStore.delete(key);
      };
      transaction.oncomplete = () => resolve(removed);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  }

  private open(): Promise<IDBDatabase> {
    if (!this.factory) return Promise.reject(unavailableError());
    if (!this.databasePromise) {
      const opening = new Promise<IDBDatabase>((resolve, reject) => {
        let request: IDBOpenDBRequest;
        try {
          request = this.factory!.open(DATABASE_NAME, DATABASE_VERSION);
        } catch (error) {
          reject(error);
          return;
        }
        request.onupgradeneeded = () => {
          const database = request.result;
          const objectStore = database.objectStoreNames.contains(OBJECT_STORE_NAME)
            ? request.transaction!.objectStore(OBJECT_STORE_NAME)
            : database.createObjectStore(OBJECT_STORE_NAME, { keyPath: ['userId', 'localDocumentId', 'revision'] });
          if (!objectStore.indexNames.contains(USER_INDEX_NAME)) {
            objectStore.createIndex(USER_INDEX_NAME, 'userId', { unique: false });
          }
        };
        request.onerror = () => reject(request.error ?? unavailableError());
        let blocked = false;
        request.onblocked = () => {
          blocked = true;
          reject(unavailableError());
        };
        request.onsuccess = () => {
          if (blocked) {
            request.result.close();
            return;
          }
          request.result.onversionchange = () => {
            request.result.close();
            this.databasePromise = undefined;
          };
          resolve(request.result);
        };
      });
      this.databasePromise = opening.catch((error: unknown) => {
        this.databasePromise = undefined;
        throw error;
      });
    }
    return this.databasePromise;
  }
}

function getDefaultIndexedDB(): IDBFactory | null {
  try {
    return typeof globalThis.indexedDB === 'undefined' ? null : globalThis.indexedDB;
  } catch {
    return null;
  }
}

function isValidSnapshotInput(value: unknown): value is RecoverySnapshotInput {
  if (typeof value !== 'object' || value === null) return false;
  const input = value as Partial<RecoverySnapshotInput>;
  return isNonEmptyString(input.localDocumentId) &&
    typeof input.title === 'string' &&
    isTiptapDocument(input.content) &&
    Number.isSafeInteger(input.revision) &&
    (input.revision as number) >= 0 &&
    (input.sourceDriveFileId === undefined || typeof input.sourceDriveFileId === 'string');
}

function isStoredSnapshot(value: unknown): value is RecoveryStoredSnapshot {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Partial<RecoveryStoredSnapshot>;
  return isNonEmptyString(record.userId) &&
    isNonEmptyString(record.localDocumentId) &&
    typeof record.title === 'string' &&
    isTiptapDocument(record.content) &&
    Number.isSafeInteger(record.revision) &&
    (record.revision as number) >= 0 &&
    Number.isFinite(record.updatedAt) &&
    (record.updatedAt as number) >= 0 &&
    record.schemaVersion === RECOVERY_SCHEMA_VERSION &&
    (record.sourceDriveFileId === undefined || typeof record.sourceDriveFileId === 'string');
}

function isTiptapDocument(value: unknown): value is JSONContent {
  if (typeof value !== 'object' || value === null) return false;
  const document = value as { type?: unknown; content?: unknown };
  return document.type === 'doc' && Array.isArray(document.content);
}

function makeStoredSnapshot(
  userId: string,
  input: RecoverySnapshotInput,
  updatedAt: number,
): RecoveryStoredSnapshot | undefined {
  try {
    const content = JSON.parse(JSON.stringify(input.content)) as JSONContent;
    const snapshot: RecoveryStoredSnapshot = {
      userId,
      localDocumentId: input.localDocumentId,
      title: input.title,
      content,
      revision: input.revision,
      updatedAt,
      schemaVersion: RECOVERY_SCHEMA_VERSION,
    };
    if (input.sourceDriveFileId !== undefined) snapshot.sourceDriveFileId = input.sourceDriveFileId;
    return snapshot;
  } catch {
    return undefined;
  }
}

function byteLength(record: RecoveryStoredSnapshot): number {
  return new TextEncoder().encode(JSON.stringify(record)).byteLength;
}

function toPublicSnapshot(record: RecoveryStoredSnapshot): RecoverySnapshot {
  const snapshot: RecoverySnapshot = {
    localDocumentId: record.localDocumentId,
    title: record.title,
    content: record.content,
    revision: record.revision,
    updatedAt: record.updatedAt,
    schemaVersion: record.schemaVersion,
  };
  if (record.sourceDriveFileId !== undefined) snapshot.sourceDriveFileId = record.sourceDriveFileId;
  return snapshot;
}

function recoverableKey(
  value: unknown,
  expectedUserId: string,
): { localDocumentId: string; revision: number } | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const record = value as Partial<RecoveryStoredSnapshot>;
  if (
    record.userId !== expectedUserId ||
    !isNonEmptyString(record.localDocumentId) ||
    !Number.isSafeInteger(record.revision) ||
    (record.revision as number) < 0
  ) return undefined;
  return { localDocumentId: record.localDocumentId, revision: record.revision as number };
}

function matchesKey(value: unknown, userId: string, localDocumentId: string, revision: number): boolean {
  const key = recoverableKey(value, userId);
  return key?.localDocumentId === localDocumentId && key.revision === revision;
}

function recoveryKey(userId: string, localDocumentId: string, revision: number): string {
  return JSON.stringify([userId, localDocumentId, revision]);
}

function isValidKey(userId: string, localDocumentId: string, revision: number): boolean {
  return isNonEmptyString(userId) &&
    isNonEmptyString(localDocumentId) &&
    Number.isSafeInteger(revision) &&
    revision >= 0;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isExpired(updatedAt: number, now: number, ttlMs: number): boolean {
  return now - updatedAt >= ttlMs;
}

function readNow(clock: () => number): number | undefined {
  try {
    const timestamp = clock();
    return Number.isFinite(timestamp) && timestamp >= 0 ? timestamp : undefined;
  } catch {
    return undefined;
  }
}

function reasonFor(error: unknown): RecoveryFailureReason {
  const namedError = error as { name?: unknown; code?: unknown };
  if (namedError?.name === 'QuotaExceededError' || namedError?.code === 22 || namedError?.code === 1014) {
    return 'quota';
  }
  if (
    error instanceof RecoveryUnavailableError ||
    namedError?.name === 'SecurityError' ||
    namedError?.name === 'InvalidStateError' ||
    namedError?.name === 'NotSupportedError'
  ) return 'unavailable';
  return 'storage';
}

function unavailableError(): Error {
  return new RecoveryUnavailableError('IndexedDB is unavailable');
}

class RecoveryUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RecoveryUnavailableError';
  }
}

function assertPositiveLimit(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) throw new RangeError(`${name} must be a positive number`);
}

function success<T>(value: T): RecoveryResult<T> {
  return { ok: true, value };
}

function failure<T = never>(reason: RecoveryFailureReason): RecoveryResult<T> {
  return { ok: false, reason };
}
