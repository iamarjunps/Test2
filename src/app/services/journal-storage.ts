import { Injectable } from '@angular/core';

export interface StoredJournalEntry {
  id: string;
  title: string;
  content: string;
  mood: string;
  createdAt: string;
  updatedAt?: string;
  tags?: string[];
  isFavorite?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class JournalStorageService {
  private readonly dbName = 'moments_journal_db';
  private readonly dbVersion = 1;
  private readonly storeName = 'entries';
  private readonly legacyStorageKey = 'journal_entries';
  private readonly migrationFlagKey = 'journal_entries_migrated_v1';

  private dbPromise: Promise<IDBDatabase | null> | null = null;

  private get hasIndexedDb(): boolean {
    return typeof indexedDB !== 'undefined';
  }

  async loadAll(): Promise<StoredJournalEntry[]> {
    const db = await this.getDatabase();
    if (!db) {
      return this.readLegacyEntries();
    }

    await this.migrateFromLegacyIfNeeded(db);
    return this.getAllFromDb(db);
  }

  async putEntry(entry: StoredJournalEntry): Promise<void> {
    const db = await this.getDatabase();
    if (!db) {
      const entries = this.readLegacyEntries();
      const index = entries.findIndex((item) => item.id === entry.id);
      if (index === -1) {
        entries.push(entry);
      } else {
        entries[index] = entry;
      }
      this.writeLegacyEntries(entries);
      return;
    }

    await this.runTransaction(db, 'readwrite', (store) => store.put(entry));
  }

  async deleteEntry(id: string): Promise<void> {
    const db = await this.getDatabase();
    if (!db) {
      const updated = this.readLegacyEntries().filter((entry) => entry.id !== id);
      this.writeLegacyEntries(updated);
      return;
    }

    await this.runTransaction(db, 'readwrite', (store) => store.delete(id));
  }

  readLegacyEntries(): StoredJournalEntry[] {
    try {
      const data = localStorage.getItem(this.legacyStorageKey);
      if (!data) {
        return [];
      }

      const parsed: unknown = JSON.parse(data);
      return Array.isArray(parsed) ? (parsed as StoredJournalEntry[]) : [];
    } catch {
      return [];
    }
  }

  private writeLegacyEntries(entries: StoredJournalEntry[]): void {
    try {
      localStorage.setItem(this.legacyStorageKey, JSON.stringify(entries));
    } catch {
      // Ignore storage quota errors in fallback mode
    }
  }

  private getDatabase(): Promise<IDBDatabase | null> {
    if (!this.hasIndexedDb) {
      return Promise.resolve(null);
    }

    if (this.dbPromise) {
      return this.dbPromise;
    }

    this.dbPromise = new Promise<IDBDatabase | null>((resolve) => {
      try {
        const request = indexedDB.open(this.dbName, this.dbVersion);

        request.onupgradeneeded = () => {
          const database = request.result;
          if (!database.objectStoreNames.contains(this.storeName)) {
            database.createObjectStore(this.storeName, { keyPath: 'id' });
          }
        };

        request.onsuccess = () => {
          resolve(request.result);
        };

        request.onerror = () => {
          this.dbPromise = null;
          resolve(null);
        };
      } catch {
        this.dbPromise = null;
        resolve(null);
      }
    });

    return this.dbPromise;
  }

  private async migrateFromLegacyIfNeeded(db: IDBDatabase): Promise<void> {
    try {
      if (localStorage.getItem(this.migrationFlagKey) === 'true') {
        return;
      }

      const legacyEntries = this.readLegacyEntries();
      if (legacyEntries.length > 0) {
        const existingEntries = await this.getAllFromDb(db);
        const existingIds = new Set(existingEntries.map((entry) => entry.id));

        for (const entry of legacyEntries) {
          if (!existingIds.has(entry.id)) {
            await this.runTransaction(db, 'readwrite', (store) => store.put(entry));
          }
        }
      }

      localStorage.setItem(this.migrationFlagKey, 'true');
    } catch {
      // Leave migration flag unset so it can retry on next launch
    }
  }

  private getAllFromDb(db: IDBDatabase): Promise<StoredJournalEntry[]> {
    return new Promise<StoredJournalEntry[]>((resolve) => {
      try {
        const transaction = db.transaction(this.storeName, 'readonly');
        const store = transaction.objectStore(this.storeName);
        const request = store.getAll();

        request.onsuccess = () => {
          const result = request.result as StoredJournalEntry[] | undefined;
          resolve(Array.isArray(result) ? result : []);
        };

        request.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }

  private runTransaction(
    db: IDBDatabase,
    mode: IDBTransactionMode,
    operation: (store: IDBObjectStore) => IDBRequest,
  ): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(this.storeName, mode);
      const store = transaction.objectStore(this.storeName);
      operation(store);

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error('IndexedDB transaction failed'));
    });
  }
}
