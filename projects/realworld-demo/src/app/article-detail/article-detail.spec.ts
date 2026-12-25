import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { Component } from '@angular/core';
import { axe } from 'vitest-axe';
import type { components } from '../../../../../contracts/api';
import { ArticleDetail } from './article-detail';
import { ApiTransport, ApiTransportError } from '../session/api-transport';
import { SessionService } from '../session/session';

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

/** The signed-in reader the engagement tests sign in as: the User the
 * session stores, token included (glossary: User). */
const userFixture: components['schemas']['User'] = {
  email: 'jake@jake.jake',
  token: 'token_0162c29ee88663f7d35d8cfa43bd8258',
  username: 'jake',
  bio: null,
  image: null,
};

// Contract-typed comment fixtures (ADR 0002): the conversation the screen
// shows is the contract's exact shape — the author rides inside each
// Comment as a Profile, the way Comments name their authors (glossary).
const jakesCommentFixture: components['schemas']['Comment'] = {
  id: 1,
  createdAt: '2026-12-21T12:00:00.000Z',
  updatedAt: '2026-12-21T12:00:00.000Z',
  body: 'Publishing with care is the whole trick.',
  author: { username: 'jake', bio: null, image: null, following: false },
};

const marysCommentFixture: components['schemas']['Comment'] = {
  id: 2,
  createdAt: '2026-12-21T12:30:00.000Z',
  updatedAt: '2026-12-21T12:30:00.000Z',
  body: 'Care beats speed every time.',
  author: { username: 'mary', bio: null, image: null, following: false },
};

/** The Comment the API returns for a newly composed one: its own id and
 * stamps, the writer's Profile as the author. */
const createdCommentFixture: components['schemas']['Comment'] = {
  id: 3,
  createdAt: '2026-12-21T14:00:00.000Z',
  updatedAt: '2026-12-21T14:00:00.000Z',
  body: 'A fresh thought, published.',
  author: { username: 'jake', bio: null, image: null, following: false },
};

/** The Article the favorite endpoint answers with: the favorite landed. */
const favoritedFixture: components['schemas']['Article'] = {
  ...articleFixture,
  favorited: true,
  favoritesCount: 29,
};

/** The signed-in reader who did NOT write the fixture Article (glossary:
 * User): the session a non-author reader's screen holds. */
const otherReaderFixture: components['schemas']['User'] = {
  email: 'mary@mary.mary',
  token: 'token_1c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f',
  username: 'mary',
  bio: null,
  image: null,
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
 * slug the screen asked for and replays the outcome the test arms; the
 * engagement calls record what the screen sent (the slug favorited, the
 * comment written, the id retracted, the Article deleted) and replay their
 * armed outcomes. The `satisfies` at the injection site keeps the fake in
 * lockstep with the transport's public surface, so a drifted contract fails
 * here, not in the browser.
 */
class FakeTransport {
  /** The slugs the screen asked the API for, in order. */
  readonly requested: string[] = [];
  /** The slugs the screen asked the comments endpoint about, in order. */
  readonly commentsAskedFor: string[] = [];
  /** The slugs the screen favorited, in order. */
  readonly favorited: string[] = [];
  /** The slugs the screen unfavorited, in order. */
  readonly unfavorited: string[] = [];
  /** The retractions the screen sent, each naming the comment's id. */
  readonly deleted: { slug: string; id: number }[] = [];
  /** The slugs the screen asked to delete, in order (ticket 11). */
  readonly deletedArticles: string[] = [];
  /** The comments the screen composed, each with the slug it was written
   * on, in order. */
  readonly created: { slug: string; comment: components['schemas']['NewComment'] }[] = [];

  /** The outcome the test arms for getArticle; defaults to the fixture. */
  articleOutcome: Promise<components['schemas']['Article']> = Promise.resolve(articleFixture);
  /** The outcome the test arms for listComments. */
  commentsOutcome: Promise<components['schemas']['Comment'][]> = Promise.resolve([
    jakesCommentFixture,
    marysCommentFixture,
  ]);
  /** The outcome the test arms for createComment. */
  createdCommentOutcome: Promise<components['schemas']['Comment']> =
    Promise.resolve(createdCommentFixture);
  /** The outcome the test arms for favoriteArticle. */
  favoriteOutcome: Promise<components['schemas']['Article']> = Promise.resolve(favoritedFixture);
  /** The outcome the test arms for unfavoriteArticle. */
  unfavoriteOutcome: Promise<components['schemas']['Article']> = Promise.resolve(articleFixture);
  /** The outcome the test arms for deleteArticle; defaults to accepted. */
  deleteArticleOutcome: Promise<void> = Promise.resolve();

  getArticle(slug: string): Promise<components['schemas']['Article']> {
    this.requested.push(slug);
    return this.articleOutcome;
  }

  listComments(slug: string): Promise<components['schemas']['Comment'][]> {
    this.commentsAskedFor.push(slug);
    return this.commentsOutcome;
  }

  createComment(
    slug: string,
    comment: components['schemas']['NewComment'],
  ): Promise<components['schemas']['Comment']> {
    this.created.push({ slug, comment });
    return this.createdCommentOutcome;
  }

  deleteComment(slug: string, id: number): Promise<void> {
    this.deleted.push({ slug, id });
    return Promise.resolve();
  }

  favoriteArticle(slug: string): Promise<components['schemas']['Article']> {
    this.favorited.push(slug);
    return this.favoriteOutcome;
  }

  unfavoriteArticle(slug: string): Promise<components['schemas']['Article']> {
    this.unfavorited.push(slug);
    return this.unfavoriteOutcome;
  }

  deleteArticle(slug: string): Promise<void> {
    this.deletedArticles.push(slug);
    return this.deleteArticleOutcome;
  }
}

describe('ArticleDetail', () => {
  let fake: FakeTransport;
  let fixture: ComponentFixture<HostStub>;

  beforeEach(async () => {
    // The session's storage starts clean: each test decides who is signed in.
    localStorage.clear();
    fake = new FakeTransport();
    await TestBed.configureTestingModule({
      imports: [HostStub, ArticleDetail],
      providers: [
        provideRouter([
          { path: '', component: HostStub },
          { path: 'articles/:slug', component: ArticleDetail },
          // The revision route the author's Edit control travels to: the
          // navigation assertion reads the URL, not the screen.
          { path: 'editor/:slug', component: HostStub },
        ]),
        {
          provide: ApiTransport,
          useValue: fake satisfies Pick<
            ApiTransport,
            | 'getArticle'
            | 'listComments'
            | 'createComment'
            | 'deleteComment'
            | 'favoriteArticle'
            | 'unfavoriteArticle'
            | 'deleteArticle'
          >,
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

  it('links the author Profile at the profile route, for every reader', async () => {
    await openArticle();

    // The byline is the Profile's door — reading asks for no session, so
    // the link is offered to every visitor. The href is the canonical
    // profile route, and the accessible name says Profile, never User
    // (glossary): the visible text alone ("jake") does not say where it
    // travels.
    const link = host().querySelector('.author-name a');
    expect(link?.getAttribute('href')).toBe('/profile/jake');
    expect(link?.textContent).toBe('jake');
    expect(link?.getAttribute('aria-label')).toBe("View jake's Profile");
  });

  it('displays the Favorite count', async () => {
    await openArticle();

    expect(host().querySelector('.favorites')?.textContent).toContain('28');
  });

  it('carries the Article conversation beneath the body', async () => {
    await openArticle();

    // The comments the transport lists land on the screen — the writer and
    // the words, as rendered text.
    expect(host().querySelector('.comment-body')?.textContent).toContain(
      'Publishing with care is the whole trick.',
    );
    expect(host().textContent).toContain('Care beats speed every time.');
  });

  describe('the Favorite control', () => {
    /** The Favorite toggle, or a loud failure — a missing button is a broken screen. */
    function favoriteToggle(): HTMLElement {
      const toggle = host().querySelector<HTMLElement>('.favorite-toggle');
      if (toggle === null) {
        throw new Error('The screen renders no Favorite control');
      }
      return toggle;
    }

    /** Press the toggle the way a reader does, and let it settle. */
    async function pressFavorite(): Promise<void> {
      favoriteToggle().click();
      await fixture.whenStable();
      fixture.detectChanges();
    }

    it('offers the control to no signed-out reader', async () => {
      await openArticle();

      // The DOM proves the absence: a visitor without a session gets no
      // Favorite control to press.
      expect(host().querySelector('.favorite-toggle')).toBeNull();
    });

    describe('signed in', () => {
      beforeEach(async () => {
        TestBed.inject(SessionService).signIn(userFixture);
        await openArticle();
      });

      it('favorites the Article, and the count reflects the response', async () => {
        // The press asks the favorite endpoint for this Article — the route's
        // slug, not an invented one.
        await pressFavorite();

        expect(fake.favorited).toEqual(['how-to-npm']);
        // The count is the response's own: the toggle's reflection lands the
        // moment the API answers.
        expect(host().querySelector('.favorites')?.textContent).toContain('29');
        expect(favoriteToggle().textContent).toContain('Unfavorite');
      });

      it('undoes the Favorite, and the count falls back', async () => {
        await pressFavorite();
        await pressFavorite();

        // The second press travels the undo half — the same endpoint's
        // DELETE — and the count comes back down with it.
        expect(fake.unfavorited).toEqual(['how-to-npm']);
        expect(host().querySelector('.favorites')?.textContent).toContain('28');
        expect(favoriteToggle().textContent).toContain('Favorite');
      });

      it('has no axe violations', async () => {
        // The signed-in DOM carries the engagement controls: the same
        // accessibility bar applies to them.
        expect(await axe(host())).toHaveNoViolations();
      });
    });
  });

  describe("the author's Edit control", () => {
    /** The Edit control's anchor, or a loud failure — a missing link is a broken screen. */
    function editControl(): HTMLAnchorElement {
      const control = host().querySelector<HTMLAnchorElement>('.article-edit a');
      if (control === null) {
        throw new Error('The screen renders no Edit control');
      }
      return control;
    }

    /** Press the control the way an author does, and let it settle. */
    async function pressEdit(): Promise<void> {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      editControl().dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      await fixture.whenStable();
      fixture.detectChanges();
    }

    it('offers the control to no signed-out reader', async () => {
      await openArticle();

      // The DOM proves the absence: a visitor without a session gets no
      // Edit control to press.
      expect(host().querySelector('.article-edit')).toBeNull();
    });

    describe('signed in as the author', () => {
      beforeEach(async () => {
        // The fixture Article's author is jake (the session's reader): the
        // Edit control belongs to this screen's signed-in author.
        TestBed.inject(SessionService).signIn(userFixture);
        await openArticle();
      });

      it("offers Edit on the author's own Article, and it travels to the revision route", async () => {
        const edit = editControl();
        expect(edit.textContent).toContain('Edit');
        // The href is the revision route for this very Article — the route's
        // slug, not an invented one.
        expect(edit.getAttribute('href')).toBe('/editor/how-to-npm');

        await pressEdit();

        expect(TestBed.inject(Router).url).toBe('/editor/how-to-npm');
      });
    });

    describe('signed in as a reader who is not the author', () => {
      beforeEach(async () => {
        // mary did not write the fixture Article.
        TestBed.inject(SessionService).signIn(otherReaderFixture);
        await openArticle();
      });

      it('sees no Edit control — the capability is absent, not denied', () => {
        // The DOM proves the absence: the control never renders over
        // another Profile's Article, so there is no element to tamper
        // into existence.
        expect(host().querySelector('.article-edit')).toBeNull();
      });
    });
  });

  describe("the author's delete control", () => {
    /** The delete control, or a loud failure — a missing button is a broken screen. */
    function deleteControl(): HTMLElement {
      const control = host().querySelector<HTMLElement>('.article-delete');
      if (control === null) {
        throw new Error('The screen renders no delete control');
      }
      return control;
    }

    /** The delete control's native button — what a real press lands on
     * and what a cancellation returns focus to. */
    function deleteButton(): HTMLButtonElement {
      const button = deleteControl().querySelector('button');
      if (button === null) {
        throw new Error('The delete control renders no button');
      }
      return button;
    }

    /** Press the control the way an author does: the click lands on the
     * control's native button and bubbles up through its host — the path
     * a real browser delivers — and let it settle. */
    async function pressDelete(): Promise<void> {
      deleteButton().click();
      await fixture.whenStable();
      fixture.detectChanges();
    }

    /** The screen's own Confirm dialog — the retraction's — or a loud
     * failure. The page carries a second dialog now: the conversation's
     * retraction (ticket 04) lives nested inside the Comments section.
     * The Article's is the screen's own instance — a direct child of the
     * screen, not one nested under the conversation — so the selector
     * names that shape and reads the retraction's dialog, whichever
     * dialog renders first in the DOM. */
    function deleteDialog(): HTMLDialogElement {
      const dialog = host().querySelector<HTMLDialogElement>(
        'rw-article-detail > lib-confirm-dialog dialog',
      );
      if (dialog === null) {
        throw new Error('The screen renders no Confirm dialog');
      }
      return dialog;
    }

    /** The dialog's Cancel control, or a loud failure — a dialog with no
     * way out is a broken dialog. Read from the retraction's own dialog,
     * never the page's other dialogs. */
    function dialogCancel(): HTMLButtonElement {
      const control = deleteDialog().querySelector<HTMLButtonElement>(
        '.lib-confirm-dialog-cancel button',
      );
      if (control === null) {
        throw new Error('The Confirm dialog renders no Cancel control');
      }
      return control;
    }

    /** The dialog's Confirm control, or a loud failure — the retraction's
     * only door to the DELETE. Read from the retraction's own dialog,
     * never the page's other dialogs. */
    function dialogConfirm(): HTMLButtonElement {
      const control = deleteDialog().querySelector<HTMLButtonElement>(
        '.lib-confirm-dialog-confirm button',
      );
      if (control === null) {
        throw new Error('The Confirm dialog renders no Confirm control');
      }
      return control;
    }

    it('offers the control to no signed-out reader', async () => {
      await openArticle();

      // The DOM proves the absence: a visitor without a session gets no
      // delete control to press.
      expect(host().querySelector('.article-delete')).toBeNull();
    });

    describe('signed in as the author', () => {
      beforeEach(async () => {
        // The fixture Article's author is jake (the session's reader): the
        // delete control belongs to this screen's signed-in author.
        TestBed.inject(SessionService).signIn(userFixture);
        await openArticle();
      });

      it('asks before retracting: Delete opens the Confirm dialog with the copy, and sends nothing', async () => {
        await pressDelete();

        // The press asks; it does not retract.
        expect(deleteDialog().open).toBe(true);

        // The dialog states the question and the consequence — the app's
        // copy for an Article retraction.
        expect(
          deleteDialog().querySelector('.lib-confirm-dialog-heading')?.textContent.trim(),
        ).toBe('Delete article?');
        expect(
          deleteDialog().querySelector('.lib-confirm-dialog-message')?.textContent.trim(),
        ).toBe("This can't be undone.");

        // The dangerous choice is unmistakable: a destructive "Delete"
        // beside an explicit "Cancel".
        const confirm = deleteDialog().querySelector('.lib-confirm-dialog-confirm button');
        expect(confirm?.textContent.trim()).toBe('Delete');
        expect(confirm?.classList.contains('lib-button-destructive')).toBe(true);
        expect(
          deleteDialog().querySelector('.lib-confirm-dialog-cancel button')?.textContent.trim(),
        ).toBe('Cancel');

        // Nothing reached the transport, and the Article still stands:
        // a misclick costs a dialog, not the work.
        expect(fake.deletedArticles).toEqual([]);
        expect(host().querySelector('.body')).not.toBeNull();
        expect(TestBed.inject(Router).url).toBe('/articles/how-to-npm');
      });

      it('cancelling leaves the Article in place, sends no DELETE, and returns focus to the Delete control', async () => {
        // jsdom focuses only elements connected to a document, so the
        // fixture must live in the document for the focus story to be
        // observable.
        document.body.appendChild(host());

        // The author stands on the Delete control when the dialog opens.
        const pressed = deleteButton();
        pressed.focus();
        expect(document.activeElement).toBe(pressed);

        await pressDelete();

        // The platform claims the dialog's initial focus — a real browser
        // moves it to Cancel when showModal() opens the dialog; the jsdom
        // stand-in does not, so the test moves it the way the platform
        // would. The cancel focus return is only observable from here: if
        // the press was not remembered, focus stays on the dialog's Cancel
        // and never goes home.
        dialogCancel().focus();
        expect(document.activeElement).toBe(dialogCancel());

        // The author backs out: the explicit way out is Cancel.
        dialogCancel().click();
        await fixture.whenStable();
        fixture.detectChanges();

        // The backing-out sent nothing...
        expect(fake.deletedArticles).toEqual([]);
        // ...left the Article in place...
        expect(host().querySelector('.body')).not.toBeNull();
        expect(TestBed.inject(Router).url).toBe('/articles/how-to-npm');
        // ...and closed the dialog.
        expect(deleteDialog().open).toBe(false);
        // The author keeps their place on the page: focus returned to the
        // Delete control they pressed.
        expect(document.activeElement).toBe(pressed);

        host().remove();
      });

      it('confirming retracts the Article: the DELETE travels, the dialog holds pending while it does, and the author lands home', async () => {
        // Hold the answer open: the in-flight story is observable only while
        // the API has not spoken, so the test holds the response itself.
        let releaseDelete: () => void = () => {};
        fake.deleteArticleOutcome = new Promise<void>((resolve) => {
          releaseDelete = resolve;
        });

        await pressDelete();
        dialogConfirm().click();
        await fixture.whenStable();
        fixture.detectChanges();

        // The confirmation sent the DELETE — the route's slug, nothing
        // invented.
        expect(fake.deletedArticles).toEqual(['how-to-npm']);

        // The dialog holds while the answer travels: Confirm speaks the
        // pending copy in its busy state, and the dialog cannot go away
        // mid-flight — the retraction is not done until the API says so.
        const confirmButton = deleteDialog().querySelector('.lib-confirm-dialog-confirm button');
        expect(confirmButton?.textContent.trim()).toBe('Deleting…');
        expect(confirmButton?.getAttribute('aria-busy')).toBe('true');
        expect(deleteDialog().open).toBe(true);

        // A dismissal while pending is refused: even the explicit way out
        // waits for the answer.
        dialogCancel().click();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(deleteDialog().open).toBe(true);

        // The API accepts: the author lands home — the retracted Article
        // is gone from the page's world.
        //
        // The handler's writes land with the answer, after the press: the
        // first settle cycle runs them, and the second waits out what they
        // schedule — the page's change detection and the home navigation's
        // own commits. (One cycle would read the URL before either lands.)
        releaseDelete();
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(TestBed.inject(Router).url).toBe('/');
      });

      it('a Confirm that lands while one already travels is refused, so the retraction travels once', async () => {
        // Hold the answer open: the in-flight window is observable only
        // while the API has not spoken.
        let releaseDelete: () => void = () => {};
        fake.deleteArticleOutcome = new Promise<void>((resolve) => {
          releaseDelete = resolve;
        });

        await pressDelete();
        dialogConfirm().click();

        // The second press lands in the window before the page repaints
        // Confirm's busy state — the Button's own busy refusal has not
        // rendered yet — so the handler's in-flight guard is the only door
        // left. No matter how many times the author asks while one travels,
        // the retraction travels once.
        dialogConfirm().click();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(fake.deletedArticles).toEqual(['how-to-npm']);
        // The refusal of the second press is invisible by design: the first
        // one still holds the dialog's pending state.
        expect(deleteDialog().open).toBe(true);

        // The held answer lands: one DELETE, one landing home.
        releaseDelete();
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(TestBed.inject(Router).url).toBe('/');
      });

      it('the API refuses the retraction: its words speak inside the dialog, the Article stands, and a retry travels again', async () => {
        await pressDelete();

        // The API refuses the retraction in its own words: the refusal is
        // armed as the answer Confirm receives, and travels nowhere but
        // the handler already listening for it.
        fake.deleteArticleOutcome = Promise.reject(
          new ApiTransportError([{ field: null, message: 'The Article is forbidden.' }]),
        );
        dialogConfirm().click();
        await fixture.whenStable();
        fixture.detectChanges();

        // The refusal speaks inside the dialog — the alert region, the
        // API's own words. Not out on the page: the dialog is where the
        // author acts, and the page carries no failure paragraph of its own.
        expect(deleteDialog().querySelector('[role="alert"]')?.textContent).toContain(
          'The Article is forbidden.',
        );
        // The dialog stays open: the author can retry or back out, and
        // Confirm accepts the retry — the refusal is not a dead end.
        expect(deleteDialog().open).toBe(true);
        expect(host().querySelector('.delete-failed')).toBeNull();
        // The Article stands: the refusal traveled nowhere but the dialog.
        expect(TestBed.inject(Router).url).toBe('/articles/how-to-npm');

        // A retry travels again: the re-armed answer is accepted, the
        // second DELETE goes, and the author lands home.
        fake.deleteArticleOutcome = Promise.resolve();
        dialogConfirm().click();
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(fake.deletedArticles).toEqual(['how-to-npm', 'how-to-npm']);
        expect(TestBed.inject(Router).url).toBe('/');
      });

      it('a failure that never reached the API gets one honest voice inside the dialog', async () => {
        await pressDelete();

        // The network itself failed: no API words exist to speak, so the
        // dialog gives the honest fallback instead of silence.
        fake.deleteArticleOutcome = Promise.reject(new Error('socket hang up'));
        dialogConfirm().click();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(deleteDialog().querySelector('[role="alert"]')?.textContent).toContain(
          'The Article could not be deleted. Try again.',
        );
        // The Article stands and the dialog remains the author's door:
        // the refusal is spoken where the retry lives.
        expect(deleteDialog().open).toBe(true);
        expect(TestBed.inject(Router).url).toBe('/articles/how-to-npm');
      });

      it('has no axe violations', async () => {
        // The author's DOM carries the destructive control and the dialog
        // it opens: the same accessibility bar applies to them.
        expect(await axe(host())).toHaveNoViolations();
      });
    });

    describe('signed in as a reader who is not the author', () => {
      beforeEach(async () => {
        // mary did not write the fixture Article.
        TestBed.inject(SessionService).signIn(otherReaderFixture);
        await openArticle();
      });

      it('sees no delete control — the capability is absent, not denied', () => {
        // The DOM proves the absence: the control never renders over
        // another Profile's Article, so there is no element to tamper
        // into existence.
        expect(host().querySelector('.article-delete')).toBeNull();
      });

      it("still sees the Favorite control, every signed-in reader's own", () => {
        // The ownership gate is the delete control's alone: the Favorite
        // toggle stays for the reader who is not the author.
        expect(host().querySelector('.favorite-toggle')).not.toBeNull();
      });
    });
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
