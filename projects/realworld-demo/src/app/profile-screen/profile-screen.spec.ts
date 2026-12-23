import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding, type Routes } from '@angular/router';
import { axe } from 'vitest-axe';
import type { components, operations } from '../../../../../contracts/api';
import { ProfileScreen } from './profile-screen';
import { ApiTransport, ApiTransportError, type ArticleListQuery } from '../session/api-transport';

type Profile = components['schemas']['Profile'];

// Contract-typed fixtures (ADR 0002): the list shape is narrower than the
// schema's Article (no `body` per item), so the fixture is typed by the
// operation — the delta contracts/api-consumer.ts records.
type ArticleListResponse =
  operations['GetArticles']['responses']['200']['content']['application/json'];

const profileFixture: Profile = {
  username: 'jake',
  bio: 'A developer worth reading.',
  image: 'https://api.realworld.show/images/jake.jpg',
  following: false,
};

/** The same Profile, silent: null bio and image. */
const silentProfileFixture: Profile = {
  username: 'jake',
  bio: null,
  image: null,
  following: false,
};

/**
 * The signed-in User a test seeds the session with (contract-typed, ADR
 * 0002): jake, the same username the default Profile fixture carries — so
 * a test that boots the screen without overriding the username puts the
 * viewer on their own Profile.
 */
const viewerFixture: components['schemas']['User'] = {
  email: 'jake@jake.jake',
  token: 'token_0162c29ee88663f7d35d8cfa43bd8258',
  username: 'jake',
  bio: null,
  image: null,
};

/** Julia's Profile: the Profile the signed-in viewer reads and toggles. */
const juliaProfileFixture: Profile = {
  username: 'julia',
  bio: 'A writer worth following.',
  image: null,
  following: false,
};

/** Julia's Profile after being followed: the same face, the Following held. */
const followedJuliaFixture: Profile = {
  username: 'julia',
  bio: 'A writer worth following.',
  image: null,
  following: true,
};

/** The written list: two entries, and a total that leaves pages beyond it. */
const writtenPageFixture: ArticleListResponse = {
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
    {
      slug: 'can-obligations-be-met',
      title: 'Can obligations be met?',
      description: 'A study of contractual necessity.',
      tagList: ['obligations'],
      createdAt: '2026-12-20T09:00:00.000Z',
      updatedAt: '2026-12-20T09:00:00.000Z',
      favorited: false,
      favoritesCount: 0,
      author: { username: 'julia', bio: null, image: null, following: false },
    },
  ],
  articlesCount: 45,
};

/** The favorites list: a different page proves which view won. */
const favoritesPageFixture: ArticleListResponse = {
  articles: [
    {
      slug: 'the-articles-i-value',
      title: 'The Articles I value',
      description: 'What this Profile reads and keeps.',
      tagList: ['values'],
      createdAt: '2026-12-19T08:00:00.000Z',
      updatedAt: '2026-12-19T08:00:00.000Z',
      favorited: true,
      favoritesCount: 1,
      author: { username: 'julia', bio: null, image: null, following: false },
    },
  ],
  articlesCount: 1,
};

const emptyPageFixture: ArticleListResponse = { articles: [], articlesCount: 0 };

/**
 * The app's canonical Profile routes, mirrored here so the view-switch
 * navigation travels a real router instead of a fake: the written view is
 * the default, the favorites view the canonical sub-route.
 */
const routes: Routes = [
  {
    path: 'profile/:username',
    data: { view: 'written' },
    loadComponent: () => import('./profile-screen').then((m) => m.ProfileScreen),
  },
  {
    path: 'profile/:username/favorites',
    data: { view: 'favorites' },
    loadComponent: () => import('./profile-screen').then((m) => m.ProfileScreen),
  },
];

/**
 * The screen's one fake — the transport boundary. Each method records the
 * read the screen composed and replays the outcome the test arms; the
 * `satisfies` at the injection site keeps the fake in lockstep with the
 * transport's public surface, so a drifted contract fails here, not in the
 * browser.
 *
 * An armed failure rejects at call time, never before: the screen awaits the
 * read the moment it travels, and a promise rejected ahead of its handler is
 * an unhandled rejection in the runner's eyes.
 */
/**
 * A follow call the screen composed (ticket 14): the verb — follow or
 * unfollow — and the Profile it names.
 */
type FollowCall = { verb: 'follow' | 'unfollow'; username: string };

class FakeTransport {
  /** The Profile reads the screen composed, in order. */
  readonly profileReads: string[] = [];
  /** The list queries the screen composed, in order. */
  readonly listQueries: ArticleListQuery[] = [];
  /** The follow calls the screen composed, in order (ticket 14). */
  readonly followCalls: FollowCall[] = [];

  /** The outcome armed for the Profile read; defaults to the fixture. */
  profileOutcome: Promise<Profile> = Promise.resolve(profileFixture);
  /** The failure armed for the Profile read; when set, the read rejects. */
  profileError: Error | undefined;
  /** The outcome armed for the list; defaults to the written page. */
  listOutcome: Promise<ArticleListResponse> = Promise.resolve(writtenPageFixture);
  /** The failure armed for the list; when set, the read rejects with it. */
  listError: Error | undefined;
  /** The outcome armed for the follow calls; defaults to Julia followed. */
  followOutcome: Promise<Profile> = Promise.resolve(followedJuliaFixture);
  /** The failure armed for the follow calls; when set, the call rejects. */
  followError: Error | undefined;

  getProfile(username: string): Promise<Profile> {
    this.profileReads.push(username);
    return this.profileError === undefined
      ? this.profileOutcome
      : Promise.reject(this.profileError);
  }

  listArticles(query: ArticleListQuery): Promise<ArticleListResponse> {
    this.listQueries.push(query);
    return this.listError === undefined ? this.listOutcome : Promise.reject(this.listError);
  }

  followProfile(username: string): Promise<Profile> {
    this.followCalls.push({ verb: 'follow', username });
    return this.followError === undefined ? this.followOutcome : Promise.reject(this.followError);
  }

  unfollowProfile(username: string): Promise<Profile> {
    this.followCalls.push({ verb: 'unfollow', username });
    return this.followError === undefined ? this.followOutcome : Promise.reject(this.followError);
  }
}

describe('ProfileScreen', () => {
  let fake: FakeTransport;

  beforeEach(() => {
    // jsdom's localStorage is shared within this file: a session seeded by
    // one test must never leak into the next boot — the session service
    // reads storage at construction.
    localStorage.clear();
    fake = new FakeTransport();
  });

  /**
   * Boot the screen the way the router does: the route's own inputs —
   * whose Profile, which view — set before the first change detection, and
   * the stored session seeded the way boot reads it when a viewer is armed.
   */
  async function createScreen(
    username = 'jake',
    view: 'written' | 'favorites' = 'written',
    viewer?: components['schemas']['User'],
  ): Promise<ComponentFixture<ProfileScreen>> {
    if (viewer !== undefined) {
      localStorage.setItem('rw-session', JSON.stringify(viewer));
    }
    await TestBed.configureTestingModule({
      imports: [ProfileScreen],
      providers: [
        {
          provide: ApiTransport,
          useValue: fake satisfies Pick<
            ApiTransport,
            'getProfile' | 'listArticles' | 'followProfile' | 'unfollowProfile'
          >,
        },
        provideRouter(routes, withComponentInputBinding()),
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ProfileScreen);
    fixture.componentRef.setInput('username', username);
    fixture.componentRef.setInput('view', view);
    await settle(fixture);
    return fixture;
  }

  /** Let the screen's effects, promises and renders all settle. */
  async function settle(fixture: ComponentFixture<ProfileScreen>): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  /** The screen's rendered root, as the assertions read it. */
  function host(fixture: ComponentFixture<ProfileScreen>): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  /** The button whose rendered label is exactly this, or a loud failure. */
  function buttonWithLabel(
    fixture: ComponentFixture<ProfileScreen>,
    label: string,
  ): HTMLButtonElement {
    const button = Array.from(host(fixture).querySelectorAll('button')).find(
      (candidate) => candidate.textContent.trim() === label,
    );
    if (button === undefined) {
      throw new Error(`The screen renders no button labelled "${label}"`);
    }
    return button;
  }

  /** The follow control's rendered label, or null when no control renders. */
  function followLabel(fixture: ComponentFixture<ProfileScreen>): string | null {
    const control = host(fixture).querySelector('.follow-toggle');
    return control === null ? null : control.textContent.trim();
  }

  /** The list entries currently rendered — the home feed's own selectors. */
  function entries(fixture: ComponentFixture<ProfileScreen>): HTMLElement[] {
    return Array.from(host(fixture).querySelectorAll<HTMLElement>('ul.articles li'));
  }

  /** Press a button the way a visitor does, and let the screen settle. */
  async function press(
    fixture: ComponentFixture<ProfileScreen>,
    button: HTMLButtonElement | undefined,
  ): Promise<void> {
    if (button === undefined) {
      throw new Error('The screen renders no button to press');
    }
    button.click();
    await settle(fixture);
  }

  it('reads the Profile and renders its public face — username, bio and image', async () => {
    const fixture = await createScreen();

    // The route's username travels the profiles endpoint, verbatim.
    expect(fake.profileReads).toEqual(['jake']);
    expect(host(fixture).querySelector('h1')?.textContent.trim()).toBe('jake');
    expect(host(fixture).textContent).toContain('A developer worth reading.');
    const avatar = host(fixture).querySelector('img');
    expect(avatar?.getAttribute('src')).toBe('https://api.realworld.show/images/jake.jpg');
    expect(avatar?.getAttribute('alt')).toBe('jake');
  });

  it('renders a Profile without a bio or image', async () => {
    // A Profile can be silent: null bio and image render no avatar and no
    // bio paragraph — nothing invented to fill the gap.
    fake.profileOutcome = Promise.resolve(silentProfileFixture);
    const fixture = await createScreen();

    expect(host(fixture).querySelector('img')).toBeNull();
    expect(host(fixture).querySelector('.bio')).toBeNull();
    expect(host(fixture).querySelector('h1')?.textContent.trim()).toBe('jake');
  });

  it('lists the Articles the Profile has written — the home feed design', async () => {
    const fixture = await createScreen();

    // The written list travels the list endpoint's author filter: the
    // contract has no dedicated Profile-list endpoints.
    expect(fake.listQueries).toEqual([{ author: 'jake', offset: 0, limit: 20 }]);

    // The entries render through the shared list: the home feed's own
    // selectors — one list design, not two.
    const rendered = entries(fixture);
    expect(rendered).toHaveLength(2);
    expect(rendered[0]?.querySelector('.entry-title')?.textContent.trim()).toBe(
      'How to opinate a polar bear',
    );
    expect(rendered[0]?.querySelector('.entry-description')?.textContent.trim()).toBe(
      'A fun quest for the whole family.',
    );
    // The author is a Profile, never a User (glossary).
    expect(rendered[0]?.querySelector('.entry-byline')?.textContent.trim()).toBe('Written by jake');
    expect(
      Array.from(rendered[0]?.querySelectorAll('.entry-tags button') ?? []).map((chip) =>
        chip.textContent.trim(),
      ),
    ).toEqual(['opinating', 'polarbears']);
  });

  it('lists the Articles the Profile has favorited at the favorites view', async () => {
    fake.listOutcome = Promise.resolve(favoritesPageFixture);
    const fixture = await createScreen('jake', 'favorites');

    // The favorites view travels the list endpoint's favorited filter.
    expect(fake.listQueries).toEqual([{ favorited: 'jake', offset: 0, limit: 20 }]);
    expect(host(fixture).textContent).toContain('The Articles I value');
  });

  it('pages through the list with the offset, keeping the limit fixed', async () => {
    const fixture = await createScreen();

    await press(fixture, buttonWithLabel(fixture, 'Next'));
    await press(fixture, buttonWithLabel(fixture, 'Back'));

    // The pagination pair the screen composed: a bounded, fixed page size
    // and an offset that walks the pages — the author filter rides every read.
    expect(fake.listQueries).toEqual([
      { author: 'jake', offset: 0, limit: 20 },
      { author: 'jake', offset: 20, limit: 20 },
      { author: 'jake', offset: 0, limit: 20 },
    ]);
  });

  it('bounds the navigation: Back is off at the first page, Next at the last', async () => {
    const fixture = await createScreen();

    // First page: there is nothing before it.
    expect(buttonWithLabel(fixture, 'Back').disabled).toBe(true);

    // Walk to the last page the total allows (45 entries, 20 per page).
    await press(fixture, buttonWithLabel(fixture, 'Next'));
    await press(fixture, buttonWithLabel(fixture, 'Next'));
    expect(buttonWithLabel(fixture, 'Next').disabled).toBe(true);
  });

  it('shows no pagination for an empty list', async () => {
    fake.listOutcome = Promise.resolve(emptyPageFixture);
    const fixture = await createScreen();

    // The empty list speaks for itself: no entries, no pagination to walk.
    expect(host(fixture).querySelector('.pagination')).toBeNull();
    expect(entries(fixture)).toHaveLength(0);
    expect(host(fixture).textContent).toContain('No Articles to show.');
  });

  it('waits visibly while the first page travels', async () => {
    let resolvePage: (page: ArticleListResponse) => void = () => {};
    fake.listOutcome = new Promise<ArticleListResponse>((resolve) => {
      resolvePage = resolve;
    });

    const fixture = await createScreen();
    expect(host(fixture).querySelector('.loading')?.textContent.trim()).toBe(
      'Loading the Articles…',
    );

    resolvePage(writtenPageFixture);
    await settle(fixture);
    expect(host(fixture).querySelector('.loading')).toBeNull();
    expect(entries(fixture)).toHaveLength(2);
  });

  it('speaks the transport failure the list load hit', async () => {
    fake.listError = new ApiTransportError([
      { field: null, message: 'The service returned an error (status 500).' },
    ]);
    const fixture = await createScreen();

    expect(host(fixture).textContent).toContain('The service returned an error (status 500).');
  });

  it('speaks when the Profile could not be read', async () => {
    // The Profile read and the list read fail independently: the failure
    // speaks, and the list still travels.
    fake.profileError = new ApiTransportError([
      { field: null, message: 'The service returned an error (status 404).' },
    ]);
    const fixture = await createScreen();

    expect(host(fixture).textContent).toContain('The service returned an error (status 404).');
    expect(fake.listQueries).toEqual([{ author: 'jake', offset: 0, limit: 20 }]);
  });

  it('speaks for a failure that never reached the API', async () => {
    fake.listError = new Error('socket hang up');
    const fixture = await createScreen();

    expect(host(fixture).textContent).toContain('The service could not be reached. Try again.');
  });

  it('switches to the canonical favorites route', async () => {
    const fixture = await createScreen();
    const router = TestBed.inject(Router);

    await press(fixture, buttonWithLabel(fixture, 'Favorited Articles'));

    // The button walks to the view's own canonical route — the favorites
    // sub-route — rather than re-routing in place. Navigation is asserted
    // through the router's observable state, exactly the app shell's own
    // spec does it; what the route lands renders is proved at this screen's
    // favorites view above, and the active screen reads no further.
    expect(router.url).toBe('/profile/jake/favorites');
    expect(fake.listQueries).toHaveLength(1);
  });

  it('stays put when the active view is picked again', async () => {
    const fixture = await createScreen();
    const router = TestBed.inject(Router);

    await press(fixture, buttonWithLabel(fixture, 'Written Articles'));

    // The active view is already being read: no navigation, no second read.
    expect(router.url).toBe('/');
    expect(fake.listQueries).toHaveLength(1);
  });

  it('follows another Profile, and the control reflects the Following held', async () => {
    // The viewer is signed in and reading Julia — someone else — so the
    // control is offered; the face starts unfollowed.
    fake.profileOutcome = Promise.resolve(juliaProfileFixture);
    fake.followOutcome = Promise.resolve(followedJuliaFixture);
    const fixture = await createScreen('julia', 'written', viewerFixture);

    expect(followLabel(fixture)).toBe('Follow');
    expect(fake.followCalls).toEqual([]);

    await press(fixture, buttonWithLabel(fixture, 'Follow'));

    // The call names the Profile exactly — the endpoint's own parameter —
    // and the response's updated Profile lands: the control now offers
    // the reversal.
    expect(fake.followCalls).toEqual([{ verb: 'follow', username: 'julia' }]);
    expect(followLabel(fixture)).toBe('Unfollow');
  });

  it('unfollows a Profile already followed, and the control reflects the lift', async () => {
    // The face starts followed: the control offers the reversal first.
    fake.profileOutcome = Promise.resolve(followedJuliaFixture);
    fake.followOutcome = Promise.resolve(juliaProfileFixture);
    const fixture = await createScreen('julia', 'written', viewerFixture);

    expect(followLabel(fixture)).toBe('Unfollow');
    expect(fake.followCalls).toEqual([]);

    await press(fixture, buttonWithLabel(fixture, 'Unfollow'));

    // The unfollow travels the same endpoint under the other verb, and the
    // response's Profile — the Following lifted — lands.
    expect(fake.followCalls).toEqual([{ verb: 'unfollow', username: 'julia' }]);
    expect(followLabel(fixture)).toBe('Follow');
  });

  it('speaks the rejected follow and clears it when the retry lands', async () => {
    fake.profileOutcome = Promise.resolve(juliaProfileFixture);
    fake.followError = new ApiTransportError([
      { field: null, message: 'The service returned an error (status 500).' },
    ]);
    const fixture = await createScreen('julia', 'written', viewerFixture);

    await press(fixture, buttonWithLabel(fixture, 'Follow'));

    // The rejection speaks and the control stands: the follow did not land,
    // so the relationship — and the label — are untouched.
    expect(host(fixture).textContent).toContain('The service returned an error (status 500).');
    expect(followLabel(fixture)).toBe('Follow');

    // A retry that lands clears the failure the first left behind.
    fake.followError = undefined;
    fake.followOutcome = Promise.resolve(followedJuliaFixture);
    await press(fixture, buttonWithLabel(fixture, 'Follow'));

    expect(host(fixture).querySelector('.follow-error')).toBeNull();
    expect(followLabel(fixture)).toBe('Unfollow');
  });

  it('still toggles the relationship when the Profile face failed to load', async () => {
    // The face read rejects: the face never lands, so the Following it would
    // report is unknown. The control does not wait on the face — the
    // viewer's toggle is their own decision — and with no Following held on
    // the face, the toggle travels as a follow.
    fake.profileError = new ApiTransportError([
      { field: null, message: 'The service returned an error (status 500).' },
    ]);
    const fixture = await createScreen('julia', 'written', viewerFixture);

    expect(followLabel(fixture)).toBe('Follow');

    await press(fixture, buttonWithLabel(fixture, 'Follow'));

    // The follow travels and its answer lands; the face's own failure keeps
    // speaking — the toggle did not mask it.
    expect(fake.followCalls).toEqual([{ verb: 'follow', username: 'julia' }]);
    expect(followLabel(fixture)).toBe('Unfollow');
    expect(host(fixture).textContent).toContain('The service returned an error (status 500).');
  });

  it("offers no follow control on the viewer's own Profile", async () => {
    // The viewer is signed in — but the Profile is their own face: there is
    // no relationship to toggle, so no control renders.
    const fixture = await createScreen('jake', 'written', viewerFixture);

    expect(host(fixture).querySelector('.follow-toggle')).toBeNull();
    expect(host(fixture).textContent).toContain('A developer worth reading.');
  });

  it('offers no follow control to an anonymous visitor', async () => {
    // Reading asks for no session: the anonymous visitor gets the Profile's
    // read-only face — the control belongs to a signed-in User.
    const fixture = await createScreen();

    expect(host(fixture).querySelector('.follow-toggle')).toBeNull();
    expect(host(fixture).textContent).toContain('A developer worth reading.');
  });

  it('has no axe violations', async () => {
    const fixture = await createScreen();
    expect(await axe(host(fixture))).toHaveNoViolations();
  });

  it('has no axe violations with the follow control rendered', async () => {
    // The signed-in face with its control is its own render state: it gets
    // its own audit.
    fake.profileOutcome = Promise.resolve(juliaProfileFixture);
    const fixture = await createScreen('julia', 'written', viewerFixture);
    expect(await axe(host(fixture))).toHaveNoViolations();
  });
});
