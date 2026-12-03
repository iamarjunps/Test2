import type { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'home',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },
  {
    path: 'journal-entry',
    loadComponent: () => import('./journal-entry/journal-entry.page').then((m) => m.JournalEntryPage),
  },
  {
    path: 'journal-entry/:id',
    loadComponent: () => import('./journal-entry/journal-entry.page').then((m) => m.JournalEntryPage),
  },
  {
    path: 'journal-detail/:id',
    loadComponent: () => import('./journal-detail/journal-detail.page').then((m) => m.JournalDetailPage),
  },
  {
    path: 'journal-history',
    loadComponent: () => import('./journal-history/journal-history.page').then((m) => m.JournalHistoryPage),
  },
  {
    path: 'journal-stats',
    loadComponent: () => import('./journal-stats/journal-stats.page').then((m) => m.JournalStatsPage),
  },
  {
    path: '**',
    redirectTo: 'home',
  },
];
