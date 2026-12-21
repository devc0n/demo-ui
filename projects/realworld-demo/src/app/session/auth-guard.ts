import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';

import { SessionService } from './session';

/**
 * The router-level gate for authenticated-only areas: a visitor without a
 * session is turned away to sign in, and one with a session passes through.
 *
 * The decision reads the session — the one door to the stored User — and
 * the turn-away is a RedirectCommand over the Router's own parseUrl, the
 * v22 shape for guards that redirect (GuardResult is boolean | UrlTree |
 * RedirectCommand; redirectToString is gone). Where the guard runs is the
 * router's business: routes declare `canActivate: [authGuard]` and the
 * router enforces it, so no screen has to police its own visitors.
 */
export const authGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  return session.user() === null ? new RedirectCommand(router.parseUrl('/login')) : true;
};
