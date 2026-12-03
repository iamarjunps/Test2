import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Journal } from '../services/journal';

import { JournalStatsPage } from './journal-stats.page';

describe('JournalStatsPage', () => {
  let component: JournalStatsPage;
  let fixture: ComponentFixture<JournalStatsPage>;
  let journalService: Journal;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [JournalStatsPage],
      providers: [provideRouter([])],
    }).compileComponents();

    journalService = TestBed.inject(Journal);
    await journalService.ensureInitialized();
    fixture = TestBed.createComponent(JournalStatsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show empty defaults when there are no entries', () => {
    expect(component.totalEntries()).toBe(0);
    expect(component.mostCommonMood()).toBe('N/A');
    expect(component.mostCommonMoodEmoji()).toBe('📊');
    expect(component.entriesThisWeek()).toBe(0);
  });

  it('should reactively compute total entries, most common mood, and weekly count', () => {
    journalService.addEntry({ title: 'One', content: 'A', mood: 'calm' });
    journalService.addEntry({ title: 'Two', content: 'B', mood: 'calm' });
    journalService.addEntry({ title: 'Three', content: 'C', mood: 'happy' });

    expect(component.mostCommonMood).toBeTruthy();
    expect(component.totalEntries()).toBe(3);
    expect(component.mostCommonMood()).toBe('Calm');
    expect(component.mostCommonMoodEmoji()).toBe('😌');
    expect(component.entriesThisWeek()).toBe(3);
  });

  it('should compute current and longest writing streaks', () => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const twoDaysAgo = new Date(today);
    twoDaysAgo.setDate(today.getDate() - 2);

    journalService.addEntry({
      title: 'Day 1',
      content: 'A',
      mood: 'happy',
      createdAt: twoDaysAgo.toISOString(),
    });
    journalService.addEntry({
      title: 'Day 2',
      content: 'B',
      mood: 'calm',
      createdAt: yesterday.toISOString(),
    });
    journalService.addEntry({
      title: 'Day 3',
      content: 'C',
      mood: 'happy',
      createdAt: today.toISOString(),
    });

    expect(component.currentStreak()).toBe(3);
    expect(component.longestStreak()).toBe(3);
  });
});
