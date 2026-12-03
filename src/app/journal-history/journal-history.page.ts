import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonChip,
  IonContent,
  IonDatetime,
  IonHeader,
  IonLabel,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular';

import type { MoodOption } from '../models/mood';
import { getMoodOption, MOOD_OPTIONS } from '../models/mood';
import type { JournalEntry } from '../services/journal';
import { Journal } from '../services/journal';

interface HighlightedDate {
  date: string;
  textColor: string;
  backgroundColor: string;
}

function toLocalDateString(isoDate: string): string {
  const date = new Date(isoDate);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

@Component({
  selector: 'app-journal-history',
  templateUrl: './journal-history.page.html',
  styleUrls: ['./journal-history.page.scss'],
  imports: [
    DatePipe,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonCard,
    IonCardContent,
    IonChip,
    IonLabel,
    IonBackButton,
    IonButtons,
    IonSearchbar,
    IonSelect,
    IonSelectOption,
    IonDatetime,
    IonButton,
  ],
})
export class JournalHistoryPage {
  private readonly journalService = inject(Journal);
  private readonly toastController = inject(ToastController);

  readonly moodOptions = MOOD_OPTIONS;
  readonly entries = this.journalService.entries;

  readonly selectedMood = signal('all');
  readonly searchText = signal('');
  readonly selectedDate = signal('');
  readonly showFavoritesOnly = signal(false);

  readonly hasActiveFilters = computed(
    () =>
      this.searchText().trim().length > 0 ||
      this.selectedMood() !== 'all' ||
      this.selectedDate().length > 0 ||
      this.showFavoritesOnly(),
  );

  readonly highlightedDates = computed<HighlightedDate[]>(() => {
    const uniqueDates = [...new Set(this.entries().map((entry) => toLocalDateString(entry.createdAt)))];
    return uniqueDates.map((date) => ({
      date,
      textColor: '#ffffff',
      backgroundColor: '#3880ff',
    }));
  });

  readonly filteredEntries = computed(() => {
    const query = this.searchText().trim().toLowerCase();
    const mood = this.selectedMood();
    const date = this.selectedDate();
    const favoritesOnly = this.showFavoritesOnly();

    return this.entries().filter((entry) => {
      const matchesFavorite = !favoritesOnly || entry.isFavorite === true;
      const matchesSearch =
        !query ||
        entry.title.toLowerCase().includes(query) ||
        entry.content.toLowerCase().includes(query) ||
        (entry.tags ?? []).some((tag) => tag.toLowerCase().includes(query));
      const matchesMood = mood === 'all' || entry.mood === mood;
      const matchesDate = !date || toLocalDateString(entry.createdAt) === date;

      return matchesSearch && matchesMood && matchesDate && matchesFavorite;
    });
  });

  readonly groupedEntries = computed(() => {
    const groups: Record<string, JournalEntry[]> = {};

    this.filteredEntries().forEach((entry) => {
      const date = new Date(entry.createdAt).toDateString();
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(entry);
    });

    return Object.keys(groups).map((date) => ({
      date,
      entries: groups[date],
    }));
  });

  getMoodDisplay(mood: string): MoodOption {
    return getMoodOption(mood);
  }

  searchEntries(event: CustomEvent<{ value?: string | null }>): void {
    this.searchText.set(event.detail.value ?? '');
  }

  filterByMood(event: CustomEvent<{ value?: string }>): void {
    this.selectedMood.set(event.detail.value ?? 'all');
  }

  toggleFavoritesFilter(): void {
    this.showFavoritesOnly.update((value) => !value);
  }

  clearDateFilter(): void {
    this.selectedDate.set('');
  }

  resetFilters(): void {
    this.searchText.set('');
    this.selectedMood.set('all');
    this.selectedDate.set('');
    this.showFavoritesOnly.set(false);
  }

  onCalendarDateChange(event: CustomEvent<{ value?: string | string[] | null }>): void {
    const rawValue = event.detail.value;
    const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
    this.selectedDate.set(value ? value.substring(0, 10) : '');
  }

  async exportJson(): Promise<void> {
    const dateStamp = toLocalDateString(new Date().toISOString());
    this.downloadFile(`moments-backup-${dateStamp}.json`, this.journalService.exportAsJson(), 'application/json');
    await this.presentToast('JSON backup downloaded.');
  }

  async exportMarkdown(): Promise<void> {
    const dateStamp = toLocalDateString(new Date().toISOString());
    this.downloadFile(`moments-journal-${dateStamp}.md`, this.journalService.exportAsMarkdown(), 'text/markdown');
    await this.presentToast('Markdown export downloaded.');
  }

  async onImportFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) {
      return;
    }

    try {
      const content = await file.text();
      const result = this.journalService.importFromJson(content);
      await this.presentToast(`Imported ${result.added} entries (${result.skipped} skipped).`);
    } catch {
      await this.presentToast('Could not import backup file. Please select a valid JSON backup.');
    } finally {
      if (input) {
        input.value = '';
      }
    }
  }

  private downloadFile(filename: string, content: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  private async presentToast(message: string): Promise<void> {
    const toast = await this.toastController.create({
      message,
      duration: 2200,
      position: 'bottom',
    });
    await toast.present();
  }
}
