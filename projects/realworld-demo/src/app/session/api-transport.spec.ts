import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError, type Observable } from 'rxjs';
import type { components } from '../../../../../contracts/api';
import { ApiTransport, ApiTransportError, type ApiFailure } from './api-transport';
import { SessionService } from './session';

// Contract-typed fixtures (ADR 0002): the transport's inputs and outputs are
// the contract's exact shapes, so the fixtures carry no invented fields.
const userFixture: components['schemas']['User'] = {
  email: 'jake@jake.jake',
  token: 'token_0162c29ee88663f7d35d8cfa43bd8258',
  username: 'jake',
  bio: null,
  image: null,
};

const newUserFixture: components['schemas']['NewUser'] = {
  username: 'jake',
  email: 'jake@jake.jake',
  password: 'jakejake',
};

const loginUserFixture: components['schemas']['LoginUser'] = {
  email: 'jake@jake.jake',
  password: 'jakejake',
};

/** What the transport actually put on the wire, as the fake saw it. */
interface SentRequest {
  url: string;
  body: unknown;
  headers: { Authorization: string } | undefined;
}

/**
 * The transport's one fake: an HttpClient that records what was sent and
 * replays a canned response. The transport is the seam — nothing beneath it
 * (no fetch, no XHR, no socket) is faked or touched, so the specs assert the
 * wire itself: URL, envelope body, Authorization header, error mapping.
 */
class FakeHttpClient {
  readonly sent: SentRequest[] = [];
  response: Observable<unknown>;

  constructor() {
    this.response = of(null);
  }

  post<T>(
    url: string,
    body: unknown,
    options?: { headers?: { Authorization: string } },
  ): Observable<T> {
    this.sent.push({ url, body, headers: options?.headers });
    return this.response as Observable<T>;
  }
}

/**
 * Await a rejection and narrow it to the transport's error, or fail loudly:
 * a transport that resolved, or rejected with something else, is a broken
 * boundary and must not pass silently.
 */
async function rejectedWithTransportError(
  promise: Promise<components['schemas']['User']>,
): Promise<ApiTransportError> {
  const thrown = await promise.then(
    () => null,
    (error: unknown) => error,
  );
  if (thrown instanceof ApiTransportError) {
    return thrown;
  }
  throw new Error(`The transport did not reject with an ApiTransportError (got ${String(thrown)})`);
}

describe('ApiTransport', () => {
  let fake: FakeHttpClient;
  let transport: ApiTransport;

  beforeEach(async () => {
    localStorage.clear();
    fake = new FakeHttpClient();
    await TestBed.configureTestingModule({
      providers: [{ provide: HttpClient, useValue: fake }],
    }).compileComponents();
    transport = TestBed.inject(ApiTransport);
  });

  /** The single request the transport sent, or a loud failure. */
  function onlyRequest(): SentRequest {
    const [request] = fake.sent;
    if (request === undefined) {
      throw new Error('The transport sent no request');
    }
    return request;
  }

  it('registers through the users endpoint with the envelope body, and returns the User', async () => {
    fake.response = of({ user: userFixture });
    const user = await transport.register(newUserFixture);
    expect(user).toEqual(userFixture);
    const request = onlyRequest();
    expect(request.url).toBe('https://api.realworld.show/api/users');
    expect(request.body).toEqual({ user: newUserFixture });
    // Signed out: there is no token to inject, and none may be invented.
    expect(request.headers?.Authorization).toBeUndefined();
  });

  it('signs in through the login endpoint with the envelope body, and returns the User', async () => {
    fake.response = of({ user: userFixture });
    const user = await transport.signIn(loginUserFixture);
    expect(user).toEqual(userFixture);
    const request = onlyRequest();
    expect(request.url).toBe('https://api.realworld.show/api/users/login');
    expect(request.body).toEqual({ user: loginUserFixture });
  });

  it('injects the session token as a Token header once signed in', async () => {
    // The token is opaque (glossary: User) — the scheme is `Token`, never
    // `Bearer`, and the exact stored string is what goes on the wire.
    TestBed.inject(SessionService).signIn(userFixture);
    fake.response = of({ user: userFixture });
    await transport.register(newUserFixture);
    expect(onlyRequest().headers?.Authorization).toBe(`Token ${userFixture.token}`);
  });

  it('maps a taken username onto the username field', async () => {
    fake.response = throwError(
      () =>
        new HttpErrorResponse({
          status: 409,
          statusText: 'Conflict',
          error: { errors: { username: ['has already been taken'] } },
        }),
    );
    const error = await rejectedWithTransportError(transport.register(newUserFixture));
    const failures: readonly ApiFailure[] = error.failures;
    expect(failures).toEqual([{ field: 'username', message: 'has already been taken' }]);
  });

  it('maps a taken email onto the email field', async () => {
    fake.response = throwError(
      () =>
        new HttpErrorResponse({
          status: 409,
          statusText: 'Conflict',
          error: { errors: { email: ['has already been taken'] } },
        }),
    );
    const error = await rejectedWithTransportError(transport.register(newUserFixture));
    expect(error.failures).toEqual([{ field: 'email', message: 'has already been taken' }]);
  });

  it('maps the login credentials failure onto the password field', async () => {
    // The API's own message ("invalid") does not tell the visitor what to
    // fix; the mapped failure must.
    fake.response = throwError(
      () =>
        new HttpErrorResponse({
          status: 401,
          statusText: 'Unauthorized',
          error: { errors: { credentials: ['invalid'] } },
        }),
    );
    const error = await rejectedWithTransportError(transport.signIn(loginUserFixture));
    expect(error.failures).toEqual([{ field: 'password', message: 'Email or password is wrong.' }]);
  });

  it('falls back to the API message for an error key it does not know', async () => {
    fake.response = throwError(
      () =>
        new HttpErrorResponse({
          status: 422,
          statusText: 'Unprocessable Entity',
          error: { errors: { somethingElse: ['the account is frozen'] } },
        }),
    );
    const error = await rejectedWithTransportError(transport.register(newUserFixture));
    expect(error.failures).toEqual([{ field: null, message: 'the account is frozen' }]);
  });

  it('speaks for an error key that carries no messages', async () => {
    fake.response = throwError(
      () =>
        new HttpErrorResponse({
          status: 422,
          statusText: 'Unprocessable Entity',
          error: { errors: { username: [] } },
        }),
    );
    const error = await rejectedWithTransportError(transport.register(newUserFixture));
    expect(error.failures).toEqual([
      { field: 'username', message: 'The service rejected the request.' },
    ]);
  });

  it('speaks for an error response without an error envelope', async () => {
    // A 500 with no body still needs a voice: the status is the only detail.
    fake.response = throwError(
      () => new HttpErrorResponse({ status: 500, statusText: 'Internal Server Error' }),
    );
    const error = await rejectedWithTransportError(transport.register(newUserFixture));
    expect(error.failures).toEqual([
      { field: null, message: 'The service returned an error (status 500).' },
    ]);
  });

  it('passes an Error that is not an HTTP failure through untouched', async () => {
    const original = new Error('socket hang up');
    fake.response = throwError(() => original);
    const thrown = await transport.register(newUserFixture).then(
      () => null,
      (error: unknown) => error,
    );
    expect(thrown).toBe(original);
  });

  it('wraps a non-Error failure into one', async () => {
    fake.response = throwError(() => 'the socket said nothing');
    const thrown = await transport.register(newUserFixture).then(
      () => null,
      (error: unknown) => error,
    );
    expect(thrown).toBeInstanceOf(Error);
    expect((thrown as Error).message).toBe('the socket said nothing');
  });
});

/**
 * The transport's GET side of the fake: records the URL and headers it sent
 * and replays a canned response — the article domain reads, the auth domain
 * writes, and this file's original fake only ever wrote.
 */
class FakeGetHttpClient {
  /** What the transport actually put on the wire, as the fake saw it. */
  readonly sent: { url: string; headers: { Authorization: string } | undefined }[] = [];
  response: Observable<unknown> = of(null);

  get<T>(url: string, options?: { headers?: { Authorization: string } }): Observable<T> {
    this.sent.push({ url, headers: options?.headers });
    return this.response as Observable<T>;
  }
}

// Contract-typed fixture (ADR 0002): the Article the article domain reads is
// the contract's exact full shape — body included (the list shape carries
// none), author carried as the nested Profile.
const articleFixture: components['schemas']['Article'] = {
  slug: 'how-to-npm',
  title: 'How to npm',
  description: 'Everything about publishing packages.',
  body: '# How to npm\n\nPublish with `npm publish`.',
  tagList: ['npm'],
  createdAt: '2026-12-20T09:00:00.000Z',
  updatedAt: '2026-12-20T09:00:00.000Z',
  favorited: false,
  favoritesCount: 3,
  author: { username: 'jake', bio: null, image: null, following: false },
};

describe('ApiTransport — article domain (ticket 08)', () => {
  let fake: FakeGetHttpClient;
  let transport: ApiTransport;

  beforeEach(async () => {
    localStorage.clear();
    fake = new FakeGetHttpClient();
    await TestBed.configureTestingModule({
      providers: [{ provide: HttpClient, useValue: fake }],
    }).compileComponents();
    transport = TestBed.inject(ApiTransport);
  });

  /** The single request the transport sent, or a loud failure. */
  function onlyRequest(): { url: string; headers: { Authorization: string } | undefined } {
    const [request] = fake.sent;
    if (request === undefined) {
      throw new Error('The transport sent no request');
    }
    return request;
  }

  it('fetches the Article by slug and unwraps the envelope', async () => {
    fake.response = of({ article: articleFixture });
    const article = await transport.getArticle('how-to-npm');
    // The generated types do not carry the wrapper: the transport unwraps it.
    expect(article).toEqual(articleFixture);
    const request = onlyRequest();
    expect(request.url).toBe('https://api.realworld.show/api/articles/how-to-npm');
    // Signed out: there is no token to inject, and none may be invented.
    expect(request.headers?.Authorization).toBeUndefined();
  });

  it('carries the session token on the article read once signed in', async () => {
    // The same one typed door signs every request out: the token rides the
    // GET exactly as it rides the POSTs (opaque, `Token`, never `Bearer`).
    TestBed.inject(SessionService).signIn(userFixture);
    fake.response = of({ article: articleFixture });
    await transport.getArticle('how-to-npm');
    expect(onlyRequest().headers?.Authorization).toBe(`Token ${userFixture.token}`);
  });

  it('rejects a missing Article through the same error door', async () => {
    fake.response = throwError(
      () =>
        new HttpErrorResponse({
          status: 404,
          statusText: 'Not Found',
          error: { errors: { resource: ['not found'] } },
        }),
    );
    const error = await transport.getArticle('no-such-article').then(
      () => null,
      (thrown: unknown) => thrown,
    );
    if (!(error instanceof ApiTransportError)) {
      throw new Error(
        `The transport did not reject with an ApiTransportError (got ${String(error)})`,
      );
    }
    expect(error.failures).toEqual([{ field: null, message: 'not found' }]);
  });
});
