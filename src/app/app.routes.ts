import { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard } from './core/guards/auth.guard';

/**
 * All the pages of the site. Each page is "lazy loaded": its code is downloaded
 * only when somebody opens it, which keeps the first load fast.
 */
export const routes: Routes = [
  // ----- Public pages -----
  {
    path: '',
    pathMatch: 'full',
    title: 'Food Rescue – Ensemble contre le gaspillage',
    loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'offers',
    title: 'Offres disponibles – Food Rescue',
    loadComponent: () => import('./features/offers/offers-list.component').then((m) => m.OffersListComponent),
  },
  {
    path: 'offers/:id',
    title: 'Détail de l’offre – Food Rescue',
    loadComponent: () => import('./features/offers/offer-detail.component').then((m) => m.OfferDetailComponent),
  },

  // ----- Login / sign up (only for visitors who are not connected) -----
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Connexion – Food Rescue',
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    title: 'Inscription – Food Rescue',
    loadComponent: () => import('./features/auth/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'forgot-password',
    title: 'Mot de passe oublié – Food Rescue',
    loadComponent: () => import('./features/auth/forgot-password.component').then((m) => m.ForgotPasswordComponent),
  },
  {
    path: 'reset-password',
    title: 'Nouveau mot de passe – Food Rescue',
    loadComponent: () => import('./features/auth/reset-password.component').then((m) => m.ResetPasswordComponent),
  },

  // ----- Donor space -----
  {
    path: 'donor',
    canActivate: [roleGuard('donor')],
    children: [
      {
        path: '',
        title: 'Espace donateur – Food Rescue',
        loadComponent: () => import('./features/donor/donor-dashboard.component').then((m) => m.DonorDashboardComponent),
      },
      {
        path: 'offers/new',
        title: 'Publier une offre – Food Rescue',
        loadComponent: () => import('./features/donor/offer-form.component').then((m) => m.OfferFormComponent),
      },
      {
        path: 'offers/:id/edit',
        title: 'Modifier une offre – Food Rescue',
        loadComponent: () => import('./features/donor/offer-form.component').then((m) => m.OfferFormComponent),
      },
    ],
  },

  // ----- Association space -----
  {
    path: 'association',
    canActivate: [roleGuard('association')],
    title: 'Mes réservations – Food Rescue',
    loadComponent: () =>
      import('./features/association/my-reservations.component').then((m) => m.MyReservationsComponent),
  },

  // ----- Admin space -----
  {
    path: 'admin',
    canActivate: [roleGuard('admin')],
    title: 'Administration – Food Rescue',
    loadComponent: () => import('./features/admin/admin-dashboard.component').then((m) => m.AdminDashboardComponent),
  },

  // ----- Any connected user -----
  {
    path: 'profile',
    canActivate: [authGuard],
    title: 'Mon profil – Food Rescue',
    loadComponent: () => import('./features/profile/profile.component').then((m) => m.ProfileComponent),
  },

  // ----- Unknown address -----
  {
    path: '**',
    title: 'Page introuvable – Food Rescue',
    loadComponent: () => import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];
