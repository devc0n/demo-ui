import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Component } from '@angular/core';
import { axe } from 'vitest-axe';
import type { components } from '../../../../../contracts/api';
import { SettingsScreen } from './settings-screen';
import { ApiTransport, ApiTransportError } from '../session/api-transport';
import { SessionService } from '../session/session';

// Contract-typed fixtures (ADR 0002): the account the screen reads and the
// account the API returns after the update are the contract's exact User
// shape — no invented fields.
const accountFixture: components['schemas']['User'] = {
  email: 'jake@jake.jake',
  token: 'token_0162c29ee88663f7d35d8cfa43bd8258',
  username: 'jake',
  bio: 'I work at state street',
  image: null,
};

const updatedAccountFixture: components['schemas']['User'] = {
  email: 'jake@jake.jake',
  token: 'token_0162c29ee88663f7d35d8cfa43bd8258',
  username: 'jakejr',
  bio: 'I work at state street and beyond',
  image: null,
};

/** The screen lands on the home route after a logout. */
@Component({ selector: 'rw-home-stub', template: '<h1>RealWorld demo</h1>' })
class HomeStub {}

/**
 * The screen's one fake — the transport boundary (ticket 06's pattern).
 * getCurrentUser replays the outcome the test arms; updateUser records the
 * exact changes the screen sent and replays its outcome. The `satisfies` at
 * the injection site keeps the fake in lockstep with the transport's public
 * surface, so a drifted contract fails here, not in the browser.
 */
class FakeTransport {
  /** The changes the screen sent to update, in order. */
  readonly updates: components['schemas']['UpdateUser'][] = [];

  /** The outcome the test arms for the current-user read. */
  currentUserOutcome: Promise<components['schemas']['User']> = Promise.resolve(accountFixture);

  /** The outcome the test arms for the update; defaults to the updated account. */
  updateOutcome: Promise<components['schemas']['User']> = Promise.resolve(updatedAccountFixture);

  getCurrentUser(): Promise<components['schemas']['User']> {
    return this.currentUserOutcome;
  }

  updateUser(changes: components['schemas']['UpdateUser']): Promise<components['schemas']['User']> {
    this.updates.push(changes);
    return this.updateOutcome;
  }
}

describe('SettingsScreen', () => {
  let fake: FakeTransport;
  let fixture: ComponentFixture<SettingsScreen>;

  /**
   * Boot the screen the way the guarded route reaches it: the session seeded
   * (only signed-in visitors ever land here), the fixture created, and the
   * account read settled. Tests that need a different fake state arm it
   * BEFORE booting — the screen reads once, on boot.
   */
  async function boot(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [SettingsScreen],
      providers: [
        provideRouter([{ path: '', component: HomeStub }]),
        {
          provide: ApiTransport,
          useValue: fake satisfies Pick<ApiTransport, 'getCurrentUser' | 'updateUser'>,
        },
      ],
    }).compileComponents();
    // The guarded area is only ever reached signed in (the router's
    // authGuard), so every boot seeds the session.
    TestBed.inject(SessionService).signIn(accountFixture);
    fixture = TestBed.createComponent(SettingsScreen);
    fixture.detectChanges();
    // Let the screen settle: the prefill's read resolves, the DOM catches up.
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(() => {
    // jsdom's localStorage is shared within this file: a session seeded by
    // one test must never leak into the next.
    localStorage.clear();
    fake = new FakeTransport();
  });

  /** The screen's rendered root, as the assertions read it. */
  function host(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  /** The text a labelled input currently holds, or a loud failure. */
  function inputValue(label: string): string {
    const input = host().querySelector<HTMLInputElement>(`input[aria-label="${label}"]`);
    if (input === null) {
      throw new Error(`The screen renders no ${label} field`);
    }
    return input.value;
  }

  /** Type into a field the way a visitor does: value, then the input event. */
  function typeInto(label: string, value: string): void {
    const input = host().querySelector<HTMLInputElement>(`input[aria-label="${label}"]`);
    if (input === null) {
      throw new Error(`The screen renders no ${label} field`);
    }
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  /** Type into the Bio textarea the way a visitor does. */
  function typeIntoBio(value: string): void {
    const textarea = host().querySelector<HTMLTextAreaElement>('textarea');
    if (textarea === null) {
      throw new Error('The screen renders no Bio textarea');
    }
    textarea.value = value;
    textarea.dispatchEvent(new Event('input'));
  }

  /** The submit button, or a loud failure — a missing button is a broken screen. */
  function submitButton(): HTMLButtonElement {
    const button = host().querySelector<HTMLButtonElement>('button[type="submit"]');
    if (button === null) {
      throw new Error('The screen renders no submit button');
    }
    return button;
  }

  /** The logout button, or a loud failure. */
  function logoutButton(): HTMLButtonElement {
    const button = host().querySelector<HTMLButtonElement>('.logout button');
    if (button === null) {
      throw new Error('The screen renders no logout button');
    }
    return button;
  }

  /** Submit the form the way a visitor does: press the button, let the screen settle. */
  async function submit(): Promise<void> {
    submitButton().click();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('prefills the form from the canonical account on load', async () => {
    await boot();

    // The form starts from what the API holds (GET /user), not from the
    // stored session: the visitor edits their real account, and the null
    // public identity fields arrive as empty text fields.
    expect(host().querySelector('h1')?.textContent).toBe('Settings');
    expect(inputValue('Username')).toBe('jake');
    expect(inputValue('Email')).toBe('jake@jake.jake');
    expect(inputValue('Password')).toBe('');
    expect(inputValue('Image URL')).toBe('');
    const textarea = host().querySelector<HTMLTextAreaElement>('textarea');
    if (textarea === null) {
      throw new Error('The screen renders no Bio textarea');
    }
    expect(textarea.value).toBe('I work at state street');
    // The account line names the session's account — the screen's proof
    // that the session is the face it shows.
    expect(host().querySelector('strong')?.textContent).toBe('jake');
  });

  it('stays silent until a submit attempt, then speaks per field', async () => {
    await boot();

    // A visitor who cleared the fields is never scolded before acting:
    // errors are feedback on a submit attempt, not on render.
    typeInto('Username', '');
    typeInto('Email', '');

    expect(host().textContent).not.toContain('required');

    await submit();

    expect(host().textContent).toContain('A username is required.');
    expect(host().textContent).toContain('An email address is required.');
    // An invalid form never travels: no update was sent, the session is
    // untouched.
    expect(fake.updates).toHaveLength(0);
    expect(TestBed.inject(SessionService).user()).toEqual(accountFixture);
  });

  it('updates the account and the session carries the updated User', async () => {
    await boot();

    // The visitor edits credentials and public identity; the screen sends
    // exactly the contract's UpdateUser shape — the typed password travels,
    // the blank image field travels as null — and the API's canonical User
    // replaces the stored session User, so the account line shows the new
    // name (ticket 13's Profile page reads this same session).
    typeInto('Username', 'jakejr');
    typeInto('Password', 'newsecret');
    typeIntoBio('I work at state street and beyond');

    await submit();

    expect(fake.updates).toEqual([
      {
        username: 'jakejr',
        email: 'jake@jake.jake',
        password: 'newsecret',
        bio: 'I work at state street and beyond',
        image: null,
      },
    ]);
    expect(TestBed.inject(SessionService).user()).toEqual(updatedAccountFixture);
    expect(host().querySelector('strong')?.textContent).toBe('jakejr');
    expect(host().textContent).toContain('Your account details are updated.');
  });

  it('sends no password when the visitor left it blank', async () => {
    await boot();

    // Blank means "keep the current password" — the API rejects blank
    // passwords, so the field must not travel at all.
    typeIntoBio('I work at state street and beyond');

    await submit();

    expect(fake.updates).toEqual([
      {
        username: 'jake',
        email: 'jake@jake.jake',
        bio: 'I work at state street and beyond',
        image: null,
      },
    ]);
    expect(TestBed.inject(SessionService).user()).toEqual(updatedAccountFixture);
  });

  it('shows mapped API failures on the fields they name', async () => {
    await boot();

    // A rejected update arrives mapped onto the fields the visitor can fix —
    // every field the update form owns, plus the screen's proof that the
    // session stays as it was when the API refuses.
    fake.updateOutcome = Promise.reject(
      new ApiTransportError([
        { field: 'username', message: 'That username has already been taken.' },
        { field: 'email', message: 'That email address has already been taken.' },
        { field: 'password', message: 'That password is too short.' },
      ]),
    );
    typeInto('Password', 'short');

    await submit();

    expect(host().textContent).toContain('That username has already been taken.');
    expect(host().textContent).toContain('That email address has already been taken.');
    expect(host().textContent).toContain('That password is too short.');
    expect(TestBed.inject(SessionService).user()).toEqual(accountFixture);
    expect(host().textContent).not.toContain('Your account details are updated.');
  });

  it('speaks once when the service could not be reached', async () => {
    await boot();

    // A failure that never reached the API has no field to land on: one
    // honest voice at the form's root.
    fake.updateOutcome = Promise.reject(new Error('socket hang up'));

    await submit();

    expect(host().textContent).toContain('The service could not be reached. Try again.');
    expect(TestBed.inject(SessionService).user()).toEqual(accountFixture);
  });

  it('yields the submit button while the update is in flight', async () => {
    await boot();

    let resolveUpdate: (user: components['schemas']['User']) => void = () => {};
    fake.updateOutcome = new Promise<components['schemas']['User']>((resolve) => {
      resolveUpdate = resolve;
    });
    typeIntoBio('I work at state street and beyond');

    submitButton().click();
    await fixture.whenStable();
    fixture.detectChanges();
    // The request travels: a second press would update twice.
    expect(submitButton().disabled).toBe(true);

    resolveUpdate(updatedAccountFixture);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(TestBed.inject(SessionService).user()).toEqual(updatedAccountFixture);
  });

  it('starts empty and reports the read failure when the account read never lands', async () => {
    // The read fails before the screen boots: the form starts empty and says
    // so. The update still travels — the read's failure tells us nothing
    // about the write — and the blank identity fields travel as null.
    fake.currentUserOutcome = Promise.reject(new Error('socket hang up'));
    await boot();

    expect(inputValue('Username')).toBe('');
    expect(inputValue('Email')).toBe('');
    expect(host().textContent).toContain('We could not load your account.');

    typeInto('Username', 'jakejr');
    typeInto('Email', 'jake@jake.jake');
    await submit();

    expect(fake.updates).toEqual([
      { username: 'jakejr', email: 'jake@jake.jake', bio: null, image: null },
    ]);
    expect(TestBed.inject(SessionService).user()).toEqual(updatedAccountFixture);
    // The read's complaint is stale the moment the update lands: it goes.
    expect(host().textContent).not.toContain('We could not load your account.');
  });

  it('logs out: the session ends and the account line goes with it', async () => {
    await boot();

    // Logout lives on the settings page, per the canonical RealWorld shape:
    // it ends the session client-side (the API has no revoke endpoint) and
    // lands the visitor on home — where the shell re-offers its signed-out
    // navigation (proven at the shell level in app.spec).
    expect(logoutButton().textContent).toBe('Log out');

    logoutButton().click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(TestBed.inject(SessionService).user()).toBeNull();
    expect(localStorage.getItem('rw-session')).toBeNull();
    expect(TestBed.inject(Router).url).toBe('/');
    // The screen's session face is gone with the session: the account line
    // rendered nothing once the signal went null.
    expect(host().querySelector('strong')).toBeNull();
  });

  it('has no axe violations', async () => {
    await boot();
    expect(await axe(host())).toHaveNoViolations();
  });
});
