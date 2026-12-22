import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError, type Observable } from 'rxjs';
import type { components, operations } from '../../../../../contracts/api';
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

const profileFixture: components['schemas']['Profile'] = {
  username: 'jake',
  bio: 'A Profile worth reading.',
  image: 'https://api.realworld.show/images/jake.jpg',
  following: false,
};

// The account after an update from the settings screen (ticket 12): the
// public identity has changed; the token stays the session's own.
const updatedUserFixture: components['schemas']['User'] = {
  email: 'jake@jake.jake',
  token: 'token_0162c29ee88663f7d35d8cfa43bd8258',
  username: 'jake',
  bio: 'I work at state street',
  image: 'https://example.com/jake.png',
};

// The list shape is narrower than the schema's Article (no `body` per item);
// deriving from the operation keeps the fixture honest about that delta
// (the pattern contracts/api-consumer.ts records).
type ArticleListResponse =
  operations['GetArticles']['responses']['200']['content']['application/json'];

const articleListFixture: ArticleListResponse = {
  articles: [
    {
      slug: 'how-to-opinate-a-polar-bear',
      title: 'How to opinate a polar bear',
      description: 'A fun quest for the whole family.',
      tagList: ['opinating', 'polarbears'],
      createdAt: '2026-12-21T10:00:00.000Z',
      updatedAt: '2026-12-21T10:00:00.000Z',
      favorited: false,
      favoritesCount: 0,
      author: { username: 'jake', bio: null, image: null, following: false },
    },
  ],
  articlesCount: 1,
};

const articleFixture: components['schemas']['Article'] = {
  slug: 'how-to-build-an-editor',
  title: 'How to build an editor',
  description: 'A field-by-field guide to the article editor.',
  body: 'Every form starts with a model.',
  tagList: ['editor', 'angular'],
  createdAt: '2026-12-20T09:00:00.000Z',
  updatedAt: '2026-12-20T09:00:00.000Z',
  favorited: false,
  favoritesCount: 0,
  author: { username: 'jake', bio: null, image: null, following: false },
};

const newArticleFixture: components['schemas']['NewArticle'] = {
  title: 'How to build an editor',
  description: 'A field-by-field guide to the article editor.',
  body: 'Every form starts with a model.',
  tagList: ['editor', 'angular'],
};

// The Comment the conversation runs on (ADR 0002): the contract's exact
// shape — the author rides inside as a Profile, the way Comments name
// their authors (glossary).
const commentFixture: components['schemas']['Comment'] = {
  id: 1,
  createdAt: '2026-12-21T10:00:00.000Z',
  updatedAt: '2026-12-21T10:00:00.000Z',
  body: 'A first comment.',
  author: { username: 'jake', bio: null, image: null, following: false },
};

const newCommentFixture: components['schemas']['NewComment'] = {
  body: 'A first comment.',
};

// Every error response is the contract's one loose GenericErrorModel: keys
// identify the field/resource, the values are the API's own words. Each
// envelope fixture below carries the annotation as its compile-time drift
// guard: when the generated schema moves, the fixtures stop compiling —
// the pattern contracts/api-consumer.ts records for typed fixtures.
type GenericErrorModel = components['schemas']['GenericErrorModel'];

const takenUsernameErrorFixture: GenericErrorModel = {
  errors: { username: ['has already been taken'] },
};

const takenEmailErrorFixture: GenericErrorModel = {
  errors: { email: ['has already been taken'] },
};

const invalidCredentialsErrorFixture: GenericErrorModel = {
  errors: { credentials: ['invalid'] },
};

const unrecognizedKeyErrorFixture: GenericErrorModel = {
  errors: { somethingElse: ['the account is frozen'] },
};

const messagelessErrorFixture: GenericErrorModel = {
  errors: { username: [] },
};

const invalidTagErrorFixture: GenericErrorModel = {
  errors: { tag: ['is invalid'] },
};

const forbiddenArticleErrorFixture: GenericErrorModel = {
  errors: { article: ['is forbidden'] },
};

const missingTokenErrorFixture: GenericErrorModel = {
  errors: { token: ['is missing'] },
};

const unclaimedUsernameErrorFixture: GenericErrorModel = {
  errors: { username: ['is not taken'] },
};

const missingResourceErrorFixture: GenericErrorModel = {
  errors: { resource: ['not found'] },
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

  put<T>(
    url: string,
    body: unknown,
    options?: { headers?: { Authorization: string } },
  ): Observable<T> {
    this.sent.push({ url, body, headers: options?.headers });
    return this.response as Observable<T>;
  }

  get<T>(url: string, options?: { headers?: { Authorization: string } }): Observable<T> {
    // A GET travels without a body; the record keeps one shape for both verbs.
    this.sent.push({ url, body: undefined, headers: options?.headers });
    return this.response as Observable<T>;
  }
  delete<T>(url: string, options?: { headers?: { Authorization: string } }): Observable<T> {
    // A DELETE travels without a body; the record keeps one shape for all verbs.
    this.sent.push({ url, body: undefined, headers: options?.headers });
    return this.response as Observable<T>;
  }
}

/**
 * Await a rejection and narrow it to the transport's error, or fail loudly:
 * a transport that resolved, or rejected with something else, is a broken
 * boundary and must not pass silently.
 */
async function rejectedWithTransportError<T>(promise: Promise<T>): Promise<ApiTransportError> {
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
          error: takenUsernameErrorFixture,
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
          error: takenEmailErrorFixture,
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
          error: invalidCredentialsErrorFixture,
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
          error: unrecognizedKeyErrorFixture,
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
          error: messagelessErrorFixture,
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

  // --- feed domain (ticket 07) ---

  it('lists a page of Articles with the pagination parameters on the wire', async () => {
    fake.response = of(articleListFixture);
    const page = await transport.listArticles({ offset: 0, limit: 20 });
    // The envelope is the payload itself — no wrapper to unwrap.
    expect(page).toEqual(articleListFixture);
    const request = onlyRequest();
    expect(request.url).toBe('https://api.realworld.show/api/articles?offset=0&limit=20');
    // Signed out: the global list travels without a token, and none is invented.
    expect(request.headers?.Authorization).toBeUndefined();
  });

  it('carries the Tag filter on the list query', async () => {
    fake.response = of(articleListFixture);
    await transport.listArticles({ tag: 'polarbears', offset: 10, limit: 20 });
    expect(onlyRequest().url).toBe(
      'https://api.realworld.show/api/articles?offset=10&limit=20&tag=polarbears',
    );
  });

  it('lists the personal Feed from the feed endpoint, with the session token', async () => {
    // The Feed endpoint requires the session (glossary: Feed): the token the
    // transport injects is the same opaque `Token` scheme as everywhere else.
    TestBed.inject(SessionService).signIn(userFixture);
    fake.response = of(articleListFixture);
    const page = await transport.listFeed({ offset: 20, limit: 20 });
    expect(page).toEqual(articleListFixture);
    const request = onlyRequest();
    expect(request.url).toBe('https://api.realworld.show/api/articles/feed?offset=20&limit=20');
    expect(request.headers?.Authorization).toBe(`Token ${userFixture.token}`);
  });

  it('lists the available Tags', async () => {
    fake.response = of({ tags: ['opinating', 'polarbears'] });
    const tags = await transport.listTags();
    expect(tags).toEqual(['opinating', 'polarbears']);
    expect(onlyRequest().url).toBe('https://api.realworld.show/api/tags');
  });

  it('maps a failed list request the same way as any other call', async () => {
    fake.response = throwError(
      () =>
        new HttpErrorResponse({
          status: 422,
          statusText: 'Unprocessable Entity',
          error: invalidTagErrorFixture,
        }),
    );
    const error = await rejectedWithTransportError(
      transport.listArticles({ offset: 0, limit: 20 }),
    );
    expect(error.failures).toEqual([{ field: null, message: 'is invalid' }]);
  });

  // --- editor domain (ticket 10) ---

  it('fetches one article by slug and returns the Article', async () => {
    fake.response = of({ article: articleFixture });
    const article = await transport.getArticle('how-to-build-an-editor');
    expect(article).toEqual(articleFixture);
    const request = onlyRequest();
    expect(request.url).toBe('https://api.realworld.show/api/articles/how-to-build-an-editor');
    // A plain GET carries no body.
    expect(request.body).toBeUndefined();
    // Signed out: there is no token to inject, and none may be invented.
    expect(request.headers?.Authorization).toBeUndefined();
  });

  it('publishes a new article through the articles endpoint, carrying the session token', async () => {
    // The token is opaque (glossary: User): publishing travels under `Token`,
    // and the draft rides in the contract's envelope.
    TestBed.inject(SessionService).signIn(userFixture);
    fake.response = of({ article: articleFixture });
    const article = await transport.createArticle(newArticleFixture);
    expect(article).toEqual(articleFixture);
    const request = onlyRequest();
    expect(request.url).toBe('https://api.realworld.show/api/articles');
    expect(request.body).toEqual({ article: newArticleFixture });
    expect(request.headers?.Authorization).toBe(`Token ${userFixture.token}`);
  });

  it('revises the article under its slug with the envelope body', async () => {
    const changes: components['schemas']['UpdateArticle'] = { title: 'A revised title' };
    fake.response = of({ article: articleFixture });
    const article = await transport.updateArticle('how-to-build-an-editor', changes);
    expect(article).toEqual(articleFixture);
    const request = onlyRequest();
    expect(request.url).toBe('https://api.realworld.show/api/articles/how-to-build-an-editor');
    expect(request.body).toEqual({ article: changes });
  });

  it('maps an article rejection onto a fieldless failure', async () => {
    // An article's error keys are not sign-in form fields: the failure
    // belongs to the whole request, and speaks without a field.
    fake.response = throwError(
      () =>
        new HttpErrorResponse({
          status: 403,
          statusText: 'Forbidden',
          error: forbiddenArticleErrorFixture,
        }),
    );
    const error = await rejectedWithTransportError(
      transport.updateArticle('how-to-build-an-editor', { title: 'x' }),
    );
    expect(error.failures).toEqual([{ field: null, message: 'is forbidden' }]);
  });

  // --- account domain (ticket 12: the settings screen) ---

  it('reads the current User from the user endpoint, carrying the session token', async () => {
    // The settings screen starts from the canonical account (GET /user):
    // the envelope arrives, the transport unwraps it, and the token goes
    // on the wire exactly as stored — opaque, under the `Token` scheme.
    TestBed.inject(SessionService).signIn(userFixture);
    fake.response = of({ user: updatedUserFixture });
    const user = await transport.getCurrentUser();
    expect(user).toEqual(updatedUserFixture);
    const request = onlyRequest();
    expect(request.url).toBe('https://api.realworld.show/api/user');
    expect(request.headers?.Authorization).toBe(`Token ${userFixture.token}`);
  });

  it('maps a stale-token failure on the current-user read onto the form root', async () => {
    // An invalid token is the API's way of saying the session no longer
    // works; the envelope key has no form field, so the failure speaks
    // with the API's own message at the root.
    TestBed.inject(SessionService).signIn(userFixture);
    fake.response = throwError(
      () =>
        new HttpErrorResponse({
          status: 401,
          statusText: 'Unauthorized',
          error: missingTokenErrorFixture,
        }),
    );
    const error = await rejectedWithTransportError(transport.getCurrentUser());
    expect(error.failures).toEqual([{ field: null, message: 'is missing' }]);
  });

  it('updates the account through the user endpoint with the envelope body', async () => {
    // The settings update (PUT /user) travels enveloped — { "user": … } —
    // and the response's canonical User is what the session stores.
    TestBed.inject(SessionService).signIn(userFixture);
    fake.response = of({ user: updatedUserFixture });
    const changes: components['schemas']['UpdateUser'] = {
      username: 'jake',
      email: 'jake@jake.jake',
      bio: 'I work at state street',
      image: 'https://example.com/jake.png',
    };
    const user = await transport.updateUser(changes);
    expect(user).toEqual(updatedUserFixture);
    const request = onlyRequest();
    expect(request.url).toBe('https://api.realworld.show/api/user');
    expect(request.body).toEqual({ user: changes });
    expect(request.headers?.Authorization).toBe(`Token ${userFixture.token}`);
  });

  it('maps a taken-username failure from the update onto the username field', async () => {
    // A rejected update arrives mapped onto the field the visitor can fix,
    // the same way a rejected registration does.
    TestBed.inject(SessionService).signIn(userFixture);
    fake.response = throwError(
      () =>
        new HttpErrorResponse({
          status: 422,
          statusText: 'Unprocessable Entity',
          error: takenUsernameErrorFixture,
        }),
    );
    const error = await rejectedWithTransportError(transport.updateUser({ username: 'jake' }));
    expect(error.failures).toEqual([{ field: 'username', message: 'has already been taken' }]);
  });

  // --- profile domain (ticket 13) ---

  it('reads a Profile from the profiles endpoint, unwrapping the envelope', async () => {
    // The response carries the Profile inside its envelope; the transport
    // unwraps it, so callers only ever see the Profile itself.
    fake.response = of({ profile: profileFixture });
    const profile = await transport.getProfile('jake');
    expect(profile).toEqual(profileFixture);
    const request = onlyRequest();
    expect(request.url).toBe('https://api.realworld.show/api/profiles/jake');
    // Signed out: the endpoint's auth is optional — no token to inject,
    // and none may be invented.
    expect(request.headers?.Authorization).toBeUndefined();
  });

  it('carries the session token on a Profile read once signed in', async () => {
    TestBed.inject(SessionService).signIn(userFixture);
    fake.response = of({ profile: profileFixture });
    await transport.getProfile('julia');
    expect(onlyRequest().url).toBe('https://api.realworld.show/api/profiles/julia');
    expect(onlyRequest().headers?.Authorization).toBe(`Token ${userFixture.token}`);
  });

  it('maps a failed Profile read the same way as any other call', async () => {
    fake.response = throwError(
      () =>
        new HttpErrorResponse({
          status: 404,
          statusText: 'Not Found',
          error: unclaimedUsernameErrorFixture,
        }),
    );
    const error = await rejectedWithTransportError(transport.getProfile('ghost'));
    // The error mapping is the same everywhere: the username key pins the
    // failure to the username field, whatever call it arrived on.
    expect(error.failures).toEqual([{ field: 'username', message: 'is not taken' }]);
  });

  it('carries the author filter for a Profile written list', async () => {
    // The contract has no /profiles/:username/articles endpoint: a Profile's
    // written Articles travel the list endpoint's author filter.
    fake.response = of(articleListFixture);
    const page = await transport.listArticles({ author: 'jake', offset: 0, limit: 20 });
    expect(page).toEqual(articleListFixture);
    expect(onlyRequest().url).toBe(
      'https://api.realworld.show/api/articles?offset=0&limit=20&author=jake',
    );
  });

  it('carries the favorited filter for a Profile favorites list', async () => {
    fake.response = of(articleListFixture);
    await transport.listArticles({ favorited: 'julia', offset: 20, limit: 20 });
    expect(onlyRequest().url).toBe(
      'https://api.realworld.show/api/articles?offset=20&limit=20&favorited=julia',
    );
  });

  // --- engagement domain (ticket 09) ---

  it('lists the Comments of an Article from the comments endpoint', async () => {
    // Reading the conversation asks for no session — the contract marks the
    // comments GET auth-optional — so the list travels without a token.
    fake.response = of({ comments: [commentFixture] });
    const comments = await transport.listComments('how-to-npm');
    expect(comments).toEqual([commentFixture]);
    const request = onlyRequest();
    expect(request.url).toBe('https://api.realworld.show/api/articles/how-to-npm/comments');
    expect(request.body).toBeUndefined();
    expect(request.headers?.Authorization).toBeUndefined();
  });

  it('creates a Comment through the comments endpoint with the envelope body, carrying the session token', async () => {
    // Writing a Comment requires the session (glossary: Comment): the body
    // rides in the contract's envelope — { "comment": … } — under the
    // opaque `Token` scheme, never `Bearer`.
    TestBed.inject(SessionService).signIn(userFixture);
    fake.response = of({ comment: commentFixture });
    const comment = await transport.createComment('how-to-npm', newCommentFixture);
    expect(comment).toEqual(commentFixture);
    const request = onlyRequest();
    expect(request.url).toBe('https://api.realworld.show/api/articles/how-to-npm/comments');
    expect(request.body).toEqual({ comment: newCommentFixture });
    expect(request.headers?.Authorization).toBe(`Token ${userFixture.token}`);
  });

  it('deletes a Comment through the comment endpoint, carrying the session token', async () => {
    // Retraction is a DELETE on the Comment's own endpoint — the id names
    // it on the wire, and the 204 carries no body to unwrap.
    TestBed.inject(SessionService).signIn(userFixture);
    fake.response = of(null);
    await transport.deleteComment('how-to-npm', 1);
    const request = onlyRequest();
    expect(request.url).toBe('https://api.realworld.show/api/articles/how-to-npm/comments/1');
    expect(request.body).toBeUndefined();
    expect(request.headers?.Authorization).toBe(`Token ${userFixture.token}`);
  });

  it('favorites an Article through the favorite endpoint, carrying the session token', async () => {
    // The Favorite POST carries no body; the response's Article carries
    // the updated favorited state and count (glossary: Favorite).
    TestBed.inject(SessionService).signIn(userFixture);
    fake.response = of({ article: articleFixture });
    const article = await transport.favoriteArticle('how-to-build-an-editor');
    expect(article).toEqual(articleFixture);
    const request = onlyRequest();
    expect(request.url).toBe(
      'https://api.realworld.show/api/articles/how-to-build-an-editor/favorite',
    );
    expect(request.body).toBeUndefined();
    expect(request.headers?.Authorization).toBe(`Token ${userFixture.token}`);
  });

  it('unfavorites an Article through the DELETE half of the favorite endpoint', async () => {
    // Undoing a Favorite is the same endpoint's DELETE; the response's
    // Article carries the undone state and count.
    TestBed.inject(SessionService).signIn(userFixture);
    fake.response = of({ article: articleFixture });
    const article = await transport.unfavoriteArticle('how-to-build-an-editor');
    expect(article).toEqual(articleFixture);
    const request = onlyRequest();
    expect(request.url).toBe(
      'https://api.realworld.show/api/articles/how-to-build-an-editor/favorite',
    );
    expect(request.body).toBeUndefined();
    expect(request.headers?.Authorization).toBe(`Token ${userFixture.token}`);
  });

  it('maps a rejected Comment the same way as any other call', async () => {
    // A Comment's error keys are not sign-in form fields: the failure
    // belongs to the whole request, and speaks without a field.
    fake.response = throwError(
      () =>
        new HttpErrorResponse({
          status: 404,
          statusText: 'Not Found',
          error: missingResourceErrorFixture,
        }),
    );
    const error = await rejectedWithTransportError(
      transport.createComment('no-such-article', newCommentFixture),
    );
    expect(error.failures).toEqual([{ field: null, message: 'not found' }]);
  });
});

/**
 * The article domain reads (ticket 08): the editor's tests above pin the
 * getArticle envelope, the wire and the silent authorization — this block
 * pins the two paths the article detail screen rides on top of them: the
 * session token on the read once signed in, and the rejection when the
 * Article does not exist (the screen answers one by saying so).
 */
describe('ApiTransport — article domain (ticket 08)', () => {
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

  it('carries the session token on the article read once signed in', async () => {
    // The same one typed door signs every request out: the token rides the
    // GET exactly as it rides the POSTs (opaque, `Token`, never `Bearer`).
    TestBed.inject(SessionService).signIn(userFixture);
    fake.response = of({ article: articleFixture });
    const article = await transport.getArticle(articleFixture.slug);
    expect(article).toEqual(articleFixture);
    const request = onlyRequest();
    expect(request.url).toBe(`https://api.realworld.show/api/articles/${articleFixture.slug}`);
    expect(request.headers?.Authorization).toBe(`Token ${userFixture.token}`);
  });

  it('rejects a missing Article through the same error door', async () => {
    fake.response = throwError(
      () =>
        new HttpErrorResponse({
          status: 404,
          statusText: 'Not Found',
          error: missingResourceErrorFixture,
        }),
    );
    const error = await rejectedWithTransportError(transport.getArticle('no-such-article'));
    expect(error.failures).toEqual([{ field: null, message: 'not found' }]);
  });
});

// The Profile after a follow (ticket 14): the same face, the Following held.
const followedProfileFixture: components['schemas']['Profile'] = {
  username: 'julia',
  bio: 'A writer worth following.',
  image: null,
  following: true,
};

// The Profile after an unfollow (ticket 14): the same face, the Following lifted.
const unfollowedProfileFixture: components['schemas']['Profile'] = {
  username: 'julia',
  bio: 'A writer worth following.',
  image: null,
  following: false,
};

/**
 * The Following relationship (ticket 14): following and unfollowing travel
 * the Profile's follow endpoint — POST to follow, DELETE to unfollow — and
 * the API answers with the updated Profile, its following flag flipped.
 * Both calls ride the session token (the endpoint requires it), travel
 * body-less (the contract's follow carries no request body), and a rejected
 * call answers through the same failure door as every other call.
 */
describe('ApiTransport — Following a Profile (ticket 14)', () => {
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

  it('follows a Profile through the follow endpoint, carrying the session token', async () => {
    // The POST travels body-less — the username names the Profile on the
    // wire — and the response's updated Profile is what the caller reflects.
    TestBed.inject(SessionService).signIn(userFixture);
    fake.response = of({ profile: followedProfileFixture });
    const profile = await transport.followProfile('julia');
    expect(profile).toEqual(followedProfileFixture);
    const request = onlyRequest();
    expect(request.url).toBe('https://api.realworld.show/api/profiles/julia/follow');
    expect(request.body).toBeUndefined();
    expect(request.headers?.Authorization).toBe(`Token ${userFixture.token}`);
  });

  it('unfollows a Profile through the same endpoint with DELETE, carrying the session token', async () => {
    // The unfollow travels DELETE — envelope-free, like every removal — and
    // the answer carries the Profile with the Following lifted.
    TestBed.inject(SessionService).signIn(userFixture);
    fake.response = of({ profile: unfollowedProfileFixture });
    const profile = await transport.unfollowProfile('julia');
    expect(profile).toEqual(unfollowedProfileFixture);
    const request = onlyRequest();
    expect(request.url).toBe('https://api.realworld.show/api/profiles/julia/follow');
    expect(request.body).toBeUndefined();
    expect(request.headers?.Authorization).toBe(`Token ${userFixture.token}`);
  });

  it('maps a rejected follow through the same failure door', async () => {
    // A Profile that does not exist answers 404; the rejection arrives
    // mapped exactly like every other call's — the username key pins the
    // failure to the username field.
    TestBed.inject(SessionService).signIn(userFixture);
    fake.response = throwError(
      () =>
        new HttpErrorResponse({
          status: 404,
          statusText: 'Not Found',
          error: unclaimedUsernameErrorFixture,
        }),
    );
    const error = await rejectedWithTransportError(transport.followProfile('ghost'));
    expect(error.failures).toEqual([{ field: 'username', message: 'is not taken' }]);
  });
});

/**
 * The author's retraction (ticket 11): the DELETE on the Article's own
 * endpoint — the wire it travels, the token it carries, and the error
 * door a refusal arrives through, pinned here as everywhere else.
 */
describe('ApiTransport — article deletion (ticket 11)', () => {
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

  it('deletes the Article through the article endpoint, carrying the session token', async () => {
    // Retraction is a DELETE on the Article's own endpoint — the slug names
    // it on the wire, and the 204 carries no body to unwrap.
    TestBed.inject(SessionService).signIn(userFixture);
    fake.response = of(null);
    await transport.deleteArticle('how-to-npm');
    const request = onlyRequest();
    expect(request.url).toBe('https://api.realworld.show/api/articles/how-to-npm');
    expect(request.body).toBeUndefined();
    expect(request.headers?.Authorization).toBe(`Token ${userFixture.token}`);
  });

  it('maps a refused retraction the same way as any other call', async () => {
    // The API refuses with its own envelope: an article's error keys are
    // not sign-in form fields, so the failure speaks without a field.
    fake.response = throwError(
      () =>
        new HttpErrorResponse({
          status: 403,
          statusText: 'Forbidden',
          error: forbiddenArticleErrorFixture,
        }),
    );
    const error = await rejectedWithTransportError(transport.deleteArticle('how-to-npm'));
    expect(error.failures).toEqual([{ field: null, message: 'is forbidden' }]);
  });
});
