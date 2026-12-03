import { Component, ChangeDetectorRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Journal, JournalEntry } from '../services/journal';
import { CommonModule } from '@angular/common';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonCard,
  IonCardContent,
  IonButton
} from '@ionic/angular';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonCard,
    IonCardContent,
    IonButton,
    RouterLink,
    CommonModule
  ],
})
export class HomePage {

  entries: JournalEntry[] = [];

  constructor(private journalService: Journal,private cdr: ChangeDetectorRef) {}

 ionViewWillEnter() {
  console.log('Home page entered');

  this.entries = this.journalService.getEntries();

  console.log('Retrieved entries:', this.entries);

  this.cdr.detectChanges();
}
}