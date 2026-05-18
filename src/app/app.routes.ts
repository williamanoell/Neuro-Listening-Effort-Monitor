import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then(m => m.AUTH_ROUTES),
  },
  {
    path: '',
    loadComponent: () => import('./layout/shell/shell.component').then(m => m.ShellComponent),
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
      },
      {
        path: 'eeg',
        loadComponent: () => import('./features/eeg/eeg.component').then(m => m.EEGComponent),
      },
      {
        path: 'pupillometry',
        loadComponent: () => import('./features/pupillometry/pupillometry.component').then(m => m.PupillometryComponent),
      },
      {
        path: 'analysis',
        loadComponent: () => import('./features/analysis/analysis.component').then(m => m.AnalysisComponent),
      },
      {
        path: 'sessions',
        loadComponent: () => import('./features/sessions/sessions.component').then(m => m.SessionsComponent),
      },
    ]
  },
  { path: '**', redirectTo: '/dashboard' },
];
