import { ComponentFixture, TestBed } from '@angular/core/testing';
import { axe } from 'vitest-axe';
import type { components } from '../../../../../contracts/api';
import { ArticleComments } from './article-comments';
import { ApiTransport, ApiTransportError } from '../session/api-transport';
import { SessionService } from '../session/session';

// Contract-typed fixtures (ADR 0002): the conversation is the contract's
// exact shape — each Comment carries its writer as a Profile, the way
// Comments name their authors (glossary).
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

/** The signed-in reader: the User the session stores, token included. */
const userFixture: components['schemas']['User'] = {
  email: 'jake@jake.jake',
  token: 'token_0162c29ee88663f7d35d8cfa43bd8258',
  username: 'jake',
  bio: null,
  image: null,
};

/**
 * The section's one fake — the transport boundary. The conversation it
 * lists, the comment it writes and the retraction it sends are all
 * recorded and replayed from outcomes the test arms. The `satisfies` at
 * the injection site keeps the fake in lockstep with the transport's
 * public surface, so a drifted contract fails here, not in the browser.
 */
class FakeTransport {
  /** The slugs the section asked the comments endpoint about, in order. */
  readonly commentsAskedFor: string[] = [];
  /** The comments the section composed, each with the slug it was written
   * on, in order. */
  readonly created: { slug: string; comment: components['schemas']['NewComment'] }[] = [];
  /** The retractions the section sent, each naming the comment's id. */
  readonly deleted: { slug: string; id: number }[] = [];

  /** The outcome the test arms for listComments. */
  commentsOutcome: Promise<components['schemas']['Comment'][]> = Promise.resolve([
    jakesCommentFixture,
    marysCommentFixture,
  ]);
  /** The outcome the test arms for createComment. */
  createdCommentOutcome: Promise<components['schemas']['Comment']> =
    Promise.resolve(createdCommentFixture);
  /** The outcome the test arms for deleteComment. */
  deleteOutcome: Promise<void> = Promise.resolve();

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
    return this.deleteOutcome;
  }
}

describe('ArticleComments', () => {
  let fake: FakeTransport;
  let fixture: ComponentFixture<ArticleComments>;

  beforeEach(async () => {
    // The session's storage starts clean: each test decides who is signed in.
    localStorage.clear();
    fake = new FakeTransport();
    await TestBed.configureTestingModule({
      imports: [ArticleComments],
      providers: [
        {
          provide: ApiTransport,
          useValue: fake satisfies Pick<
            ApiTransport,
            'listComments' | 'createComment' | 'deleteComment'
          >,
        },
      ],
    }).compileComponents();
  });

  /** Open the section the way the article screen embeds it: built, told
   * which Article's conversation to carry, rendered — which is what starts
   * the conversation load, so an armed rejection is handled the moment it
   * is armed — and let to settle. jsdom only focuses elements connected to
   * a document, so the section lives in the document for the focus story
   * to be meaningful (cancel returns to the Delete control; a successful
   * deletion lands focus on the Comments heading). A test may open the
   * section more than once; only one section is ever on screen. */
  async function openSection(): Promise<void> {
    document.body.querySelectorAll('rw-article-comments').forEach((stale) => {
      stale.remove();
    });
    fixture = TestBed.createComponent(ArticleComments);
    fixture.componentRef.setInput('slug', 'how-to-npm');
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** The section's rendered root, as the assertions read it. */
  function host(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  /** Every rendered Comment, in the order the API listed them. */
  function comments(): HTMLElement[] {
    return Array.from(host().querySelectorAll('.comment'));
  }

  /** The rendered Comment a writer authored, or a loud failure. */
  function commentOf(username: string): HTMLElement {
    const found = comments().find((comment) =>
      comment.querySelector('.comment-author')?.textContent.includes(username),
    );
    if (found === undefined) {
      throw new Error(`No Comment by ${username} is rendered`);
    }
    return found;
  }

  /** The rendered Comment carrying these words, or a loud failure. */
  function commentWith(body: string): HTMLElement {
    const found = comments().find((comment) =>
      comment.querySelector('.comment-body')?.textContent.includes(body),
    );
    if (found === undefined) {
      throw new Error(`No rendered Comment carries: ${body}`);
    }
    return found;
  }

  /** Every delete control on screen, as DOM queries count them. */
  function deleteControls(): HTMLElement[] {
    return Array.from(host().querySelectorAll('.comment-delete'));
  }

  /** Type a comment the way a writer does: value, then the input event. */
  async function typeComment(value: string): Promise<void> {
    const textarea = host().querySelector<HTMLTextAreaElement>('textarea');
    if (textarea === null) {
      throw new Error('The section renders no comment textarea');
    }
    textarea.value = value;
    textarea.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** The composer's post button, or a loud failure. */
  function postButton(): HTMLButtonElement {
    const button = host().querySelector<HTMLButtonElement>('button[type="submit"]');
    if (button === null) {
      throw new Error('The section renders no post button');
    }
    return button;
  }

  /** Post the composer the way a writer does: press, let it settle. */
  async function post(): Promise<void> {
    postButton().click();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** Press a rendered Comment's Delete the way its writer does: the
   * click lands on the control's native button and bubbles up through
   * its host — the path a real browser delivers, not one that skips
   * the button. */
  async function pressDelete(comment: HTMLElement): Promise<void> {
    const button = comment.querySelector<HTMLButtonElement>('.comment-delete button');
    if (button === null) {
      throw new Error('The Comment renders no delete button');
    }
    button.click();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** The section's one Confirm dialog, as the DOM carries it. */
  function dialog(): HTMLDialogElement {
    const found = host().querySelector<HTMLDialogElement>('lib-confirm-dialog dialog');
    if (found === null) {
      throw new Error('The section renders no confirm dialog');
    }
    return found;
  }

  /** The dialog's Confirm button, or a loud failure. */
  function dialogConfirmButton(): HTMLButtonElement {
    const found = dialog().querySelector<HTMLButtonElement>('.lib-confirm-dialog-confirm button');
    if (found === null) {
      throw new Error('The dialog renders no confirm button');
    }
    return found;
  }

  /** The dialog's Cancel button, or a loud failure. */
  function dialogCancelButton(): HTMLButtonElement {
    const found = dialog().querySelector<HTMLButtonElement>('.lib-confirm-dialog-cancel button');
    if (found === null) {
      throw new Error('The dialog renders no cancel button');
    }
    return found;
  }

  /** Confirm the dialog the way a writer whose choice is yes does:
   * press, let it settle. */
  async function confirmDeleteDialog(): Promise<void> {
    dialogConfirmButton().click();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** Back out of the dialog the way a writer whose choice is no does:
   * press Cancel, let it settle. */
  async function cancelDeleteDialog(): Promise<void> {
    dialogCancelButton().click();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** The Delete control's button — the focus target a cancellation
   * returns to. */
  function deleteButtonOf(comment: HTMLElement): HTMLButtonElement {
    const button = comment.querySelector<HTMLButtonElement>('.comment-delete button');
    if (button === null) {
      throw new Error('The Comment renders no delete button');
    }
    return button;
  }

  /** The Comments heading — where focus lands once a retraction has
   * succeeded. */
  function commentsHeading(): HTMLElement {
    const found = host().querySelector<HTMLElement>('.comments-heading');
    if (found === null) {
      throw new Error('The section renders no comments heading');
    }
    return found;
  }

  describe('the conversation', () => {
    beforeEach(async () => {
      await openSection();
    });

    it('lists it from the comments endpoint, under the slug the section carries', () => {
      // The section asks for exactly the Article it was told about.
      expect(fake.commentsAskedFor).toEqual(['how-to-npm']);

      // Each Comment renders its writer, the written words, and its own
      // timestamp — the conversation as rendered text, not just state.
      const jakesComment = commentOf('jake');
      expect(jakesComment.querySelector('.comment-body')?.textContent).toContain(
        'Publishing with care is the whole trick.',
      );
      const marysComment = commentOf('mary');
      expect(marysComment.querySelector('.comment-body')?.textContent).toContain(
        'Care beats speed every time.',
      );
      expect(jakesComment.querySelector('.comment-date')?.textContent).toContain('2026');
      expect(marysComment.querySelector('.comment-date')?.textContent).toContain('2026');
    });

    it('speaks when the conversation could not be loaded', async () => {
      // Arm the failure before opening: a rejected list is an honest empty
      // conversation, not a silent one.
      fake.commentsOutcome = Promise.reject(new ApiTransportError([]));
      await openSection();

      expect(host().textContent).toContain('The conversation could not be loaded.');
      expect(comments()).toHaveLength(0);
    });
  });

  describe('the delete controls', () => {
    describe('for a signed-out reader', () => {
      beforeEach(async () => {
        await openSection();
      });

      it('render on no Comment — tampering is impossible, not merely unlikely', () => {
        // The DOM proves the absence: a visitor without a session gets no
        // delete control over anyone's Comment. No button of any kind
        // lives inside any rendered Comment.
        expect(deleteControls()).toHaveLength(0);
        expect(comments().every((comment) => comment.querySelector('button') === null)).toBe(true);
      });
    });

    describe('for the writer signed in', () => {
      beforeEach(async () => {
        TestBed.inject(SessionService).signIn(userFixture);
        await openSection();
      });

      it('render over the Comments the reader wrote — and only those', () => {
        // jake signed in: his Comment carries the control…
        expect(commentOf('jake').querySelector('.comment-delete')).not.toBeNull();
        // …and mary's carries nothing. The DOM query is the proof: no
        // button of any kind lives inside her Comment.
        expect(commentOf('mary').querySelector('button')).toBeNull();
        expect(deleteControls()).toHaveLength(1);
      });

      it('asks before retracting: pressing Delete opens the dialog, and no DELETE travels', async () => {
        await pressDelete(commentOf('jake'));

        // The press interrupts the page with the dialog — a misclick costs
        // a dialog, not the work. Nothing travels until the choice is made.
        expect(fake.deleted).toHaveLength(0);
        // The interruption carries the ticket's copy, word for word.
        expect(dialog().querySelector('.lib-confirm-dialog-heading')?.textContent).toBe(
          'Delete comment?',
        );
        expect(dialog().querySelector('.lib-confirm-dialog-message')?.textContent).toContain(
          "This can't be undone.",
        );
        expect(dialogConfirmButton().textContent.trim()).toBe('Delete');
        expect(dialogCancelButton().textContent.trim()).toBe('Cancel');
        // The Comment stays while the dialog holds the decision.
        expect(dialog().open).toBe(true);
        expect(commentOf('jake').querySelector('.comment-body')?.textContent).toContain(
          'Publishing with care is the whole trick.',
        );
      });

      it('cancels: no DELETE travels, the Comment stays, and focus returns to its Delete control', async () => {
        await pressDelete(commentOf('jake'));
        await cancelDeleteDialog();

        // The writer backed out: nothing was retracted…
        expect(fake.deleted).toHaveLength(0);
        expect(commentOf('jake').querySelector('.comment-body')?.textContent).toContain(
          'Publishing with care is the whole trick.',
        );
        expect(dialog().open).toBe(false);
        // …and they keep their place on the page: focus returns to the
        // Delete control they pressed, so the keyboard user is never
        // dropped.
        expect(document.activeElement).toBe(deleteButtonOf(commentOf('jake')));
      });

      // jsdom does not synthesize Escape — the platform's cancel event is
      // dispatched directly, the way a browser would deliver it. Every
      // dismissal door ends at the same cancellation, so this one carries
      // the focus return too.
      it('cancels on Escape: no DELETE travels, and focus returns to its Delete control', async () => {
        await pressDelete(commentOf('jake'));
        dialog().dispatchEvent(new Event('cancel'));
        await fixture.whenStable();
        fixture.detectChanges();

        expect(fake.deleted).toHaveLength(0);
        expect(dialog().open).toBe(false);
        expect(document.activeElement).toBe(deleteButtonOf(commentOf('jake')));
      });

      // A backdrop click arrives targeted at the dialog element itself;
      // a non-zero coordinate reads as outside its degenerate (unlaid-out)
      // box — the same steering the molecule's own backdrop tests use.
      it('cancels on a backdrop click: no DELETE travels, and focus returns to its Delete control', async () => {
        await pressDelete(commentOf('jake'));
        dialog().dispatchEvent(new MouseEvent('click', { clientX: 10, clientY: 10 }));
        await fixture.whenStable();
        fixture.detectChanges();

        expect(fake.deleted).toHaveLength(0);
        expect(dialog().open).toBe(false);
        expect(document.activeElement).toBe(deleteButtonOf(commentOf('jake')));
      });

      it('confirms: the DELETE travels, the Comment leaves, the dialog closes, and focus lands on the heading', async () => {
        await pressDelete(commentOf('jake'));
        await confirmDeleteDialog();

        // The retraction travels the Comment's own endpoint, naming it by
        // the id the API gave it.
        expect(fake.deleted).toEqual([{ slug: 'how-to-npm', id: 1 }]);
        // The retracted Comment leaves the rendered conversation; the one
        // the reader did not write stays.
        expect(host().textContent).not.toContain('Publishing with care is the whole trick.');
        expect(commentOf('mary').querySelector('.comment-body')?.textContent).toContain(
          'Care beats speed every time.',
        );
        expect(dialog().open).toBe(false);
        // The retracted Comment's control is gone with it, so the
        // conversation's head is the writer's new place: focus lands on
        // the Comments heading.
        expect(document.activeElement).toBe(commentsHeading());
      });

      it('holds the dialog pending while the DELETE is in flight, and refuses dismissals', async () => {
        let resolveDelete: () => void = () => {};
        fake.deleteOutcome = new Promise<void>((resolve) => {
          resolveDelete = resolve;
        });

        await pressDelete(commentOf('jake'));
        dialogConfirmButton().click();
        await fixture.whenStable();
        fixture.detectChanges();

        // The DELETE travels, and the dialog holds the page: Confirm
        // yields with the in-flight label while the request travels.
        expect(fake.deleted).toEqual([{ slug: 'how-to-npm', id: 1 }]);
        expect(dialog().open).toBe(true);
        expect(dialogConfirmButton().textContent).toContain('Deleting…');

        // A dismissal while pending is refused — the API must answer
        // before the dialog can go away.
        await cancelDeleteDialog();
        expect(dialog().open).toBe(true);

        // The API answers: only then does the dialog close.
        resolveDelete();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(dialog().open).toBe(false);
      });

      it("speaks a refused DELETE inside the dialog, in the API's words, and lets the writer retry", async () => {
        await pressDelete(commentOf('jake'));

        // A refused retraction: the reason for the refusal speaks inside
        // the dialog — where the choice was made — never as a paragraph
        // on the page. The outcome is armed right before the Confirm, so
        // the rejection is attended the moment the DELETE travels.
        fake.deleteOutcome = Promise.reject(
          new ApiTransportError([{ field: null, message: 'Not allowed.' }]),
        );
        await confirmDeleteDialog();

        expect(dialog().querySelector('[role="alert"]')?.textContent).toContain('Not allowed.');
        // The Comment stays, and the dialog stays open for a retry.
        expect(commentOf('jake').querySelector('.comment-body')?.textContent).toContain(
          'Publishing with care is the whole trick.',
        );
        expect(dialog().open).toBe(true);
        // The page-level retraction failure paragraph is gone: no
        // paragraph outside the dialog carries the refusal.
        expect(host().querySelector('p.form-error')?.textContent ?? '').not.toContain(
          'Not allowed.',
        );

        // The retry: the writer confirms again, and this time it travels.
        fake.deleteOutcome = Promise.resolve();
        await confirmDeleteDialog();

        expect(fake.deleted).toHaveLength(2);
        expect(dialog().open).toBe(false);
        expect(document.activeElement).toBe(commentsHeading());
      });
    });
  });

  describe('the composer', () => {
    describe('for a signed-out reader', () => {
      beforeEach(async () => {
        await openSection();
      });

      it('offers none — writing a Comment takes a session', () => {
        expect(host().querySelector('textarea')).toBeNull();
        expect(host().querySelector('button[type="submit"]')).toBeNull();
      });
    });

    describe('for a signed-in writer', () => {
      beforeEach(async () => {
        TestBed.inject(SessionService).signIn(userFixture);
        await openSection();
      });

      it('posts a typed Comment through the Signal Form, and it appears on the Article', async () => {
        await typeComment('A fresh thought, published.');
        await post();

        // The typed words travel as the contract's exact shape, on the
        // Article's own slug.
        expect(fake.created).toEqual([
          { slug: 'how-to-npm', comment: { body: 'A fresh thought, published.' } },
        ]);
        // The Comment the API returned — its own id and stamps — joins the
        // conversation, rendered with its writer.
        expect(
          commentWith('A fresh thought, published.').querySelector('.comment-author')?.textContent,
        ).toContain('jake');
        // The composer resets for the next thought, and no scolding follows
        // a successful post.
        expect(host().querySelector('textarea')?.value).toBe('');
        expect(host().textContent).not.toContain('required');
      });

      it('sends no Comment the schema rejects', async () => {
        // A blank post attempt: the schema speaks, and nothing reaches the
        // API — the Signal Form is the gate, not the template.
        await post();

        expect(host().textContent).toContain('A comment is required.');
        expect(fake.created).toHaveLength(0);
      });

      it('yields the post button while the request is in flight', async () => {
        let resolvePost: (comment: components['schemas']['Comment']) => void = () => {};
        fake.createdCommentOutcome = new Promise<components['schemas']['Comment']>((resolve) => {
          resolvePost = resolve;
        });
        await typeComment('A fresh thought, published.');

        postButton().click();
        await fixture.whenStable();
        fixture.detectChanges();
        // The request travels: a second press would post twice.
        expect(postButton().disabled).toBe(true);

        resolvePost(createdCommentFixture);
        await fixture.whenStable();
        fixture.detectChanges();
        expect(comments()).toHaveLength(3);
      });

      it('keeps the typed words when the API rejects, and lets one speak', async () => {
        await typeComment('A fresh thought, published.');
        // The failure maps to no field (a Comment's keys are not form
        // fields): it gets one honest voice at the composer's root.
        fake.createdCommentOutcome = Promise.reject(
          new ApiTransportError([{ field: null, message: 'The Comment is too long.' }]),
        );

        await post();

        expect(host().textContent).toContain('The Comment is too long.');
        // The rejected post leaves the words typed, and the button yields
        // back: a retry is one press away.
        expect(host().querySelector('textarea')?.value).toBe('A fresh thought, published.');
        expect(postButton().disabled).toBe(false);
      });
    });
  });

  it('has no axe violations', async () => {
    // The signed-in DOM carries the composer and the delete control: the
    // same accessibility bar applies to the whole section.
    TestBed.inject(SessionService).signIn(userFixture);
    await openSection();

    expect(await axe(host())).toHaveNoViolations();
  });
});
