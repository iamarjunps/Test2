import {
  Component,
  ChangeDetectorRef,
  ElementRef,
  ViewChild
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonCard,
  IonCardContent,
  IonBackButton,
  IonButtons
} from '@ionic/angular';

import { Chart, registerables } from 'chart.js';

import { Journal, JournalEntry } from '../services/journal';

Chart.register(...registerables);

@Component({
  selector: 'app-journal-stats',
  templateUrl: './journal-stats.page.html',
  styleUrls: ['./journal-stats.page.scss'],
  imports: [
    CommonModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonCard,
    IonCardContent,
    IonBackButton,
    IonButtons
  ],
})

export class JournalStatsPage {

  @ViewChild('moodChart')
  moodChart!: ElementRef<HTMLCanvasElement>;

  entries: JournalEntry[] = [];

  totalEntries = 0;
  mostCommonMood = 'N/A';
  entriesThisWeek = 0;

  chart?: Chart;

  constructor(
    private journalService: Journal,
    private cdr: ChangeDetectorRef
  ) {}

  ionViewWillEnter() {

    this.entries = this.journalService.getEntries();

    this.calculateStatistics();

    this.cdr.detectChanges();
  }

  ionViewDidEnter() {

    this.createMoodChart();

  }

  calculateStatistics() {

    // 1. Total journal entries
    this.totalEntries = this.entries.length;

    // 2. Most frequently selected mood
    const moodCounts: { [key: string]: number } = {};

    this.entries.forEach(entry => {

      moodCounts[entry.mood] =
        (moodCounts[entry.mood] || 0) + 1;

    });

    const moods = Object.keys(moodCounts);

    if (moods.length > 0) {

      this.mostCommonMood = moods.reduce((a, b) =>
        moodCounts[a] >= moodCounts[b] ? a : b
      );

    } else {

      this.mostCommonMood = 'N/A';

    }

    // 3. Entries written this week
    const today = new Date();

    const startOfWeek = new Date(today);
    startOfWeek.setHours(0, 0, 0, 0);

    const day = startOfWeek.getDay();
    const difference = day === 0 ? 6 : day - 1;

    startOfWeek.setDate(
      startOfWeek.getDate() - difference
    );

    this.entriesThisWeek = this.entries.filter(entry => {

      const entryDate = new Date(entry.createdAt);

      return entryDate >= startOfWeek &&
             entryDate <= today;

    }).length;

  }

  createMoodChart() {

    const moodCounts: { [key: string]: number } = {
      happy: 0,
      sad: 0,
      calm: 0,
      angry: 0,
      neutral: 0
    };

    this.entries.forEach(entry => {

      if (moodCounts[entry.mood] !== undefined) {
        moodCounts[entry.mood]++;
      }

    });

    // Destroy previous chart before creating a new one
    this.chart?.destroy();

    this.chart = new Chart(this.moodChart.nativeElement, {

      type: 'doughnut',

      data: {

        labels: [
          'Happy',
          'Sad',
          'Calm',
          'Angry',
          'Neutral'
        ],

        datasets: [{

          data: [
            moodCounts['happy'],
            moodCounts['sad'],
            moodCounts['calm'],
            moodCounts['angry'],
            moodCounts['neutral']
          ],

          backgroundColor: [
            '#FFD166',
            '#6C9BCF',
            '#8BC9A7',
            '#EF767A',
            '#B8B8B8'
          ],

          borderWidth: 2

        }]

      },

      options: {

        responsive: true,

        maintainAspectRatio: false,

        plugins: {

          legend: {
            position: 'bottom'
          }

        }

      }

    });

  }

}