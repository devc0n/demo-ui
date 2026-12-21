import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Component } from '@angular/core';
import { axe } from 'vitest-axe';
import type { components } from '../../../../../contracts/api';
import { RegisterScreen } from './register-screen';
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

/** The screen lands on the home route after a successful registration. */
@Component({ selector: 'rw-home-stub', template: '<h1>RealWorld demo</h1>' })
class HomeStub {}

/**
 * The transport's one fake — the transport boundary (the acceptance criterion
 * fakes only the boundary). register records what the screen sent and
 * replays the outcome the test arms; signIn throws loudly, because the
 * sign-up screen registers and must never sign anyone in. The `satisfies`
 * at the injection site keeps the fake in lockstep with the transport's
 * public surface, so a drifted contract fails here, not in the browser.
 */
class FakeTransport {
  /** The credentials the screen sent to register, in order. */
  readonly registered: components['schemas']['NewUser'][] = [];

  /** The outcome the test arms for register; defaults to the fixture's User. */
  registerOutcome: Promise<components['schemas']['User']> = Promise.resolve(userFixture);

  register(credentials: components['schemas']['NewUser']): Promise<components['schemas']['User']> {
    this.registered.push(credentials);
    return this.registerOutcome;
  }

  signIn(): Promise<components['schemas']['User']> {
    throw new Error('The sign-up screen must never sign in');
  }
}

describe('RegisterScreen', () => {
  let fake: FakeTransport;
  let fixture: ComponentFixture<RegisterScreen>;

  beforeEach(async () => {
    localStorage.clear();
    fake = new FakeTransport();
    await TestBed.configureTestingModule({
      imports: [RegisterScreen],
      providers: [
        provideRouter([{ path: '', component: HomeStub }]),
        {
          provide: ApiTransport,
          useValue: fake satisfies Pick<ApiTransport, 'register' | 'signIn'>,
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(RegisterScreen);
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

  /** Fill the three fields with the fixture's credentials. */
  function typeValidCredentials(): void {
    typeInto('Username', 'jake');
    typeInto('Email', 'jake@jake.jake');
    typeInto('Password', 'jakejake');
  }

  it('stays silent until a submit attempt, then speaks per field', async () => {
    // Before any attempt the fields owe nothing — errors are feedback on
    // action, not scolding on render.
    expect(host().textContent).not.toContain('required');

    await submit();

    expect(host().textContent).toContain('A username is required.');
    expect(host().textContent).toContain('An email address is required.');
    expect(host().textContent).toContain('A password is required.');
    // An invalid form never travels: the transport stays untouched, the
    // session stays signed out.
    expect(fake.registered).toHaveLength(0);
    expect(TestBed.inject(SessionService).user()).toBeNull();
  });

  it('holds the form for an email address that is not an address', async () => {
    typeInto('Username', 'jake');
    typeInto('Email', 'jake');
    typeInto('Password', 'jakejake');

    await submit();

    expect(host().textContent).toContain('That email address is not valid.');
    expect(host().textContent).not.toContain('is required');
    expect(fake.registered).toHaveLength(0);
  });

  it('registers the typed credentials and lands signed in', async () => {
    typeValidCredentials();

    await submit();

    // The screen sends exactly what the visitor typed — the envelope and
    // the wire are the transport's concern, not this screen's.
    expect(fake.registered).toEqual([
      { username: 'jake', email: 'jake@jake.jake', password: 'jakejake' },
    ]);
    expect(TestBed.inject(SessionService).user()).toEqual(userFixture);
    expect(TestBed.inject(Router).url).toBe('/');
    expect(host().textContent).not.toContain('required');
  });

  it('shows the API\u0027s mapped message when the username is taken', async () => {
    fake.registerOutcome = Promise.reject(
      new ApiTransportError([{ field: 'username', message: 'has already been taken' }]),
    );
    typeValidCredentials();

    await submit();

    // The mapped failure lands as visible text, and no session is created
    // for a registration the API refused.
    expect(host().textContent).toContain('has already been taken');
    expect(TestBed.inject(SessionService).user()).toBeNull();
  });

  it('yields the submit button while the request is in flight', async () => {
    let resolveRegistration: (user: components['schemas']['User']) => void = () => {};
    fake.registerOutcome = new Promise<components['schemas']['User']>((resolve) => {
      resolveRegistration = resolve;
    });
    typeValidCredentials();

    submitButton().click();
    await fixture.whenStable();
    fixture.detectChanges();
    // The request travels: a second press would register twice.
    expect(submitButton().disabled).toBe(true);

    resolveRegistration(userFixture);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(TestBed.inject(SessionService).user()).toEqual(userFixture);
  });

  it('has no axe violations', async () => {
    expect(await axe(host())).toHaveNoViolations();
  });
});
