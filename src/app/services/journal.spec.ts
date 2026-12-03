import { TestBed } from '@angular/core/testing';

import type { JournalEntry } from './journal';
import { Journal } from './journal';
import { JournalStorageService } from './journal-storage';

describe('Journal', () => {
  let service: Journal;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(Journal);
    await service.ensureInitialized();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
    expect(service.isLoaded()).toBe(true);
  });

  it('should recover safely when localStorage contains corrupted JSON', () => {
    localStorage.setItem('journal_entries', '{invalid-json');
    const storage = TestBed.inject(JournalStorageService);
    expect(storage.readLegacyEntries()).toEqual([]);
  });

  it('should add, retrieve, and sort entries newest-first via signals', () => {
    const older: JournalEntry = {
      id: 'old-1',
      title: 'Older entry',
      content: 'Yesterday',
      mood: 'calm',
      createdAt: '2026-01-01T10:00:00.000Z',
    };
    const newer: JournalEntry = {
      id: 'new-1',
      title: 'Newer entry',
      content: 'Today',
      mood: 'happy',
      createdAt: '2026-01-02T10:00:00.000Z',
    };

    service.addEntry(older);
    service.addEntry(newer);

    const entries = service.entries();
    expect(entries.map((entry) => entry.title)).toEqual(['Newer entry', 'Older entry']);
  });

  it('should generate unique IDs when adding entries back-to-back', () => {
    const first = service.addEntry({ title: 'First', content: 'Body 1', mood: 'happy' });
    const second = service.addEntry({ title: 'Second', content: 'Body 2', mood: 'calm' });

    expect(first.id).toBeTruthy();
    expect(second.id).toBeTruthy();
    expect(first.id).not.toBe(second.id);
    expect(service.entries().length).toBe(2);
  });

  it('should update an existing entry, set updatedAt, and preserve tags', () => {
    const created = service.addEntry({
      title: 'Original',
      content: 'Original text',
      mood: 'neutral',
      tags: ['work'],
      isFavorite: true,
    });

    const updated = service.updateEntry(created.id, {
      title: 'Updated Title',
      mood: 'happy',
      tags: ['work', 'gratitude'],
    });

    expect(updated?.title).toBe('Updated Title');
    expect(updated?.content).toBe('Original text');
    expect(updated?.mood).toBe('happy');
    expect(updated?.tags).toEqual(['work', 'gratitude']);
    expect(updated?.updatedAt).toBeTruthy();
    expect(updated?.isFavorite).toBe(true);
    expect(service.updateEntry('missing-id', { title: 'Nope' })).toBeUndefined();
  });

  it('should toggle favourite status and delete entries', () => {
    const entry = service.addEntry({ title: 'Fav test', content: 'Text', mood: 'calm' });

    expect(service.toggleFavorite(entry.id)).toBe(true);
    expect(service.getEntryById(entry.id)?.isFavorite).toBe(true);

    expect(service.toggleFavorite(entry.id)).toBe(true);
    expect(service.getEntryById(entry.id)?.isFavorite).toBe(false);
    expect(service.toggleFavorite('missing-id')).toBe(false);

    expect(service.deleteEntry(entry.id)).toBe(true);
    expect(service.deleteEntry(entry.id)).toBe(false);
    expect(service.getEntryById(entry.id)).toBeUndefined();
  });

  it('should export JSON and Markdown and import backups without duplicating IDs', () => {
    const first = service.addEntry({
      title: 'Morning Reflection',
      content: 'Peaceful start to the day.',
      mood: 'calm',
      tags: ['morning'],
      isFavorite: true,
    });

    const json = service.exportAsJson();
    const markdown = service.exportAsMarkdown();

    expect(markdown).toContain('## Morning Reflection');
    expect(markdown).toContain('#morning');

    const duplicateResult = service.importFromJson(json);
    expect(duplicateResult).toEqual({ added: 0, skipped: 1 });

    const newBackup = JSON.stringify({
      version: 1,
      exportedAt: new Date().toISOString(),
      entries: [
        first,
        {
          id: 'imported-2',
          title: 'Imported Entry',
          content: 'Restored from backup.',
          mood: 'happy',
          createdAt: '2026-02-01T12:00:00.000Z',
        },
        {
          title: '',
          content: 'Missing title should be skipped',
        },
      ],
    });

    const importResult = service.importFromJson(newBackup);
    expect(importResult).toEqual({ added: 1, skipped: 2 });
    expect(service.getEntryById('imported-2')?.title).toBe('Imported Entry');
  });
});
