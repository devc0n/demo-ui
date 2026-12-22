import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { Component } from '@angular/core';
import { axe } from 'vitest-axe';
import type { components } from '../../../../../contracts/api';
import { ArticleDetail } from './article-detail';
import { ApiTransport, ApiTransportError } from '../session/api-transport';

// Contract-typed fixture (ADR 0002): the Article the screen reads is the
// contract's exact shape — no invented fields. The author rides inside the
// envelope as a Profile, the way Articles name their authors (glossary).
const articleFixture: components['schemas']['Article'] = {
  slug: 'how-to-npm',
  title: 'How to npm',
  description: 'Publish with care.',
  // The adversarial body: an author's prose and every attack a malicious
  // Article carries at once — including a style block that trails the prose,
  // which DOMPurify's string output keeps and Angular's [innerHTML]
  // allowlist strips at insertion. The DOM below is the proof.
  body: [
    '## Publishing basics',
    '',
    'Publish with **npm** and *care*.',
    '',
    '- Read the [docs](https://example.com/docs)',
    '- Run `npm publish`',
    '',
    "<script>alert('xss')</script>",
    '<img src="https://example.com/x.png" alt="a portrait" onerror="alert(\'xss\')">',
    "[click](javascript:alert('xss'))",
    '<iframe src="https://evil.example/embed"></iframe>',
    '<embed src="https://evil.example/payload">',
    '',
    'And the attack that hides in prose:',
    '',
    "<style>.body::after { content: 'pwned'; }</style>",
  ].join('\n\n'),
  tagList: ['npm', 'publishing'],
  createdAt: '2026-12-20T09:00:00.000Z',
  updatedAt: '2026-12-20T09:00:00.000Z',
  favorited: false,
  favoritesCount: 28,
  author: {
    username: 'jake',
    bio: 'I write about publishing.',
    image: 'https://example.com/jake.png',
    following: false,
  },
};

/** The route host: a shell stub with the outlet the router writes into. */
@Component({
  selector: 'rw-host-stub',
  imports: [RouterOutlet],
  template: '<router-outlet></router-outlet>',
})
class HostStub {}

/**
 * The screen's one fake — the transport boundary. getArticle records the
 * slug the screen asked for and replays the outcome the test arms. The
 * `satisfies` at the injection site keeps the fake in lockstep with the
 * transport's public surface, so a drifted contract fails here, not in the
 * browser.
 */
class FakeTransport {
  /** The slugs the screen asked the API for, in order. */
  readonly requested: string[] = [];

  /** The outcome the test arms for getArticle; defaults to the fixture. */
  articleOutcome: Promise<components['schemas']['Article']> = Promise.resolve(articleFixture);

  getArticle(slug: string): Promise<components['schemas']['Article']> {
    this.requested.push(slug);
    return this.articleOutcome;
  }
}

describe('ArticleDetail', () => {
  let fake: FakeTransport;
  let fixture: ComponentFixture<HostStub>;

  beforeEach(async () => {
    fake = new FakeTransport();
    await TestBed.configureTestingModule({
      imports: [HostStub, ArticleDetail],
      providers: [
        provideRouter([
          { path: '', component: HostStub },
          { path: 'articles/:slug', component: ArticleDetail },
        ]),
        {
          provide: ApiTransport,
          useValue: fake satisfies Pick<ApiTransport, 'getArticle'>,
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(HostStub);
    fixture.detectChanges();
  });

  /** The screen's rendered root, as the assertions read it. */
  function host(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  /** The rendered Article body, or a loud failure — a missing body is a broken screen. */
  function body(): HTMLElement {
    const rendered = host().querySelector<HTMLElement>('.body');
    if (rendered === null) {
      throw new Error('The screen renders no Article body');
    }
    return rendered;
  }

  /** Open an Article the way a reader does: navigate, let the screen settle. */
  async function openArticle(slug = 'how-to-npm'): Promise<void> {
    await TestBed.inject(Router).navigateByUrl(`/articles/${slug}`);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('renders the Article body from markdown, read by the route slug', async () => {
    await openArticle();

    // The screen asks for exactly the slug the route carries — the route
    // param and the transport call are wired, not invented.
    expect(fake.requested).toEqual(['how-to-npm']);
    expect(host().querySelector('h1')?.textContent).toBe('How to npm');

    // The author's formatting survives to the screen, construct by construct.
    expect(body().querySelector('h2')?.textContent).toBe('Publishing basics');
    expect(body().querySelector('strong')?.textContent).toBe('npm');
    expect(body().querySelector('em')?.textContent).toBe('care');
    expect(body().querySelector('a[href="https://example.com/docs"]')?.textContent).toBe('docs');
    expect(body().querySelector('code')?.textContent).toBe('npm publish');
  });

  it('keeps the adversarial body inert at the DOM level — no scripts execute', async () => {
    await openArticle();

    const rendered = body();

    // No executable construct of any kind landed in the DOM: no script,
    // iframe or embed element, and no style block — the trailing one DOMPurify
    // kept in its string output was stripped by Angular's [innerHTML]
    // allowlist at insertion, the second sanitization layer.
    expect(rendered.querySelector('script')).toBeNull();
    expect(rendered.querySelector('iframe')).toBeNull();
    expect(rendered.querySelector('embed')).toBeNull();
    expect(rendered.querySelector('style')).toBeNull();

    // No executable handler attribute survives on any element.
    const withHandler = Array.from(rendered.querySelectorAll('*')).filter((element) =>
      Array.from(element.attributes).some((attribute) => /^on/i.test(attribute.name)),
    );
    expect(withHandler).toHaveLength(0);

    // No javascript: href survived on any link.
    const dangerousHref = Array.from(rendered.querySelectorAll('a')).some((link) =>
      /^javascript\s*:/i.test(link.getAttribute('href') ?? ''),
    );
    expect(dangerousHref).toBe(false);

    // And no attack payload text at all: the script content, the handler
    // and the javascript: URL are gone from the inserted markup, not merely
    // disarmed. The harmless residue stays — the img's src and the link's
    // text are what a sanitized body may keep.
    expect(rendered.innerHTML).not.toContain('alert');
    expect(rendered.querySelector('img')?.getAttribute('src')).toBe('https://example.com/x.png');
    expect(rendered.querySelector('a:not([href])')?.textContent).toBe('click');
  });

  it('shows the author Profile with bio and image', async () => {
    await openArticle();

    const image = host().querySelector('.author-image');
    expect(image?.getAttribute('src')).toBe('https://example.com/jake.png');
    expect(image?.getAttribute('alt')).toBe('Profile photo of jake');
    expect(host().querySelector('.author-name')?.textContent).toBe('jake');
    expect(host().querySelector('.author-bio')?.textContent).toBe('I write about publishing.');
  });

  it('displays the Favorite count', async () => {
    await openArticle();

    expect(host().querySelector('.favorites')?.textContent).toContain('28');
  });

  it('speaks when the Article could not be loaded', async () => {
    fake.articleOutcome = Promise.reject(new ApiTransportError([]));

    await openArticle();

    expect(host().textContent).toContain('This Article could not be loaded.');
    expect(host().querySelector('.body')).toBeNull();
  });

  it('has no axe violations', async () => {
    await openArticle();

    expect(await axe(host())).toHaveNoViolations();
  });
});
