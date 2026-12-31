import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { HideableTab, UserRole } from './auth.models';
import { AuthService } from './auth.service';

/** UI-only gate. The backend is the real authority on permissions. */
export const roleGuard =
  (...roles: UserRole[]): CanActivateFn =>
  () =>
    inject(AuthService).hasRole(...roles) || inject(Router).createUrlTree(['/dashboard']);

/** Like roleGuard, but redirects failures to `redirectTo` instead of `/dashboard` (for roles with no dashboard). */
export const roleGuardTo =
  (redirectTo: string, ...roles: UserRole[]): CanActivateFn =>
  () =>
    inject(AuthService).hasRole(...roles) || inject(Router).createUrlTree([redirectTo]);

/** Keeps links to a tab the company hid (الإعدادات) from opening it. */
export const tabGuard =
  (tab: HideableTab): CanActivateFn =>
  () =>
    inject(AuthService).shows(tab) || inject(Router).createUrlTree(['/dashboard']);
