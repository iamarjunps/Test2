import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { ToastController } from '@ionic/angular';

import { Journal } from '../services/journal';

import { JournalEntryPage } from './journal-entry.page';

describe('JournalEntryPage', () => {
  let component: JournalEntryPage;
  let fixture: ComponentFixture<JournalEntryPage>;
  let journalService: Journal;
  let paramId: string | null = null;

  beforeEach(async () => {
    localStorage.clear();
    paramId = null;

    const toastSpy = {
      create: async () => ({ present: async () => undefined }),
    };

    await TestBed.configureTestingModule({
      imports: [JournalEntryPage],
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
        { provide: ToastController, useValue: toastSpy },
      ],
    }).compileComponents();

    journalService = TestBed.inject(Journal);
    await journalService.ensureInitialized();
    fixture = TestBed.createComponent(JournalEntryPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should reset form when entering create mode after edit mode', () => {
    const existing = journalService.addEntry({
      title: 'Saved Title',
      content: 'Saved Content',
      mood: 'happy',
      tags: ['morning', 'focus'],
    });

    paramId = existing.id;
    component.ionViewWillEnter();
    expect(component.isEditing).toBe(true);
    expect(component.journalForm.value.title).toBe('Saved Title');
    expect(component.parsedTags).toEqual(['morning', 'focus']);

    paramId = null;
    component.ionViewWillEnter();
    expect(component.isEditing).toBe(false);
    expect(component.journalForm.value.title).toBe('');
    expect(component.journalForm.value.content).toBe('');
    expect(component.journalForm.value.mood).toBe('neutral');
    expect(component.journalForm.value.tagsInput).toBe('');
  });

  it('should not save whitespace-only entries', async () => {
    component.journalForm.patchValue({
      title: '   ',
      content: '   ',
      mood: 'calm',
    });

    await component.saveEntry();

    expect(journalService.entries().length).toBe(0);
    expect(component.journalForm.touched).toBe(true);
  });

  it('should save a valid new entry with normalized tags and navigate home', async () => {
    const router = TestBed.inject(Router);
    let navigatedTo: unknown = null;
    router.navigate = (async (commands: unknown) => {
      navigatedTo = commands;
      return true;
    }) as typeof router.navigate;

    component.journalForm.patchValue({
      title: '  Good Day  ',
      content: '  Walked in the park.  ',
      mood: 'happy',
      tagsInput: ' #Gratitude, walk, gratitude ',
    });

    await component.saveEntry();

    const entries = journalService.entries();
    expect(entries.length).toBe(1);
    expect(entries[0].title).toBe('Good Day');
    expect(entries[0].content).toBe('Walked in the park.');
    expect(entries[0].tags).toEqual(['gratitude', 'walk']);
    expect(navigatedTo).toEqual(['/home']);
  });

  it('should compute word and character counts and restore/discard drafts', () => {
    component.journalForm.patchValue({
      title: 'Draft Title',
      content: 'One two three',
    });
    component.journalForm.markAsDirty();
    component.journalForm.updateValueAndValidity();

    expect(component.wordCount).toBe(3);
    expect(component.charCount).toBe(13);

    component.ionViewWillEnter();
    expect(component.hasRestoredDraft).toBe(true);
    expect(component.journalForm.value.title).toBe('Draft Title');

    component.discardDraft();
    expect(component.hasRestoredDraft).toBe(false);
    expect(component.journalForm.value.title).toBe('');
  });

  it('should cycle writing prompts and apply them to empty titles', () => {
    const initialPrompt = component.currentPrompt;
    component.nextPrompt();
    expect(component.currentPrompt).not.toBe(initialPrompt);

    component.usePrompt();
    expect(component.journalForm.value.title).toBe(component.currentPrompt);
  });
});
