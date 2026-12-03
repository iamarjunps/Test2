import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonCard, IonCardContent, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

import type { MoodOption } from '../models/mood';
import { getMoodOption } from '../models/mood';
import { Journal } from '../services/journal';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardContent, IonButton, RouterLink, DatePipe],
})
export class HomePage {
  private readonly journalService = inject(Journal);

  readonly maxRecentEntries = 5;
  readonly entries = this.journalService.entries;
  readonly recentEntries = computed(() => this.entries().slice(0, this.maxRecentEntries));

  getMoodDisplay(mood: string): MoodOption {
    return getMoodOption(mood);
  }
}
