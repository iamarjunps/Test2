import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { RouterLink } from '@angular/router';

import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonBackButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonButton,
  AlertController
} from '@ionic/angular';

import { Journal, JournalEntry } from '../services/journal';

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
    CommonModule,
    RouterLink, IonButton
  ],
})
export class JournalDetailPage  {

  entry?: JournalEntry;

  constructor(
    private route: ActivatedRoute,
    private journalService: Journal,
    private alertController: AlertController,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

//   ionViewWillEnter() {

//   const id = this.route.snapshot.paramMap.get('id');

//   if (id) {
//     this.entry = this.journalService.getEntryById(id);
//   }

//   console.log('Selected journal:', this.entry);
// }
ionViewWillEnter() {

  const id = this.route.snapshot.paramMap.get('id');

  console.log('Route ID:', id);

  const entries = this.journalService.getEntries();

  console.log('All stored entries:', entries);

  this.entry = entries.find(entry => entry.id === id);

  console.log('Selected journal:', this.entry);
  this.cdr.detectChanges();
}
  async deleteEntry() {

  const alert = await this.alertController.create({
    header: 'Delete Journal?',
    message: 'Are you sure you want to delete this entry? This action cannot be undone.',
    buttons: [
      {
        text: 'Cancel',
        role: 'cancel'
      },
      {
        text: 'Delete',
        role: 'destructive',
        handler: () => {

          if (this.entry) {
            this.journalService.deleteEntry(this.entry.id);
            console.log('Journal deleted successfully!');
            this.router.navigate(['/home']);
          }

        }
      }
    ]
  });

  await alert.present();
}
toggleFavorite() {
  if (!this.entry) return;

  this.journalService.toggleFavorite(this.entry.id);

  this.entry = this.journalService.getEntryById(this.entry.id);

  this.cdr.detectChanges();
}
}