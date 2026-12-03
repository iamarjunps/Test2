import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Journal } from '../services/journal';

import { HomePage } from './home.page';

describe('HomePage', () => {
  let component: HomePage;
  let fixture: ComponentFixture<HomePage>;
  let journalService: Journal;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [provideRouter([])],
    }).compileComponents();

    journalService = TestBed.inject(Journal);
    await journalService.ensureInitialized();
    fixture = TestBed.createComponent(HomePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should reactively limit recentEntries to maxRecentEntries', () => {
    for (let i = 1; i <= 7; i++) {
      journalService.addEntry({
        title: `Entry ${i}`,
        content: `Content ${i}`,
        mood: 'happy',
      });
    }

    expect(component.entries().length).toBe(7);
    expect(component.recentEntries().length).toBe(component.maxRecentEntries);
  });
});
