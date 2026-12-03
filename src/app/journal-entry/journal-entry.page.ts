import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { AbstractControl, ValidationErrors } from '@angular/forms';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonChip,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonNote,
  IonTextarea,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular';

import { getMoodOption, MOOD_OPTIONS } from '../models/mood';
import { getDailyPrompt, WRITING_PROMPTS } from '../models/prompts';
import { Journal } from '../services/journal';

interface JournalDraft {
  title: string;
  content: string;
  mood: string;
  entryDate: string;
  tagsInput: string;
}

function nonWhitespaceValidator(control: AbstractControl): ValidationErrors | null {
  const value = typeof control.value === 'string' ? control.value : '';
  return value.trim().length > 0 ? null : { whitespace: true };
}

function toLocalDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseTags(rawTags: string): string[] {
  const normalized = rawTags
    .split(',')
    .map((tag) => tag.trim().toLowerCase().replace(/^#+/, ''))
    .filter((tag) => tag.length > 0);
  return [...new Set(normalized)];
}

@Component({
  selector: 'app-journal-entry',
  templateUrl: './journal-entry.page.html',
  styleUrls: ['./journal-entry.page.scss'],
  imports: [
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonItem,
    IonInput,
    IonTextarea,
    IonButton,
    IonBackButton,
    IonButtons,
    IonNote,
    IonChip,
    IonLabel,
    IonCard,
    IonCardContent,
  ],
})
export class JournalEntryPage {
  private readonly journalService = inject(Journal);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toastController = inject(ToastController);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly draftStorageKey = 'journal_entry_draft_v1';

  readonly moodOptions = MOOD_OPTIONS;
  isEditing = false;
  entryId: string | null = null;
  hasRestoredDraft = false;
  currentPrompt = getDailyPrompt();

  journalForm = new FormGroup({
    title: new FormControl('', [Validators.required, nonWhitespaceValidator]),
    content: new FormControl('', [Validators.required, nonWhitespaceValidator]),
    mood: new FormControl('neutral'),
    entryDate: new FormControl(toLocalDateInput(new Date())),
    tagsInput: new FormControl(''),
  });

  constructor() {
    this.journalForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (!this.isEditing && this.journalForm.dirty) {
        this.saveDraft();
      }
    });
  }

  get selectedMoodLabel(): string {
    return getMoodOption(this.journalForm.value.mood ?? undefined).label;
  }

  get parsedTags(): string[] {
    return parseTags(this.journalForm.value.tagsInput ?? '');
  }

  get charCount(): number {
    return (this.journalForm.value.content ?? '').length;
  }

  get wordCount(): number {
    const trimmed = (this.journalForm.value.content ?? '').trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }

  selectMood(mood: string): void {
    this.journalForm.patchValue({ mood });
    this.journalForm.markAsDirty();
  }

  nextPrompt(): void {
    const currentIndex = WRITING_PROMPTS.indexOf(this.currentPrompt);
    const nextIndex = (currentIndex + 1) % WRITING_PROMPTS.length;
    this.currentPrompt = WRITING_PROMPTS[nextIndex];
  }

  usePrompt(): void {
    const currentTitle = (this.journalForm.value.title ?? '').trim();
    if (!currentTitle) {
      this.journalForm.patchValue({ title: this.currentPrompt });
      this.journalForm.markAsDirty();
    } else {
      const currentContent = this.journalForm.value.content ?? '';
      const prefix = currentContent.trim() ? `${currentContent.trimEnd()}\n\n` : '';
      this.journalForm.patchValue({ content: `${prefix}${this.currentPrompt}\n` });
      this.journalForm.markAsDirty();
    }
  }

  discardDraft(): void {
    this.clearDraft();
    this.hasRestoredDraft = false;
    this.journalForm.reset({
      title: '',
      content: '',
      mood: 'neutral',
      entryDate: toLocalDateInput(new Date()),
      tagsInput: '',
    });
  }

  async saveEntry(): Promise<void> {
    if (this.journalForm.invalid) {
      this.journalForm.markAllAsTouched();
      return;
    }

    const formData = this.journalForm.value;
    const tags = parseTags(formData.tagsInput ?? '');
    const createdAt = this.resolveCreatedAt(formData.entryDate);
    const entryData = {
      title: (formData.title ?? '').trim(),
      content: (formData.content ?? '').trim(),
      mood: formData.mood ?? 'neutral',
      tags,
      createdAt,
    };

    if (this.isEditing && this.entryId) {
      this.journalService.updateEntry(this.entryId, entryData);
      await this.presentToast('Journal entry updated.');
      await this.router.navigate(['/journal-detail', this.entryId], { replaceUrl: true });
    } else {
      this.journalService.addEntry(entryData);
      this.clearDraft();
      this.hasRestoredDraft = false;
      await this.presentToast('Journal entry saved.');
      await this.router.navigate(['/home'], { replaceUrl: true });
    }
  }

  ionViewWillEnter(): void {
    this.entryId = this.route.snapshot.paramMap.get('id');

    if (this.entryId) {
      this.isEditing = true;
      this.hasRestoredDraft = false;
      const entry = this.journalService.getEntryById(this.entryId);

      if (entry) {
        this.journalForm.reset({
          title: entry.title,
          content: entry.content,
          mood: entry.mood,
          entryDate: toLocalDateInput(new Date(entry.createdAt)),
          tagsInput: entry.tags?.join(', ') ?? '',
        });
      }
    } else {
      this.isEditing = false;
      const draft = this.loadDraft();
      if (draft) {
        this.hasRestoredDraft = true;
        this.journalForm.reset(draft);
      } else {
        this.hasRestoredDraft = false;
        this.journalForm.reset({
          title: '',
          content: '',
          mood: 'neutral',
          entryDate: toLocalDateInput(new Date()),
          tagsInput: '',
        });
      }
    }

    this.cdr.detectChanges();
  }

  private saveDraft(): void {
    try {
      const value = this.journalForm.value;
      const hasContent =
        Boolean(value.title?.trim()) || Boolean(value.content?.trim()) || Boolean(value.tagsInput?.trim());

      if (!hasContent) {
        this.clearDraft();
        return;
      }

      const draft: JournalDraft = {
        title: value.title ?? '',
        content: value.content ?? '',
        mood: value.mood ?? 'neutral',
        entryDate: value.entryDate ?? toLocalDateInput(new Date()),
        tagsInput: value.tagsInput ?? '',
      };

      localStorage.setItem(this.draftStorageKey, JSON.stringify(draft));
    } catch {
      // Ignore storage errors for draft autosave
    }
  }

  private loadDraft(): JournalDraft | null {
    try {
      const raw = localStorage.getItem(this.draftStorageKey);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw) as Partial<JournalDraft>;
      if (!parsed.title?.trim() && !parsed.content?.trim() && !parsed.tagsInput?.trim()) {
        return null;
      }
      return {
        title: parsed.title ?? '',
        content: parsed.content ?? '',
        mood: parsed.mood ?? 'neutral',
        entryDate: parsed.entryDate ?? toLocalDateInput(new Date()),
        tagsInput: parsed.tagsInput ?? '',
      };
    } catch {
      return null;
    }
  }

  private clearDraft(): void {
    try {
      localStorage.removeItem(this.draftStorageKey);
    } catch {
      // Ignore storage errors
    }
  }

  private resolveCreatedAt(entryDate?: string | null): string {
    const today = toLocalDateInput(new Date());
    if (!entryDate || entryDate === today) {
      return this.isEditing && this.entryId
        ? (this.journalService.getEntryById(this.entryId)?.createdAt ?? new Date().toISOString())
        : new Date().toISOString();
    }

    const [year, month, day] = entryDate.split('-').map(Number);
    if (!year || !month || !day) {
      return new Date().toISOString();
    }

    return new Date(year, month - 1, day, 12, 0, 0).toISOString();
  }

  private async presentToast(message: string): Promise<void> {
    const toast = await this.toastController.create({
      message,
      duration: 1800,
      position: 'bottom',
    });
    await toast.present();
  }
}
