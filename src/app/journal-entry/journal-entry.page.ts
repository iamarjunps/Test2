import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { Journal } from '../services/journal';

import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonItem,
  IonInput,
  IonTextarea,
  IonButton,
  IonBackButton,
  IonButtons
} from '@ionic/angular';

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
    IonButtons
  ],
})
export class JournalEntryPage {
isEditing = false;
entryId: string | null = null;
  constructor(
  private journalService: Journal,
  private route: ActivatedRoute,
  private router: Router
) {}

  journalForm = new FormGroup({
    title: new FormControl('', Validators.required),
    content: new FormControl('', Validators.required),
    mood: new FormControl('neutral')
  });

  saveEntry() {

  if (this.journalForm.invalid) {
    return;
  }

  const formData = this.journalForm.value;

  const entryData = {
    title: formData.title ?? '',
    content: formData.content ?? '',
    mood: formData.mood ?? 'neutral'
  };

  if (this.isEditing && this.entryId) {

    this.journalService.updateEntry(this.entryId, entryData);

    console.log('Journal updated successfully!');

  } else {

    this.journalService.addEntry(entryData);

    console.log('Journal saved successfully!');

  }
  if (this.isEditing && this.entryId) {
  this.router.navigate(['/journal-detail', this.entryId]);
} else {
  this.router.navigate(['/home']);
}

  console.log(this.journalService.getEntries());
}
  ionViewWillEnter() {

  this.entryId = this.route.snapshot.paramMap.get('id');

  if (this.entryId) {

    this.isEditing = true;

    const entry = this.journalService.getEntryById(this.entryId);

    if (entry) {
      this.journalForm.patchValue({
        title: entry.title,
        content: entry.content,
        mood: entry.mood
      });
    }

  } else {

    this.isEditing = false;

  }
}
}