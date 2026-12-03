import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonCard,
  IonCardContent,
  IonBackButton,
  IonButtons,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonDatetime,
  IonButton
} from '@ionic/angular';

import { Journal, JournalEntry } from '../services/journal';

@Component({
  selector: 'app-journal-history',
  templateUrl: './journal-history.page.html',
  styleUrls: ['./journal-history.page.scss'],
  imports: [
    CommonModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonCard,
    IonCardContent,
    IonBackButton,
    IonButtons,
    IonSearchbar,
    IonSelect,
    IonSelectOption,
    IonDatetime,
    IonButton
  ]
})
export class JournalHistoryPage {

  entries: JournalEntry[] = [];
  filteredEntries: JournalEntry[] = [];
  groupedEntries: { date: string; entries: JournalEntry[] }[] = [];
  selectedMood: string = 'all';
  searchText: string = '';
  highlightedDates: any[] = [];
  selectedDate: string = '';
  showFavoritesOnly = false;

  constructor(
    private journalService: Journal,
    private cdr: ChangeDetectorRef
  ) {}

 ionViewWillEnter() {
  this.entries = this.journalService.getEntries();
  this.filteredEntries = this.entries;

  this.loadHighlightedDates();

  this.groupEntriesByDate();
  this.cdr.detectChanges();
}
  groupEntriesByDate() {

  const groups: { [key: string]: JournalEntry[] } = {};

  this.filteredEntries.forEach(entry => {

    const date = new Date(entry.createdAt).toDateString();

    if (!groups[date]) {
      groups[date] = [];
    }

    groups[date].push(entry);

  });

  this.groupedEntries = Object.keys(groups).map(date => ({
    date,
    entries: groups[date]
  }));

}
searchEntries(event: any) {
  this.searchText = event.target.value || '';
  this.applyFilters();
}
filterByMood(event: any) {
  this.selectedMood = event.detail.value;
  this.applyFilters();
}
applyFilters() {
  const searchText = this.searchText.toLowerCase();

  this.filteredEntries = this.entries.filter(entry => {
const matchesFavorite =
  !this.showFavoritesOnly || entry.isFavorite === true;
    const matchesSearch =
      entry.title.toLowerCase().includes(searchText) ||
      entry.content.toLowerCase().includes(searchText);

    const matchesMood =
      this.selectedMood === 'all' ||
      entry.mood === this.selectedMood;

    const entryDate = new Date(entry.createdAt);
    const localDate =
      `${entryDate.getFullYear()}-${String(entryDate.getMonth() + 1).padStart(2, '0')}-${String(entryDate.getDate()).padStart(2, '0')}`;

    const matchesDate =
      !this.selectedDate || localDate === this.selectedDate;

    return matchesSearch && matchesMood && matchesDate && matchesFavorite;
  });

  this.groupEntriesByDate();
}

loadHighlightedDates() {

  const uniqueDates = [
    ...new Set(
      this.entries.map(entry => {
        const date = new Date(entry.createdAt);

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
      })
    )
  ];

  this.highlightedDates = uniqueDates.map(date => ({
    date: date,
    textColor: '#ffffff',
    backgroundColor: '#3880ff'
  }));

}
onCalendarDateChange(event: any) {
  const value = event.detail.value;

  this.selectedDate = value ? value.substring(0, 10) : '';

  this.applyFilters();
}
}