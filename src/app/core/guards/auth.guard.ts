import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserRole } from '../models/user.model';
import { AuthService } from '../services/auth.service';

/** Page only for connected users. Others are sent to the login page. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.ready;
  return auth.isLoggedIn() || router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Page only for some roles, e.g. canActivate: [roleGuard('donor')]. */
export const roleGuard = (...allowed: UserRole[]): CanActivateFn => {
  return async (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    await auth.ready;
    const role = auth.role();
    if (!role) return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    return allowed.includes(role) || router.parseUrl(auth.homeRoute(role));
  };
};

/** Login / sign-up pages: a connected user goes straight to his own space. */
export const guestGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.ready;
  return !auth.isLoggedIn() || router.parseUrl(auth.homeRoute(auth.role()));
};
