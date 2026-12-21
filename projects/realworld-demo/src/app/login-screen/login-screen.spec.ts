import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Component } from '@angular/core';
import { axe } from 'vitest-axe';
import type { components } from '../../../../../contracts/api';
import { LoginScreen } from './login-screen';
import { ApiTransport, ApiTransportError } from '../session/api-transport';
import { SessionService } from '../session/session';

// Contract-typed fixtures (ADR 0002): the User the screen lands signed in as
// is the contract's exact shape — no invented fields.
const userFixture: components['schemas']['User'] = {
  email: 'jake@jake.jake',
  token: 'token_0162c29ee88663f7d35d8cfa43bd8258',
  username: 'jake',
  bio: null,
  image: null,
};

/** The screen lands on the home route after a successful sign-in. */
@Component({ selector: 'rw-home-stub', template: '<h1>RealWorld demo</h1>' })
class HomeStub {}

/**
 * The screen's one fake — the transport boundary. signIn records what the
 * screen sent and replays the outcome the test arms; register throws
 * loudly, because the sign-in screen signs in and never registers. The
 * `satisfies` at the injection site keeps the fake in lockstep with the
 * transport's public surface, so a drifted contract fails here, not in the
 * browser.
 */
class FakeTransport {
  /** The credentials the screen sent to sign in, in order. */
  readonly signedIn: components['schemas']['LoginUser'][] = [];

  /** The outcome the test arms for signIn; defaults to the fixture's User. */
  signInOutcome: Promise<components['schemas']['User']> = Promise.resolve(userFixture);

  signIn(credentials: components['schemas']['LoginUser']): Promise<components['schemas']['User']> {
    this.signedIn.push(credentials);
    return this.signInOutcome;
  }

  register(): Promise<components['schemas']['User']> {
    throw new Error('The sign-in screen must never register');
  }
}

describe('LoginScreen', () => {
  let fake: FakeTransport;
  let fixture: ComponentFixture<LoginScreen>;

  beforeEach(async () => {
    localStorage.clear();
    fake = new FakeTransport();
    await TestBed.configureTestingModule({
      imports: [LoginScreen],
      providers: [
        provideRouter([{ path: '', component: HomeStub }]),
        {
          provide: ApiTransport,
          useValue: fake satisfies Pick<ApiTransport, 'register' | 'signIn'>,
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(LoginScreen);
    fixture.detectChanges();
  });

  /** The screen's rendered root, as the assertions read it. */
  function host(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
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

  /** The submit button, or a loud failure — a missing button is a broken screen. */
  function submitButton(): HTMLButtonElement {
    const button = host().querySelector<HTMLButtonElement>('button[type="submit"]');
    if (button === null) {
      throw new Error('The screen renders no submit button');
    }
    return button;
  }

  /** Submit the form the way a visitor does: press the button, let the screen settle. */
  async function submit(): Promise<void> {
    submitButton().click();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** Fill the two fields with the fixture's credentials. */
  function typeValidCredentials(): void {
    typeInto('Email', 'jake@jake.jake');
    typeInto('Password', 'jakejake');
  }

  it('stays silent until a submit attempt, then speaks per field', async () => {
    // Before any attempt the fields owe nothing — errors are feedback on
    // action, not scolding on render.
    expect(host().textContent).not.toContain('required');

    await submit();

    expect(host().textContent).toContain('An email address is required.');
    expect(host().textContent).toContain('A password is required.');
    // An invalid form never travels: the transport stays untouched, the
    // session stays signed out.
    expect(fake.signedIn).toHaveLength(0);
    expect(TestBed.inject(SessionService).user()).toBeNull();
  });

  it('signs in the typed credentials and lands signed in', async () => {
    typeValidCredentials();

    await submit();

    // The screen sends exactly what the visitor typed — the envelope and
    // the wire are the transport's concern, not this screen's.
    expect(fake.signedIn).toEqual([{ email: 'jake@jake.jake', password: 'jakejake' }]);
    expect(TestBed.inject(SessionService).user()).toEqual(userFixture);
    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('shows the mapped credential failure on the password field', async () => {
    // Wrong credentials arrive mapped onto the field the visitor can fix
    // (the password); the screen renders them, and creates no session.
    fake.signInOutcome = Promise.reject(
      new ApiTransportError([{ field: 'password', message: 'Email or password is wrong.' }]),
    );
    typeValidCredentials();

    await submit();

    expect(host().textContent).toContain('Email or password is wrong.');
    expect(TestBed.inject(SessionService).user()).toBeNull();
  });

  it('speaks once when the service could not be reached', async () => {
    // A failure that never reached the API has no field to land on: one
    // honest voice at the form's root.
    fake.signInOutcome = Promise.reject(new Error('socket hang up'));
    typeValidCredentials();

    await submit();

    expect(host().textContent).toContain('The service could not be reached. Try again.');
    expect(TestBed.inject(SessionService).user()).toBeNull();
  });

  it('yields the submit button while the request is in flight', async () => {
    let resolveSignIn: (user: components['schemas']['User']) => void = () => {};
    fake.signInOutcome = new Promise<components['schemas']['User']>((resolve) => {
      resolveSignIn = resolve;
    });
    typeValidCredentials();

    submitButton().click();
    await fixture.whenStable();
    fixture.detectChanges();
    // The request travels: a second press would sign in twice.
    expect(submitButton().disabled).toBe(true);

    resolveSignIn(userFixture);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(TestBed.inject(SessionService).user()).toEqual(userFixture);
  });

  it('has no axe violations', async () => {
    expect(await axe(host())).toHaveNoViolations();
  });
});
