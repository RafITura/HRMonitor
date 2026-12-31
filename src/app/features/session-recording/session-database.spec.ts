import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { IDBFactory } from 'fake-indexeddb';
import { INDEXED_DB } from '../../shared/browser-tokens';
import { SessionUpdate } from './recorded-session';
import { SessionDatabase } from './session-database';

function update(id: string, startedAtMs: number, index = 0): SessionUpdate {
  return {
    session: {
      id,
      startedAtMs,
      endedAtMs: null,
      lastSavedAtMs: startedAtMs,
      averageBeatsPerMinute: null,
      hasEcg: false,
    },
    chunk: { sessionId: id, index, heartRate: [], ecg: [], events: [] },
  };
}

function setUp(indexedDb: unknown): SessionDatabase {
  TestBed.configureTestingModule({ providers: [{ provide: INDEXED_DB, useValue: indexedDb }] });
  return TestBed.inject(SessionDatabase);
}

describe('SessionDatabase', () => {
  it('lists the newest session first', async () => {
    const database = setUp(new IDBFactory());
    await database.save(update('old', 1));
    await database.save(update('new', 2));
    expect((await database.list()).map((session) => session.id)).toEqual(['new', 'old']);
  });

  it('reads chunks in order', async () => {
    const database = setUp(new IDBFactory());
    for (const index of [10, 2, 0]) {
      await database.save(update('a', 1, index));
    }
    expect((await database.readChunks('a')).map((chunk) => chunk.index)).toEqual([0, 2, 10]);
  });

  it('deletes only the chosen session with all its data', async () => {
    const database = setUp(new IDBFactory());
    await database.save(update('a', 1, 0));
    await database.save(update('a', 1, 1));
    await database.save(update('b', 2));
    await database.delete('a');
    expect((await database.list()).map((session) => session.id)).toEqual(['b']);
    expect(await database.readChunks('a')).toEqual([]);
    expect(await database.readChunks('b')).toHaveLength(1);
  });

  it('reports a browser without IndexedDB', async () => {
    await expect(setUp(undefined).list()).rejects.toThrow('not available');
  });
});
