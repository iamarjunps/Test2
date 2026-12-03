import { Injectable } from '@angular/core';

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  mood: string;
  createdAt: string;
  isFavorite?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class Journal {

  private storageKey = 'journal_entries';

  constructor() {}

  // Get all journal entries
  getEntries(): JournalEntry[] {
    const data = localStorage.getItem(this.storageKey);

    return data ? JSON.parse(data) : [];
  }

  // Save a new journal entry
  addEntry(entry: Omit<JournalEntry, 'id' | 'createdAt'>) {

    const entries = this.getEntries();

    const newEntry: JournalEntry = {
      ...entry,
      id: Date.now().toString(),
      createdAt: new Date().toISOString()
    };

    entries.push(newEntry);

    localStorage.setItem(
      this.storageKey,
      JSON.stringify(entries)
    );

    return newEntry;
  }
  // Get a specific journal entry by ID
getEntryById(id: string): JournalEntry | undefined {
  const entries = this.getEntries();

  return entries.find(entry => entry.id === id);
}
updateEntry(
  id: string,
  changes: Partial<Pick<JournalEntry, 'title' | 'content' | 'mood'>>
) {
  const entries = this.getEntries();

  const index = entries.findIndex(entry => entry.id === id);

  if (index === -1) {
    return undefined;
  }

  entries[index] = {
    ...entries[index],
    ...changes
  };

  localStorage.setItem(
    this.storageKey,
    JSON.stringify(entries)
  );

  return entries[index];
}
deleteEntry(id: string) {

  const entries = this.getEntries();

  const updatedEntries = entries.filter(
    entry => entry.id !== id
  );

  localStorage.setItem(
    this.storageKey,
    JSON.stringify(updatedEntries)
  );

  return true;
}
toggleFavorite(id: string) {

  const entries = this.getEntries();

  const index = entries.findIndex(entry => entry.id === id);

  if (index === -1) {
    return false;
  }

  entries[index].isFavorite = !entries[index].isFavorite;

  localStorage.setItem(
    this.storageKey,
    JSON.stringify(entries)
  );

  return true;
}
}