import { computed, inject, Injectable, signal } from '@angular/core';

import { getMoodOption } from '../models/mood';

import { JournalStorageService } from './journal-storage';

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  mood: string;
  createdAt: string;
  updatedAt?: string;
  tags?: string[];
  isFavorite?: boolean;
}

export interface JournalBackup {
  version: number;
  exportedAt: string;
  entries: JournalEntry[];
}

export interface ImportResult {
  added: number;
  skipped: number;
}

@Injectable({
  providedIn: 'root',
})
export class Journal {
  private readonly storage = inject(JournalStorageService);
  private readonly entriesSignal = signal<JournalEntry[]>(this.storage.readLegacyEntries());
  private readonly loadedSignal = signal(false);
  private hasPendingMutations = false;
  private initPromise: Promise<void> | null = null;

  readonly entries = computed(() =>
    [...this.entriesSignal()].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
  );
  readonly isLoaded = this.loadedSignal.asReadonly();

  constructor() {
    void this.ensureInitialized();
  }

  ensureInitialized(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = this.storage
        .loadAll()
        .then((storedEntries) => {
          if (!this.hasPendingMutations) {
            this.entriesSignal.set(storedEntries);
          }
          this.loadedSignal.set(true);
        })
        .catch(() => {
          this.loadedSignal.set(true);
        });
    }

    return this.initPromise;
  }

  private generateId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }

  // Get all journal entries sorted newest-first
  getEntries(): JournalEntry[] {
    return this.entries();
  }

  // Save a new journal entry
  addEntry(entry: Omit<JournalEntry, 'id' | 'createdAt'> & { createdAt?: string }): JournalEntry {
    const newEntry: JournalEntry = {
      ...entry,
      id: this.generateId(),
      createdAt: entry.createdAt ?? new Date().toISOString(),
    };

    this.hasPendingMutations = true;
    this.entriesSignal.update((entries) => [...entries, newEntry]);
    void this.ensureInitialized().then(() => this.storage.putEntry(newEntry));

    return newEntry;
  }

  // Get a specific journal entry by ID
  getEntryById(id: string): JournalEntry | undefined {
    return this.entriesSignal().find((entry) => entry.id === id);
  }

  updateEntry(
    id: string,
    changes: Partial<Pick<JournalEntry, 'title' | 'content' | 'mood' | 'tags' | 'createdAt'>>,
  ): JournalEntry | undefined {
    const existing = this.getEntryById(id);
    if (!existing) {
      return undefined;
    }

    const updatedEntry: JournalEntry = {
      ...existing,
      ...changes,
      updatedAt: new Date().toISOString(),
    };

    this.hasPendingMutations = true;
    this.entriesSignal.update((entries) => entries.map((entry) => (entry.id === id ? updatedEntry : entry)));
    void this.ensureInitialized().then(() => this.storage.putEntry(updatedEntry));

    return updatedEntry;
  }

  deleteEntry(id: string): boolean {
    if (!this.getEntryById(id)) {
      return false;
    }

    this.hasPendingMutations = true;
    this.entriesSignal.update((entries) => entries.filter((entry) => entry.id !== id));
    void this.ensureInitialized().then(() => this.storage.deleteEntry(id));

    return true;
  }

  toggleFavorite(id: string): boolean {
    const existing = this.getEntryById(id);
    if (!existing) {
      return false;
    }

    const updatedEntry: JournalEntry = {
      ...existing,
      isFavorite: !existing.isFavorite,
      updatedAt: new Date().toISOString(),
    };

    this.hasPendingMutations = true;
    this.entriesSignal.update((entries) => entries.map((entry) => (entry.id === id ? updatedEntry : entry)));
    void this.ensureInitialized().then(() => this.storage.putEntry(updatedEntry));

    return true;
  }

  exportAsJson(): string {
    const backup: JournalBackup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      entries: this.entries(),
    };
    return JSON.stringify(backup, null, 2);
  }

  exportAsMarkdown(): string {
    const entries = this.entries();
    if (entries.length === 0) {
      return '# Moments Journal\n\nNo entries yet.\n';
    }

    const sections = entries.map((entry) => {
      const mood = getMoodOption(entry.mood);
      const dateLabel = new Date(entry.createdAt).toLocaleString();
      const favLabel = entry.isFavorite ? ' · ★ Favourite' : '';
      const tagsLine = entry.tags?.length ? `\nTags: ${entry.tags.map((t) => `#${t}`).join(' ')}` : '';
      return `## ${entry.title}\n\n*${dateLabel} · ${mood.emoji} ${mood.label}${favLabel}*${tagsLine}\n\n${entry.content}`;
    });

    return `# Moments Journal\n\n${sections.join('\n\n---\n\n')}\n`;
  }

  importFromJson(rawJson: string): ImportResult {
    const parsed: unknown = JSON.parse(rawJson);
    const rawEntries: unknown = Array.isArray(parsed)
      ? parsed
      : typeof parsed === 'object' && parsed !== null && 'entries' in parsed
        ? (parsed as { entries: unknown }).entries
        : null;

    if (!Array.isArray(rawEntries)) {
      throw new Error('Invalid backup format.');
    }

    const existingIds = new Set(this.entriesSignal().map((entry) => entry.id));
    const toAdd: JournalEntry[] = [];
    let skipped = 0;

    for (const item of rawEntries) {
      if (typeof item !== 'object' || item === null) {
        skipped++;
        continue;
      }

      const candidate = item as Partial<JournalEntry>;
      if (
        typeof candidate.title !== 'string' ||
        typeof candidate.content !== 'string' ||
        !candidate.title.trim() ||
        !candidate.content.trim()
      ) {
        skipped++;
        continue;
      }

      const id = typeof candidate.id === 'string' && candidate.id.trim() ? candidate.id : this.generateId();
      if (existingIds.has(id)) {
        skipped++;
        continue;
      }

      existingIds.add(id);
      const normalizedEntry: JournalEntry = {
        id,
        title: candidate.title.trim(),
        content: candidate.content.trim(),
        mood: typeof candidate.mood === 'string' && candidate.mood ? candidate.mood : 'neutral',
        createdAt:
          typeof candidate.createdAt === 'string' && !Number.isNaN(Date.parse(candidate.createdAt))
            ? candidate.createdAt
            : new Date().toISOString(),
        ...(typeof candidate.updatedAt === 'string' ? { updatedAt: candidate.updatedAt } : {}),
        ...(Array.isArray(candidate.tags)
          ? { tags: candidate.tags.filter((tag): tag is string => typeof tag === 'string' && tag.trim().length > 0) }
          : {}),
        ...(typeof candidate.isFavorite === 'boolean' ? { isFavorite: candidate.isFavorite } : {}),
      };

      toAdd.push(normalizedEntry);
    }

    if (toAdd.length > 0) {
      this.hasPendingMutations = true;
      this.entriesSignal.update((entries) => [...entries, ...toAdd]);
      void this.ensureInitialized().then(async () => {
        for (const entry of toAdd) {
          await this.storage.putEntry(entry);
        }
      });
    }

    return { added: toAdd.length, skipped };
  }
}
