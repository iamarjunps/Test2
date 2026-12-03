import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { Journal } from '../services/journal';

import { JournalDetailPage } from './journal-detail.page';

describe('JournalDetailPage', () => {
  let component: JournalDetailPage;
  let fixture: ComponentFixture<JournalDetailPage>;
  let journalService: Journal;
  let paramId: string | null = null;

  beforeEach(async () => {
    localStorage.clear();
    paramId = null;

    await TestBed.configureTestingModule({
      imports: [JournalDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              get paramMap() {
                return convertToParamMap(paramId ? { id: paramId } : {});
              },
            },
          },
        },
      ],
    }).compileComponents();

    journalService = TestBed.inject(Journal);
    await journalService.ensureInitialized();
    fixture = TestBed.createComponent(JournalDetailPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should reactively load entry by ID and toggle favourite state', () => {
    const created = journalService.addEntry({
      title: 'Detail Entry',
      content: 'Full details here',
      mood: 'calm',
    });

    paramId = created.id;
    component.ionViewWillEnter();
    expect(component.entry()?.id).toBe(created.id);

    component.toggleFavorite();
    expect(component.entry()?.isFavorite).toBe(true);
  });
});
