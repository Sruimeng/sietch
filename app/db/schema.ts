import type { Chronicle, Session, Setting } from '@/types';
import Dexie, { type EntityTable } from 'dexie';

class InfiniteDungeonDB extends Dexie {
  sessions!: EntityTable<Session, 'id'>;
  chronicles!: EntityTable<Chronicle, 'id'>;
  settings!: EntityTable<Setting, 'key'>;

  constructor() {
    super('DungeonDB');

    this.version(1).stores({
      sessions: 'id, created_at, updated_at, status',
      chronicles: 'id, session_id, timestamp',
      settings: 'key',
    });
  }
}

export const db = new InfiniteDungeonDB();
