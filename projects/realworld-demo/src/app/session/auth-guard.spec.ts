import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, type Routes } from '@angular/router';
import type { components } from '../../../../../contracts/api';
import { authGuard } from './auth-guard';

// Contract-typed fixture (ADR 0002): the session the guard reads is the
// contract's exact User shape.
const userFixture: components['schemas']['User'] = {
  email: 'jake@jake.jake',
  token: 'token_0162c29ee88663f7d35d8cfa43bd8258',
  username: 'jake',
  bio: null,
  image: null,
};

/** Minimal stubs: the guard's contract is the URL it lands on, not the screens. */
@Component({ selector: 'rw-settings-stub', template: '<h1>Settings</h1>' })
class SettingsStub {}

@Component({ selector: 'rw-login-stub', template: '<h1>Sign in</h1>' })
class LoginStub {}

const routes: Routes = [
  { path: 'settings', canActivate: [authGuard], component: SettingsStub },
  { path: 'login', component: LoginStub },
];

/**
 * The guard is asserted through the router itself — navigate, and read where
 * the navigation landed. That is the acceptance criterion's own seam
 * ("guarded at the router"), so a guard that returns the wrong shape fails
 * here rather than in the browser.
 */
describe('authGuard', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });

  it('sends an unauthenticated visitor to sign in', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/settings');
    expect(router.url).toBe('/login');
  });

  it('lets a signed-in visitor through to settings', async () => {
    // A session stored by an earlier visit boots the service signed in —
    // the same storage the app itself reads.
    localStorage.setItem('rw-session', JSON.stringify(userFixture));
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/settings');
    expect(router.url).toBe('/settings');
  });
});
