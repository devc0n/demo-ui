import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router, type Routes } from '@angular/router';
import { axe } from 'vitest-axe';
import { ArticleList, type ArticleListEntry } from './article-list';

/** A blank route target: the navigation assertions read the URL the router
 * landed on, not the screen it rendered. */
@Component({ selector: 'rw-route-stub', template: '' })
class RouteStub {}

const routes: Routes = [
  { path: '', component: RouteStub },
  { path: 'articles/:slug', component: RouteStub },
  { path: 'profile/:username', component: RouteStub },
];

// Contract-typed fixture (ADR 0002): the entry shape is the operation's own
// list-item shape — narrower than the schema's Article (no `body` per item),
// the delta contracts/api-consumer.ts records.
const entriesFixture: ArticleListEntry[] = [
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
];

describe('ArticleList', () => {
  let fixture: ComponentFixture<ArticleList>;

  /** Boot the list with the entries (and, when given, the pick handler). */
  async function createList(
    entries: ArticleListEntry[],
    tagPicked?: (tag: string) => void,
  ): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [ArticleList],
      providers: [provideRouter(routes)],
    }).compileComponents();
    fixture = TestBed.createComponent(ArticleList);
    fixture.componentRef.setInput('articles', entries);
    if (tagPicked !== undefined) {
      fixture.componentRef.setInput('tagPicked', tagPicked);
    }
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  /** The list's rendered root, as the assertions read it. */
  function host(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  /** The Tag chips of one rendered entry, in order. */
  function chipsOf(entryIndex: number): HTMLButtonElement[] {
    return Array.from(
      host()
        .querySelectorAll<HTMLElement>('.articles li')
        [entryIndex]?.querySelectorAll('.entry-tags button') ?? [],
    );
  }

  it('renders every entry with its title, description, author byline and Tags', async () => {
    await createList(entriesFixture);

    const rendered = Array.from(host().querySelectorAll<HTMLElement>('.articles li'));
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
    expect(chipsOf(0).map((chip) => chip.textContent.trim())).toEqual(['opinating', 'polarbears']);
    expect(chipsOf(1).map((chip) => chip.textContent.trim())).toEqual(['obligations']);
  });

  it('links every entry title to its Article', async () => {
    await createList(entriesFixture);

    // The title travels as the library's Link atom: the href is the app's
    // own articles/:slug route, and the text is the entry's own title.
    const titleLink = Array.from(
      host().querySelectorAll<HTMLElement>('.articles li'),
    )[0]?.querySelector('.entry-title a');
    expect(titleLink?.getAttribute('href')).toBe('/articles/how-to-opinate-a-polar-bear');
    expect(titleLink?.textContent.trim()).toBe('How to opinate a polar bear');
  });

  it('links every byline to the author Profile', async () => {
    await createList(entriesFixture);

    // Only the username is the link — the sentence around it stays the
    // entry's own. The anchor's accessible name says Profile, never User
    // (glossary): the visible text alone ("jake") does not say where it
    // travels.
    const bylineLink = Array.from(
      host().querySelectorAll<HTMLElement>('.articles li'),
    )[0]?.querySelector('.entry-byline a');
    expect(bylineLink?.getAttribute('href')).toBe('/profile/jake');
    expect(bylineLink?.textContent.trim()).toBe('jake');
    expect(bylineLink?.getAttribute('aria-label')).toBe("View jake's Profile");
  });

  it('navigates on an ordinary click, and lets modified clicks through', async () => {
    await createList(entriesFixture);
    const router = TestBed.inject(Router);
    const entries = Array.from(host().querySelectorAll<HTMLElement>('.articles li'));

    // A modified click belongs to the browser: not prevented, and the
    // router does not move — the href's open-in-new-tab behaviour survives
    // (the shell's own passthrough, on the entry seam).
    const before = router.url;
    const ctrlClick = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true });
    entries[1]?.querySelector('.entry-byline a')?.dispatchEvent(ctrlClick);
    expect(ctrlClick.defaultPrevented).toBe(false);
    expect(router.url).toBe(before);

    // An ordinary click cancels the anchor's native navigation and hands
    // the path to the Router instead.
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    entries[0]?.querySelector('.entry-title a')?.dispatchEvent(click);
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(click.defaultPrevented).toBe(true);
    expect(router.url).toBe('/articles/how-to-opinate-a-polar-bear');
  });

  it('hands a Tag pick to the screen that owns the handler', async () => {
    const picked: string[] = [];
    await createList(entriesFixture, (tag) => picked.push(tag));

    // The chip press travels to the handler exactly: the screen decides what
    // a pick means; the list only reports it.
    chipsOf(0)[0]?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(picked).toEqual(['opinating']);
  });

  it('renders inert chips when the screen handed no handler', async () => {
    await createList(entriesFixture);

    // A screen without a Tag filter (the Profile's lists) passes no handler:
    // the chips still render — the design is shared — and presses go nowhere.
    chipsOf(0)[0]?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(host().querySelector('.entry-tags button')).toBeTruthy();
  });

  it('has no axe violations', async () => {
    await createList(entriesFixture);
    expect(await axe(host())).toHaveNoViolations();
  });
});
