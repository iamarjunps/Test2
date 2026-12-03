import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Journal } from '../services/journal';

import { JournalHistoryPage } from './journal-history.page';

describe('JournalHistoryPage', () => {
  let component: JournalHistoryPage;
  let fixture: ComponentFixture<JournalHistoryPage>;
  let journalService: Journal;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [JournalHistoryPage],
      providers: [provideRouter([])],
    }).compileComponents();

    journalService = TestBed.inject(Journal);
    await journalService.ensureInitialized();
    fixture = TestBed.createComponent(JournalHistoryPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should filter entries reactively by search, tags, mood, favourites, and clear date', () => {
    const happyEntry = journalService.addEntry({
      title: 'Morning Walk',
      content: 'Sunny outside',
      mood: 'happy',
      tags: ['outdoors'],
    });
    journalService.addEntry({
      title: 'Quiet Evening',
      content: 'Reading a book',
      mood: 'calm',
      tags: ['reading'],
    });
    journalService.toggleFavorite(happyEntry.id);

    expect(component.filteredEntries().length).toBe(2);

    component.searchText.set('outdoors');
    expect(component.filteredEntries().length).toBe(1);
    expect(component.filteredEntries()[0].id).toBe(happyEntry.id);

    component.selectedMood.set('calm');
    expect(component.filteredEntries().length).toBe(0);

    component.resetFilters();
    expect(component.filteredEntries().length).toBe(2);

    component.toggleFavoritesFilter();
    expect(component.filteredEntries().length).toBe(1);
    expect(component.filteredEntries()[0].id).toBe(happyEntry.id);

    component.selectedDate.set('2099-01-01');
    expect(component.filteredEntries().length).toBe(0);

    component.clearDateFilter();
    expect(component.selectedDate()).toBe('');
    expect(component.filteredEntries().length).toBe(1);
  });
});
