import type { ElementRef, OnDestroy } from '@angular/core';
import { Component, computed, inject, ViewChild } from '@angular/core';
import {
  IonBackButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';

import { getMoodOption, MOOD_OPTIONS } from '../models/mood';
import { Journal } from '../services/journal';

Chart.register(DoughnutController, ArcElement, BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

function toLocalDayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

@Component({
  selector: 'app-journal-stats',
  templateUrl: './journal-stats.page.html',
  styleUrls: ['./journal-stats.page.scss'],
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, IonCard, IonCardContent, IonBackButton, IonButtons],
})
export class JournalStatsPage implements OnDestroy {
  private readonly journalService = inject(Journal);

  @ViewChild('moodChart')
  moodChart?: ElementRef<HTMLCanvasElement>;

  @ViewChild('weeklyChart')
  weeklyChart?: ElementRef<HTMLCanvasElement>;

  readonly entries = this.journalService.entries;
  readonly totalEntries = computed(() => this.entries().length);

  private readonly topMoodOption = computed(() => {
    const list = this.entries();
    if (list.length === 0) {
      return null;
    }

    const moodCounts: Record<string, number> = {};
    list.forEach((entry) => {
      moodCounts[entry.mood] = (moodCounts[entry.mood] || 0) + 1;
    });

    const topMood = Object.keys(moodCounts).reduce((a, b) => (moodCounts[a] >= moodCounts[b] ? a : b));
    return getMoodOption(topMood);
  });

  readonly mostCommonMood = computed(() => this.topMoodOption()?.label ?? 'N/A');
  readonly mostCommonMoodEmoji = computed(() => this.topMoodOption()?.emoji ?? '📊');

  readonly entriesThisWeek = computed(() => {
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setHours(0, 0, 0, 0);

    const day = startOfWeek.getDay();
    const difference = day === 0 ? 6 : day - 1;
    startOfWeek.setDate(startOfWeek.getDate() - difference);

    return this.entries().filter((entry) => {
      const entryDate = new Date(entry.createdAt);
      return entryDate >= startOfWeek && entryDate <= today;
    }).length;
  });

  private readonly uniqueDayKeys = computed(() => {
    const keys = new Set<string>();
    this.entries().forEach((entry) => {
      keys.add(toLocalDayKey(new Date(entry.createdAt)));
    });
    return keys;
  });

  readonly currentStreak = computed(() => {
    const days = this.uniqueDayKeys();
    if (days.size === 0) {
      return 0;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let cursor = days.has(toLocalDayKey(today)) ? today : addDays(today, -1);
    if (!days.has(toLocalDayKey(cursor))) {
      return 0;
    }

    let streak = 0;
    while (days.has(toLocalDayKey(cursor))) {
      streak++;
      cursor = addDays(cursor, -1);
    }
    return streak;
  });

  readonly longestStreak = computed(() => {
    const sortedDays = [...this.uniqueDayKeys()].sort();
    if (sortedDays.length === 0) {
      return 0;
    }

    let best = 1;
    let current = 1;

    for (let i = 1; i < sortedDays.length; i++) {
      const prevDate = new Date(`${sortedDays[i - 1]}T00:00:00`);
      const expectedNext = toLocalDayKey(addDays(prevDate, 1));
      if (sortedDays[i] === expectedNext) {
        current++;
        best = Math.max(best, current);
      } else {
        current = 1;
      }
    }

    return best;
  });

  chart?: Chart;
  weeklyBarChart?: Chart;

  ionViewDidEnter(): void {
    this.createMoodChart();
    this.createWeeklyChart();
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
    this.chart = undefined;
    this.weeklyBarChart?.destroy();
    this.weeklyBarChart = undefined;
  }

  createMoodChart(): void {
    this.chart?.destroy();
    this.chart = undefined;

    if (this.totalEntries() === 0 || !this.moodChart?.nativeElement) {
      return;
    }

    const moodCounts: Record<string, number> = {};
    MOOD_OPTIONS.forEach((option) => {
      moodCounts[option.value] = 0;
    });

    this.entries().forEach((entry) => {
      if (moodCounts[entry.mood] !== undefined) {
        moodCounts[entry.mood]++;
      }
    });

    const isDark = this.isDarkMode();

    this.chart = new Chart(this.moodChart.nativeElement, {
      type: 'doughnut',
      data: {
        labels: MOOD_OPTIONS.map((option) => option.label),
        datasets: [
          {
            data: MOOD_OPTIONS.map((option) => moodCounts[option.value]),
            backgroundColor: MOOD_OPTIONS.map((option) => option.color),
            borderColor: isDark ? '#1e1e1e' : '#ffffff',
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: isDark ? '#e0e0e0' : '#333333',
            },
          },
        },
      },
    });
  }

  createWeeklyChart(): void {
    this.weeklyBarChart?.destroy();
    this.weeklyBarChart = undefined;

    if (this.totalEntries() === 0 || !this.weeklyChart?.nativeElement) {
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dayLabels: string[] = [];
    const dayCounts: number[] = [];
    const countsByDay: Record<string, number> = {};

    this.entries().forEach((entry) => {
      const key = toLocalDayKey(new Date(entry.createdAt));
      countsByDay[key] = (countsByDay[key] || 0) + 1;
    });

    for (let offset = 6; offset >= 0; offset--) {
      const date = addDays(today, -offset);
      const key = toLocalDayKey(date);
      dayLabels.push(date.toLocaleDateString(undefined, { weekday: 'short' }));
      dayCounts.push(countsByDay[key] || 0);
    }

    const isDark = this.isDarkMode();
    const tickColor = isDark ? '#d0d0d0' : '#444444';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

    this.weeklyBarChart = new Chart(this.weeklyChart.nativeElement, {
      type: 'bar',
      data: {
        labels: dayLabels,
        datasets: [
          {
            label: 'Entries',
            data: dayCounts,
            backgroundColor: '#3880ff',
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false,
          },
        },
        scales: {
          x: {
            ticks: { color: tickColor },
            grid: { display: false },
          },
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1, color: tickColor },
            grid: { color: gridColor },
          },
        },
      },
    });
  }

  private isDarkMode(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    );
  }
}
