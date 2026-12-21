import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { axe } from 'vitest-axe';
import type { components } from '../../../../contracts/api';
import { App } from './app';
import { appConfig } from './app.config';
import { ApiTransport } from './session/api-transport';
import { SessionService } from './session/session';

// Contract-typed fixture (ADR 0002): the stored session the shell boots
// from is the contract's exact User shape — no invented fields.
const userFixture: components['schemas']['User'] = {
  email: 'jake@jake.jake',
  token: 'token_0162c29ee88663f7d35d8cfa43bd8258',
  username: 'jake',
  bio: null,
  image: null,
};

/**
 * Boot spec: proves the wiring `main.ts` relies on — the shell renders its
 * header navigation and router outlet, the router resolves the root route,
 * and the placeholder screen lands in the DOM — through the REAL `appConfig`,
 * so a broken provider list fails here instead of in the browser.
 *
 * Navigation is asserted through observable state only — router.url and the
 * rendered screens, never internal calls: header links navigate SPA-style
 * inside the persistent shell, and modified clicks stay with the browser's
 * href behaviour. Theme is asserted through the DOM attribute too: the
 * toggle flips data-theme on the wrapper, the one signal the Semantic tier
 * reads. The screens' own rendering (library components, glossary
 * vocabulary, axe) is asserted in their colocated specs; the shell-level axe
 * assertion lives here.
 */
describe('App', () => {
  beforeEach(async () => {
    // jsdom's localStorage is shared within this file: a session seeded by
    // one test must never leak into the next boot.
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: appConfig.providers,
    }).compileComponents();
  });

  /** Boots the shell at the root route, the way main.ts's first navigation does. */
  async function createBootedShell(): Promise<ComponentFixture<App>> {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    return fixture;
  }

  /**
   * The header navigation anchor for a href, or a loud failure — the icon
   * spec's renderIcon precedent: a missing anchor is a setup error, never a
   * silent pass.
   */
  function headerAnchor(host: HTMLElement, href: string): HTMLAnchorElement {
    const anchor = host.querySelector<HTMLAnchorElement>(`a[href="${href}"]`);
    if (anchor === null) {
      throw new Error(`The header navigation renders no anchor for "${href}"`);
    }
    return anchor;
  }

  /** The shell's Theme toggle button, or a loud failure. */
  function themeToggle(fixture: ComponentFixture<App>): HTMLButtonElement {
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'rw-theme-toggle button',
    );
    if (button === null) {
      throw new Error('The shell renders no Theme toggle button');
    }
    return button;
  }

  /** The shell wrapper carrying the Theme attribute, or a loud failure. */
  function shellWrapper(fixture: ComponentFixture<App>): HTMLElement {
    const wrapper = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.rw-shell');
    if (wrapper === null) {
      throw new Error('The shell renders no wrapper element');
    }
    return wrapper;
  }

  it('boots the placeholder screen at the root route', async () => {
    const fixture = await createBootedShell();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('rw-placeholder-screen h1')?.textContent).toContain('RealWorld demo');
  });

  it('renders header navigation covering home, sign in and sign up', async () => {
    const fixture = await createBootedShell();
    const navLinks = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('header nav a'),
    );
    expect(navLinks.map((link) => link.getAttribute('href'))).toEqual(['/', '/login', '/register']);
    expect(navLinks.map((link) => link.textContent.trim())).toEqual(['Home', 'Sign in', 'Sign up']);
  });

  it('while signed in, the header offers home and settings instead', async () => {
    // A session stored by an earlier visit boots the app signed in — the
    // same storage the session service reads, and the same switch the
    // header navigation reads.
    localStorage.setItem('rw-session', JSON.stringify(userFixture));
    const fixture = await createBootedShell();
    const navLinks = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('header nav a'),
    );
    expect(navLinks.map((link) => link.getAttribute('href'))).toEqual(['/', '/settings']);
    expect(navLinks.map((link) => link.textContent.trim())).toEqual(['Home', 'Settings']);
  });

  it('logging out on the settings screen ends the session and flips the header nav', async () => {
    // A session stored by an earlier visit boots the shell signed in, and the
    // guarded settings entry lets the visitor through — the same storage and
    // guard the app relies on.
    localStorage.setItem('rw-session', JSON.stringify(userFixture));

    // The settings screen reads the account on boot; jsdom has no API, so the
    // transport is faked at its boundary (ticket 06's pattern). The read
    // resolves the stored fixture; a logout never reaches the update.
    TestBed.overrideProvider(ApiTransport, {
      useValue: {
        getCurrentUser: () => Promise.resolve(userFixture),
        updateUser: () => {
          throw new Error('A logout never reaches the account update.');
        },
      } satisfies Pick<ApiTransport, 'getCurrentUser' | 'updateUser'>,
    });

    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/settings');
    await fixture.whenStable();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    // Signed in: the header offers Settings, and the settings screen is up.
    expect(
      Array.from(host.querySelectorAll('header nav a')).map((link) => link.getAttribute('href')),
    ).toEqual(['/', '/settings']);
    expect(host.querySelector('rw-settings-screen h1')?.textContent).toBe('Settings');

    // The real settings screen's logout control.
    const logoutButton = host.querySelector<HTMLButtonElement>('rw-settings-screen .logout button');
    if (logoutButton === null) {
      throw new Error('The settings screen renders no logout button');
    }

    logoutButton.click();
    await fixture.whenStable();
    fixture.detectChanges();

    // The session ended, the visitor landed on home, and the shell's
    // navigation re-offered its signed-out links the moment it went null.
    expect(TestBed.inject(SessionService).user()).toBeNull();
    expect(localStorage.getItem('rw-session')).toBeNull();
    expect(TestBed.inject(Router).url).toBe('/');
    expect(
      Array.from(host.querySelectorAll('header nav a')).map((link) => link.getAttribute('href')),
    ).toEqual(['/', '/login', '/register']);
  });

  it('turns an unauthenticated visitor away from settings to sign in', async () => {
    // The real route table's guarded settings entry, exercised end to end:
    // the router runs the guard, the guard redirects, the login screen lands.
    const fixture = await createBootedShell();
    await TestBed.inject(Router).navigateByUrl('/settings');
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/login');
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('rw-login-screen h1')?.textContent,
    ).toBe('Sign in');
  });

  it('navigates to sign in inside the shell, without a full page reload', async () => {
    const fixture = await createBootedShell();
    const router = TestBed.inject(Router);

    // The click itself must be prevented: an un-prevented anchor click is a
    // full page reload that would tear the shell down, even though the
    // Router also lands on /login either way.
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    headerAnchor(fixture.nativeElement as HTMLElement, '/login').dispatchEvent(click);
    await fixture.whenStable();

    expect(click.defaultPrevented).toBe(true);
    expect(router.url).toBe('/login');
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('rw-login-screen h1')?.textContent,
    ).toBe('Sign in');
    // The shell is persistent: the header navigation survives the screen
    // swap (a full page reload would have torn it down).
    expect(headerAnchor(fixture.nativeElement as HTMLElement, '/')).toBeTruthy();
  });

  it('navigates to sign up through the lazy-loaded route', async () => {
    const fixture = await createBootedShell();
    const router = TestBed.inject(Router);

    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    headerAnchor(fixture.nativeElement as HTMLElement, '/register').dispatchEvent(click);
    await fixture.whenStable();

    // The route table's register entry, its lazy component and the screen
    // are all exercised here — any broken link in that chain fails loudly.
    expect(router.url).toBe('/register');
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('rw-register-screen h1')?.textContent,
    ).toBe('Sign up');
  });

  it('passes modified clicks through to the browser instead of navigating', async () => {
    const fixture = await createBootedShell();
    const router = TestBed.inject(Router);
    const host = fixture.nativeElement as HTMLElement;

    // Every modifier the browser keeps for itself: non-primary buttons and
    // ctrl/shift/alt/meta. None may navigate, and none may be prevented —
    // the href's open-in-new-tab behaviour has to survive.
    const modifierInits: readonly MouseEventInit[] = [
      { ctrlKey: true },
      { shiftKey: true },
      { altKey: true },
      { metaKey: true },
      { button: 1 },
    ];
    const events = modifierInits.map((init) => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
      headerAnchor(host, '/login').dispatchEvent(event);
      return event;
    });
    await fixture.whenStable();

    expect(events.map((event) => event.defaultPrevented)).toEqual([
      false,
      false,
      false,
      false,
      false,
    ]);
    expect(router.url).toBe('/');
  });

  it('starts in light: the wrapper carries no Theme attribute', async () => {
    const fixture = await createBootedShell();
    // The Theme value itself, not just the attribute: the DOM cannot tell
    // light from any other non-dark value, so the public signal is the only
    // surface that pins the default.
    expect(fixture.componentInstance.theme()).toBe('light');
    expect(shellWrapper(fixture).getAttribute('data-theme')).toBeNull();
  });

  it('flips the wrapper to dark on toggle, and back to light on the next', async () => {
    const fixture = await createBootedShell();
    const wrapper = shellWrapper(fixture);

    themeToggle(fixture).dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true }),
    );
    await fixture.whenStable();
    expect(wrapper.getAttribute('data-theme')).toBe('dark');

    themeToggle(fixture).dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true }),
    );
    await fixture.whenStable();
    expect(wrapper.getAttribute('data-theme')).toBeNull();
  });

  it('has no axe violations', async () => {
    const fixture = await createBootedShell();
    expect(await axe(fixture.nativeElement as HTMLElement)).toHaveNoViolations();
  });
});
