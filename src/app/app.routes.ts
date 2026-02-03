import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home').then((m) => m.HomePage),
  },

  {
    path: ':id',
    loadComponent: () => import('./pages/room/room').then((m) => m.RoomPage),
  },

  { path: '**', redirectTo: '' },
];
