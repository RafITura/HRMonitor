import { DOCUMENT, Injectable, inject } from '@angular/core';
import { INDEXED_DB } from '../../shared/browser-tokens';
import { RecordedSession, SessionChunk, SessionUpdate } from './recorded-session';

const DATABASE_NAME = 'hrmonitor';
const DATABASE_VERSION = 1;
const SESSIONS = 'sessions';
const CHUNKS = 'session-chunks';

/** Keeps recorded sessions in this browser. */
@Injectable({ providedIn: 'root' })
export class SessionDatabase {
  private readonly indexedDb = inject(INDEXED_DB);
  private readonly storage = inject(DOCUMENT).defaultView?.navigator.storage;
  private opening: Promise<IDBDatabase> | null = null;

  /** Asks the browser not to delete the data when it runs low on space. It may refuse. */
  async requestPersistence(): Promise<void> {
    try {
      await this.storage?.persist();
    } catch (error) {
      console.warn('Persistent storage could not be requested', error);
    }
  }

  /** Saves the summary and the new data together, so they never disagree. */
  async save({ session, chunk }: SessionUpdate): Promise<void> {
    const transaction = await this.transaction('readwrite');
    transaction.objectStore(SESSIONS).put(session);
    transaction.objectStore(CHUNKS).put(chunk);
    await completed(transaction);
  }

  /** Newest first. */
  async list(): Promise<RecordedSession[]> {
    const transaction = await this.transaction('readonly');
    const request: IDBRequest<RecordedSession[]> = transaction.objectStore(SESSIONS).getAll();
    await completed(transaction);
    return request.result.sort((a, b) => b.startedAtMs - a.startedAtMs);
  }

  /** Oldest first. */
  async readChunks(sessionId: string): Promise<SessionChunk[]> {
    const transaction = await this.transaction('readonly');
    const request: IDBRequest<SessionChunk[]> = transaction
      .objectStore(CHUNKS)
      .getAll(chunksOf(sessionId));
    await completed(transaction);
    return request.result;
  }

  async delete(sessionId: string): Promise<void> {
    const transaction = await this.transaction('readwrite');
    transaction.objectStore(SESSIONS).delete(sessionId);
    transaction.objectStore(CHUNKS).delete(chunksOf(sessionId));
    await completed(transaction);
  }

  private async transaction(mode: IDBTransactionMode): Promise<IDBTransaction> {
    this.opening ??= this.open();
    try {
      return (await this.opening).transaction([SESSIONS, CHUNKS], mode);
    } catch (error) {
      this.opening = null; // Lets the next call try again.
      throw error;
    }
  }

  private open(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      if (!this.indexedDb) {
        reject(new Error('IndexedDB is not available'));
        return;
      }
      const request = this.indexedDb.open(DATABASE_NAME, DATABASE_VERSION);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(SESSIONS, { keyPath: 'id' });
        request.result.createObjectStore(CHUNKS, { keyPath: ['sessionId', 'index'] });
      };
      request.onsuccess = () => {
        const database = request.result;
        // Another tab with a newer version of the app needs this connection closed.
        database.onversionchange = () => {
          database.close();
          this.opening = null;
        };
        database.onclose = () => (this.opening = null);
        resolve(database);
      };
      request.onerror = () => reject(request.error);
    });
  }
}

function chunksOf(sessionId: string): IDBKeyRange {
  return IDBKeyRange.bound([sessionId, 0], [sessionId, Infinity]);
}

function completed(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
}
