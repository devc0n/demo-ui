import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router, type Routes } from '@angular/router';
import { axe } from 'vitest-axe';
import type { components, operations } from '../../../../../contracts/api';
import { HomeScreen } from './home-screen';
import {
  ApiTransport,
  ApiTransportError,
  type ArticleListQuery,
  type FeedQuery,
} from '../session/api-transport';

// Contract-typed fixtures (ADR 0002): the list shape is narrower than the
// schema's Article (no `body` per item), so the fixture is typed by the
// operation — the delta contracts/api-consumer.ts records.
type ArticleListResponse =
  operations['GetArticles']['responses']['200']['content']['application/json'];

const userFixture: components['schemas']['User'] = {
  email: 'jake@jake.jake',
  token: 'token_0162c29ee88663f7d35d8cfa43bd8258',
  username: 'jake',
  bio: null,
  image: null,
};

/** The default page: two entries, and a total that leaves pages beyond it. */
const globalPageFixture: ArticleListResponse = {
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

/** A page whose total ends exactly on a page boundary. */
const boundaryPageFixture: ArticleListResponse = {
  articles: globalPageFixture.articles,
  articlesCount: 40,
};

/** The personal Feed's own page — a different title proves which list won. */
const feedPageFixture: ArticleListResponse = {
  articles: [
    {
      slug: 'the-feed-speaks-for-itself',
      title: 'The Feed speaks for itself',
      description: 'Only the Articles of the Profiles I follow.',
      tagList: ['feed'],
      createdAt: '2026-12-19T08:00:00.000Z',
      updatedAt: '2026-12-19T08:00:00.000Z',
      favorited: false,
      favoritesCount: 0,
      author: { username: 'jake', bio: null, image: null, following: false },
    },
  ],
  articlesCount: 1,
};

const emptyPageFixture: ArticleListResponse = { articles: [], articlesCount: 0 };

/** A blank route target: the New Article navigation assertion reads the
 * URL the router landed on, not the screen it rendered. */
@Component({ selector: 'rw-route-stub', template: '' })
class RouteStub {}

const routes: Routes = [
  { path: '', component: RouteStub },
  { path: 'editor', component: RouteStub },
];

/**
 * The screen's one fake — the transport boundary. Each list method records
 * the query the screen composed and replays the outcome the test arms; the
 * `satisfies` at the injection site keeps the fake in lockstep with the
 * transport's public surface, so a drifted contract fails here, not in the
 * browser.
 *
 * An armed failure rejects at call time, never before: the screen awaits the
 * read the moment it travels, and a promise rejected ahead of its handler is
 * an unhandled rejection in the runner's eyes.
 */
class FakeTransport {
  /** The list queries the screen composed, in order. */
  readonly listQueries: ArticleListQuery[] = [];
  /** The Feed queries the screen composed, in order. */
  readonly feedQueries: FeedQuery[] = [];

  /** The outcome armed for the global list; defaults to the fixture's page. */
  listOutcome: Promise<ArticleListResponse> = Promise.resolve(globalPageFixture);
  /** The failure armed for the global list; when set, the read rejects with it. */
  listError: Error | undefined;
  /** The outcome armed for the personal Feed; defaults to the Feed page. */
  feedOutcome: Promise<ArticleListResponse> = Promise.resolve(feedPageFixture);
  /** The failure armed for the Tag list; when set, the inventory rejects with it. */
  tagsError: Error | undefined;

  listArticles(query: ArticleListQuery): Promise<ArticleListResponse> {
    this.listQueries.push(query);
    return this.listError === undefined ? this.listOutcome : Promise.reject(this.listError);
  }

  listFeed(query: FeedQuery): Promise<ArticleListResponse> {
    this.feedQueries.push(query);
    return this.feedOutcome;
  }

  listTags(): Promise<string[]> {
    return this.tagsError === undefined
      ? Promise.resolve(['opinating', 'polarbears', 'obligations'])
      : Promise.reject(this.tagsError);
  }
}

describe('HomeScreen', () => {
  let fake: FakeTransport;

  beforeEach(() => {
    // jsdom's localStorage is shared within this file: a session seeded by
    // one test must never leak into the next.
    localStorage.clear();
    fake = new FakeTransport();
  });

  /**
   * Boot the screen the way the router does, optionally with a stored
   * session (the service reads storage at construction).
   */
  async function createScreen(signedIn = false): Promise<ComponentFixture<HomeScreen>> {
    if (signedIn) {
      localStorage.setItem('rw-session', JSON.stringify(userFixture));
    }
    await TestBed.configureTestingModule({
      imports: [HomeScreen],
      providers: [
        provideRouter(routes),
        {
          provide: ApiTransport,
          useValue: fake satisfies Pick<ApiTransport, 'listArticles' | 'listFeed' | 'listTags'>,
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(HomeScreen);
    await settle(fixture);
    return fixture;
  }

  /** Let the screen's effects, promises and renders all settle. */
  async function settle(fixture: ComponentFixture<HomeScreen>): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  /** The screen's rendered root, as the assertions read it. */
  function host(fixture: ComponentFixture<HomeScreen>): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  /** The button whose rendered label is exactly this, or a loud failure. */
  function buttonWithLabel(
    fixture: ComponentFixture<HomeScreen>,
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

  /** The link whose rendered label is exactly this, or a loud failure. */
  function linkWithLabel(fixture: ComponentFixture<HomeScreen>, label: string): HTMLAnchorElement {
    const link = Array.from(host(fixture).querySelectorAll('a')).find(
      (candidate) => candidate.textContent.trim() === label,
    );
    if (link === undefined) {
      throw new Error(`The screen renders no link labelled "${label}"`);
    }
    return link;
  }

  /** The Tag chips the sidebar offers, in rendered order. */
  function sidebarChips(fixture: ComponentFixture<HomeScreen>): HTMLButtonElement[] {
    return Array.from(host(fixture).querySelectorAll<HTMLButtonElement>('.tag-filters button'));
  }

  /** The list entries currently rendered. */
  function entries(fixture: ComponentFixture<HomeScreen>): HTMLElement[] {
    return Array.from(host(fixture).querySelectorAll<HTMLElement>('ul.articles li'));
  }

  /** Press a button the way a visitor does, and let the screen settle. */
  async function press(
    fixture: ComponentFixture<HomeScreen>,
    button: HTMLButtonElement | undefined,
  ): Promise<void> {
    if (button === undefined) {
      throw new Error('The screen renders no button to press');
    }
    button.click();
    await settle(fixture);
  }

  it('lists the global Articles with their title, description, author Profile and Tags', async () => {
    const fixture = await createScreen();

    // The anonymous visitor travels the global list: one page, the fixed
    // page size, no Tag filter, and nothing invented on the wire.
    expect(fake.listQueries).toEqual([{ tag: undefined, offset: 0, limit: 20 }]);
    expect(fake.feedQueries).toHaveLength(0);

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
    expect(rendered[1]?.querySelector('.entry-byline')?.textContent.trim()).toBe(
      'Written by julia',
    );
    expect(
      Array.from(rendered[0]?.querySelectorAll('.entry-tags button') ?? []).map((chip) =>
        chip.textContent.trim(),
      ),
    ).toEqual(['opinating', 'polarbears']);
  });

  it('shows the available Tags to filter by', async () => {
    const fixture = await createScreen();

    expect(sidebarChips(fixture).map((chip) => chip.textContent.trim())).toEqual([
      'opinating',
      'polarbears',
      'obligations',
    ]);
  });

  it('filters the list by a Tag, and marks the active Tag', async () => {
    const fixture = await createScreen();

    await press(fixture, sidebarChips(fixture)[0]);

    // The filter rides the list query; the page resets to the first.
    expect(fake.listQueries).toEqual([
      { tag: undefined, offset: 0, limit: 20 },
      { tag: 'opinating', offset: 0, limit: 20 },
    ]);
    // The active Tag's chip is the pressed surface; the rest stay ghost.
    const chips = sidebarChips(fixture);
    expect(chips[0]?.classList.contains('lib-button-default')).toBe(true);
    expect(chips[1]?.classList.contains('lib-button-ghost')).toBe(true);
    expect(chips[2]?.classList.contains('lib-button-ghost')).toBe(true);
  });

  it('clears the filter when the active Tag is picked again', async () => {
    const fixture = await createScreen();

    await press(fixture, sidebarChips(fixture)[0]);
    await press(fixture, sidebarChips(fixture)[0]);

    // The second pick toggles the filter off: the list returns unfiltered.
    expect(fake.listQueries).toHaveLength(3);
    expect(fake.listQueries[2]).toEqual({ tag: undefined, offset: 0, limit: 20 });
  });

  it('pages through the list with the offset, keeping the limit fixed', async () => {
    const fixture = await createScreen();

    await press(fixture, buttonWithLabel(fixture, 'Next'));
    await press(fixture, buttonWithLabel(fixture, 'Next'));
    await press(fixture, buttonWithLabel(fixture, 'Back'));

    // The pagination pair the screen composed: a bounded, fixed page size
    // and an offset that walks the pages. Going Back lands mid-list, not at
    // the start — the page walk is exact.
    expect(fake.listQueries).toEqual([
      { tag: undefined, offset: 0, limit: 20 },
      { tag: undefined, offset: 20, limit: 20 },
      { tag: undefined, offset: 40, limit: 20 },
      { tag: undefined, offset: 20, limit: 20 },
    ]);
  });

  it('bounds the navigation: Back is off at the first page, Next at the last', async () => {
    const fixture = await createScreen();

    // First page: there is nothing before it.
    expect(buttonWithLabel(fixture, 'Back').disabled).toBe(true);
    // Clicking the disabled Back must not travel — and must not move the
    // walk below the first page either.
    await press(fixture, buttonWithLabel(fixture, 'Back'));
    expect(fake.listQueries).toHaveLength(1);

    // Second-to-last page: one more page exists ahead.
    await press(fixture, buttonWithLabel(fixture, 'Next'));
    expect(buttonWithLabel(fixture, 'Next').disabled).toBe(false);

    // The last page the total allows: nothing ahead of it.
    await press(fixture, buttonWithLabel(fixture, 'Next'));
    expect(buttonWithLabel(fixture, 'Next').disabled).toBe(true);
  });

  it('bounds Next when the list ends exactly on a page boundary', async () => {
    // A total of 40 with a page size of 20 ends exactly on page two: page
    // one still has a whole page ahead, page two does not.
    fake.listOutcome = Promise.resolve(boundaryPageFixture);
    const fixture = await createScreen();
    expect(buttonWithLabel(fixture, 'Next').disabled).toBe(false);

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

  it('offers no tabs to an anonymous visitor', async () => {
    // The anonymous visitor reads the global list: there is no Feed to
    // switch away from it.
    const fixture = await createScreen();
    expect(host(fixture).querySelector('.tabs')).toBeNull();
  });

  it('offers the Feed and Global tabs to a signed-in User', async () => {
    // A stored session (glossary: User) brings the tabs.
    const fixture = await createScreen(true);
    expect(buttonWithLabel(fixture, 'Your Feed')).toBeTruthy();
    expect(buttonWithLabel(fixture, 'Global')).toBeTruthy();
  });

  it('offers a signed-in visitor the New Article door, and it travels to the editor', async () => {
    // A stored session (glossary: User) earns the writing door.
    const fixture = await createScreen(true);
    const router = TestBed.inject(Router);

    // The link rides the library's Link atom: the href is the app's own
    // editor route — the click travels like the shell's header links do.
    const link = linkWithLabel(fixture, 'New Article');
    expect(link.getAttribute('href')).toBe('/editor');

    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(click);
    await settle(fixture);

    expect(click.defaultPrevented).toBe(true);
    expect(router.url).toBe('/editor');
  });

  it('offers no New Article door to an anonymous visitor', async () => {
    const fixture = await createScreen();

    // The DOM proves the absence: a visitor without a session gets no
    // writing door at all — the capability is absent, not denied.
    expect(
      Array.from(host(fixture).querySelectorAll('a')).some(
        (link) => link.textContent.trim() === 'New Article',
      ),
    ).toBe(false);
  });

  it('switches a signed-in User to the personal Feed and back', async () => {
    const fixture = await createScreen(true);

    await press(fixture, buttonWithLabel(fixture, 'Your Feed'));

    // The Feed endpoint, the pagination pair, and no list query re-travelled.
    expect(fake.feedQueries).toEqual([{ offset: 0, limit: 20 }]);
    expect(fake.listQueries).toHaveLength(1);
    // The rendered entries are the Feed's own — a different title proves
    // which list won.
    expect(host(fixture).textContent).toContain('The Feed speaks for itself');
    // The Tag filter belongs to the global list: the Feed shows no sidebar.
    expect(host(fixture).querySelector('.tag-filters')).toBeNull();

    await press(fixture, buttonWithLabel(fixture, 'Global'));

    expect(fake.listQueries).toHaveLength(2);
    expect(host(fixture).textContent).toContain('How to opinate a polar bear');
    expect(sidebarChips(fixture)).toHaveLength(3);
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

    resolvePage(globalPageFixture);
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

  it('speaks for a failure that never reached the API', async () => {
    fake.listError = new Error('socket hang up');
    const fixture = await createScreen();

    expect(host(fixture).textContent).toContain('The service could not be reached. Try again.');
  });

  it('speaks when the Tag list could not be loaded', async () => {
    // The list itself stays in flight, so the only voice is the Tag failure.
    fake.listOutcome = new Promise<ArticleListResponse>(() => {});
    fake.tagsError = new ApiTransportError([{ field: null, message: 'no Tags today' }]);
    const fixture = await createScreen();

    expect(host(fixture).textContent).toContain('no Tags today');
  });

  it('drops a page that arrives after a newer request', async () => {
    // A stored session: the visitor can switch lists mid-flight.
    let resolveStalePage: (page: ArticleListResponse) => void = () => {};
    fake.listOutcome = new Promise<ArticleListResponse>((resolve) => {
      resolveStalePage = resolve;
    });

    const fixture = await createScreen(true);

    // The switch composes a newer request; the Feed's page lands first.
    await press(fixture, buttonWithLabel(fixture, 'Your Feed'));
    expect(host(fixture).textContent).toContain('The Feed speaks for itself');

    // The stale global page arrives afterwards and must not overwrite the
    // Feed the reader is already looking at.
    resolveStalePage(globalPageFixture);
    await settle(fixture);
    expect(host(fixture).textContent).toContain('The Feed speaks for itself');
    expect(host(fixture).textContent).not.toContain('How to opinate a polar bear');
  });

  it('has no axe violations', async () => {
    const fixture = await createScreen();
    expect(await axe(host(fixture))).toHaveNoViolations();
  });
});
