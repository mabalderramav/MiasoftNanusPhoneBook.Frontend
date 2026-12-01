import { Routes } from '@angular/router';

/** One lazy-loaded route per menu option. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'agenda' },
  {
    path: 'agenda',
    title: 'Agenda · Phonebook',
    loadComponent: () => import('./pages/agenda/agenda.component').then((m) => m.AgendaComponent),
  },
  {
    path: 'locations',
    title: 'Locations · Phonebook',
    loadComponent: () =>
      import('./pages/location/location.component').then((m) => m.LocationComponent),
  },
  {
    path: 'profiles',
    title: 'Profiles · Phonebook',
    loadComponent: () =>
      import('./pages/profile/profile.component').then((m) => m.ProfileComponent),
  },
  {
    path: 'users',
    title: 'Users · Phonebook',
    loadComponent: () => import('./pages/user/user.component').then((m) => m.UserComponent),
  },
  {
    path: 'work-areas',
    title: 'Work areas · Phonebook',
    loadComponent: () =>
      import('./pages/workarea/workarea.component').then((m) => m.WorkareaComponent),
  },
  {
    path: 'workstations',
    title: 'Workstations · Phonebook',
    loadComponent: () =>
      import('./pages/workstation/workstation.component').then((m) => m.WorkstationComponent),
  },
  { path: '**', redirectTo: 'agenda' },
];
