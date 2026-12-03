import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonChip,
  IonContent,
  IonHeader,
  IonLabel,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import type { MoodOption } from '../models/mood';
import { getMoodOption } from '../models/mood';
import { Journal } from '../services/journal';

@Component({
  selector: 'app-journal-detail',
  templateUrl: './journal-detail.page.html',
  styleUrls: ['./journal-detail.page.scss'],
  imports: [
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonBackButton,
    IonButtons,
    IonCard,
    IonCardContent,
    IonChip,
    IonLabel,
    DatePipe,
    RouterLink,
    IonButton,
  ],
})
export class JournalDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly journalService = inject(Journal);
  private readonly alertController = inject(AlertController);
  private readonly router = inject(Router);

  private readonly entryId = signal<string | null>(this.route.snapshot.paramMap.get('id'));
  readonly entry = computed(() => {
    const id = this.entryId();
    return id ? this.journalService.entries().find((item) => item.id === id) : undefined;
  });

  ionViewWillEnter(): void {
    this.entryId.set(this.route.snapshot.paramMap.get('id'));
  }

  getMoodDisplay(mood: string): MoodOption {
    return getMoodOption(mood);
  }

  async deleteEntry(): Promise<void> {
    const currentEntry = this.entry();
    if (!currentEntry) {
      return;
    }

    const alert = await this.alertController.create({
      header: 'Delete Journal?',
      message: 'Are you sure you want to delete this entry? This action cannot be undone.',
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel',
        },
        {
          text: 'Delete',
          role: 'destructive',
          handler: () => {
            this.journalService.deleteEntry(currentEntry.id);
            this.router.navigate(['/home'], { replaceUrl: true });
          },
        },
      ],
    });

    await alert.present();
  }

  toggleFavorite(): void {
    const currentEntry = this.entry();
    if (!currentEntry) {
      return;
    }

    this.journalService.toggleFavorite(currentEntry.id);
  }
}
