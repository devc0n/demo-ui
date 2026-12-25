import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { Button, ConfirmDialog, Textarea } from 'demo-ui';
import { form, required, submit, type TreeValidationResult } from '@angular/forms/signals';
import type { components } from '../../../../../contracts/api';
import { SERVICE_UNREACHABLE_MESSAGE } from '../failure-copy';
import { ApiTransport, ApiTransportError } from '../session/api-transport';
import { SessionService } from '../session/session';

type ArticleComment = components['schemas']['Comment'];

/**
 * The Article's conversation (ticket 09): the Comments an Article carries,
 * the composer that joins them, and the retraction a writer holds over
 * what they said.
 *
 * The section speaks to the API only through the transport (ADR 0002):
 * the conversation is listed once for the slug it carries, a composed
 * Comment travels as the contract's exact shape, and a retraction names
 * the Comment by the id the API gave it.
 *
 * Composition is a Signal Form: the schema owns the validation — an empty
 * Comment never reaches the API — and a rejection speaks where the writer
 * can act on it, never as scolding on render.
 *
 * The retraction gate is the session itself: the delete control renders
 * only over the Comments the signed-in reader wrote, so a reader who did
 * not write a Comment sees no control over anyone else's — tampering is
 * impossible at the DOM level, not merely unlikely (the spec's DOM query
 * proves the absence).
 */
@Component({
  selector: 'rw-article-comments',
  imports: [DatePipe, Button, Textarea, ConfirmDialog],
  styleUrl: './article-comments.css',
  template: `
    <section class="comments">
      <!-- tabindex="-1": the heading is programmatically focusable — where
           focus lands once a confirmed retraction has taken the pressed
           control away with the Comment — without joining the tab order. -->
      <h2 class="comments-heading" #commentsHeading tabindex="-1">Comments</h2>
      @if (loadFailed()) {
        <p class="load-failed">The conversation could not be loaded.</p>
      } @else {
        @for (comment of comments(); track comment.id) {
          <article class="comment">
            <header class="comment-header">
              <p class="comment-author">{{ comment.author.username }}</p>
              <!-- [attr.] carries the ISO stamp machine-readably: the
                   datetime attribute is not a known property of <time> to
                   Angular's template checker, so it travels as an
                   attribute. -->
              <time class="comment-date" [attr.datetime]="comment.createdAt">
                {{ comment.createdAt | date: 'mediumDate' }}
              </time>
              @if (comment.author.username === readerUsername()) {
                <lib-button
                  class="comment-delete"
                  variant="ghost"
                  size="sm"
                  (click)="askToDelete(comment, $event)"
                >
                  Delete
                </lib-button>
              }
            </header>
            <p class="comment-body">{{ comment.body }}</p>
          </article>
        }
        @if (readerUsername() !== null) {
          <form class="comment-form" (submit)="onSubmit($event)">
            <div class="field">
              <lib-textarea
                label="Comment"
                placeholder="Join the conversation"
                [(value)]="commentForm.body().value"
              />
              @if (bodyError(); as message) {
                <p class="field-error">{{ message }}</p>
              }
            </div>
            @if (formError(); as message) {
              <p class="form-error">{{ message }}</p>
            }
            <lib-button type="submit" [disabled]="isSubmitting()">Comment</lib-button>
          </form>
        }
      }
      <!-- The section's one Confirm dialog (ticket 04): a retraction asks
           here before anything travels. The DELETE leaves only after
           Confirm; a refusal speaks inside the dialog, and a cancel
           returns focus to the control the writer pressed. -->
      <lib-confirm-dialog
        heading="Delete comment?"
        [(open)]="deleteDialogOpen"
        confirmLabel="Delete"
        confirmVariant="destructive"
        pendingLabel="Deleting…"
        [pending]="deleteInFlight()"
        [error]="deleteFailure()"
        (confirmed)="onDeleteConfirmed()"
        (cancelled)="onDeleteCancelled()"
      >
        This can't be undone.
      </lib-confirm-dialog>
    </section>
  `,
})
export class ArticleComments implements OnInit {
  /** The Article whose conversation this section carries: the slug the
   * article screen was opened with, bound by the parent's template. */
  readonly slug = input.required<string>();

  private readonly transport = inject(ApiTransport);
  private readonly session = inject(SessionService);

  /** The conversation the API listed, in the order it arrived. */
  private readonly comments = signal<ArticleComment[]>([]);
  /** The conversation the section could not load: an honest empty state. */
  private readonly loadFailed = signal(false);

  /**
   * The section's one Confirm dialog (ticket 04): the writer's Delete
   * interrupts the page with it instead of retracting at once. Two-way
   * bound: the dialog's own dismissals write it back, and the section
   * closes it once a confirmed DELETE has actually succeeded.
   */
  protected readonly deleteDialogOpen = model(false);

  /** The Comment the writer asked to delete, held while the dialog holds
   * the decision — and the DELETE, once confirmed, names it by this same
   * id. Null while no deletion awaits the writer's choice. */
  private readonly commentAwaitingDelete = signal<ArticleComment | null>(null);

  /** Whether the DELETE travels: the dialog holds pending while the
   * request does, refusing every dismissal until the API answers. */
  private readonly deleteInFlight = signal(false);

  /** The words of a refused DELETE, spoken inside the dialog — the reason
   * for the refusal lands where the choice was made, and Confirm accepts
   * the retry. Null while none is owed. */
  private readonly deleteFailure = signal<string | null>(null);

  /** The Delete control's button the writer pressed: where focus returns
   * when they cancel — their place on the page, never dropped. */
  private readonly pressedDeleteButton = signal<HTMLElement | null>(null);

  /** The Comments heading: a successful retraction takes the pressed
   * control away with the Comment, so the conversation's head is where
   * focus lands next. */
  private readonly commentsHeading = viewChild<ElementRef<HTMLHeadingElement>>('commentsHeading');

  /**
   * Where focus owes a landing once the dialog is gone: the pressed
   * Delete control on a cancellation, the Comments heading on a success.
   * The after-render effect below spends it — after-render hooks run
   * after the dialog has actually closed (change detection runs first in
   * the tick), so the landing target is never inert behind the open
   * dialog.
   */
  private readonly focusOwed = signal<'cancel' | 'success' | null>(null);

  constructor() {
    // The focus landing, spent once: the dialog is gone by the time this
    // runs, so whichever target it names is focusable.
    afterRenderEffect(() => {
      const owed = this.focusOwed();
      if (owed === null) {
        return;
      }
      this.focusOwed.set(null);
      if (owed === 'success') {
        this.commentsHeading()?.nativeElement.focus();
      } else {
        this.pressedDeleteButton()?.focus();
      }
    });
  }

  /** The composer's model: what the writer types. */
  private readonly model = signal<{ body: string }>({ body: '' });

  /**
   * The Signal Form over the model: the schema is the validation — an empty
   * Comment never travels. The message is the writer's own — what is
   * missing — never the validator's vocabulary.
   */
  protected readonly commentForm = form(this.model, (p) => {
    required(p.body, { message: 'A comment is required.' });
  });

  /** Whether a post attempt has happened: from then on the composer speaks
   * — errors are feedback on action, never scolding on render. */
  private readonly submitted = signal(false);

  /**
   * The form's in-flight state, straight from the field state: the button
   * yields while the request travels, so a second press cannot post twice.
   */
  protected readonly isSubmitting = computed(() => this.commentForm().submitting());

  /** What the field owes the writer, shown once a post has been attempted. */
  protected readonly bodyError = computed(() =>
    this.submitted() ? (this.commentForm.body().errors()[0]?.message ?? null) : null,
  );

  /**
   * What the composer owes when no single field owns it: an API failure
   * that maps to no field, or a request that never reached the API at all.
   */
  protected readonly formError = computed(() => this.commentForm().errors()[0]?.message ?? null);

  /**
   * The reader's username, or null while signed out. Both engagement
   * controls hang on it: the composer renders only with a session, and the
   * delete control only over the Comments this reader wrote.
   */
  protected readonly readerUsername = computed(() => this.session.user()?.username ?? null);

  /**
   * The conversation travels on its own: the Comments land in the signal,
   * or the section says it could not load them. Nothing else.
   */
  ngOnInit(): void {
    void this.transport.listComments(this.slug()).then(
      (comments) => {
        this.comments.set(comments);
      },
      () => {
        this.loadFailed.set(true);
      },
    );
  }

  /**
   * A post attempt: mark the attempt (so the composer may speak), then
   * submit — Signal Forms runs the action only when the schema is
   * satisfied. The words travel as the contract's exact shape; the
   * Comment the API returns — its own id and stamps — joins the
   * conversation, and the composer resets for the next thought.
   */
  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.submitted.set(true);
    await submit(this.commentForm, {
      action: async () => {
        const body = this.commentForm().value().body;
        try {
          const comment = await this.transport.createComment(this.slug(), { body });
          this.comments.update((existing) => [...existing, comment]);
          this.model.set({ body: '' });
          this.submitted.set(false);
          return undefined;
        } catch (error) {
          return this.failuresFrom(error);
        }
      },
    });
  }

  /** The writer pressed a Delete control: the dialog asks before anything
   * travels. The pressed control itself is remembered — a cancellation
   * returns focus to it. */
  protected askToDelete(comment: ArticleComment, event: Event): void {
    const button = (event.target as HTMLElement).querySelector('button');
    if (button instanceof HTMLElement) {
      this.pressedDeleteButton.set(button);
    }
    this.deleteFailure.set(null);
    this.commentAwaitingDelete.set(comment);
    this.deleteDialogOpen.set(true);
  }

  /** The writer said yes. The DELETE travels naming the Comment's id;
   * the dialog holds pending while it does. Only a success closes the
   * dialog and retracts the Comment. */
  protected async onDeleteConfirmed(): Promise<void> {
    const comment = this.commentAwaitingDelete();
    if (comment === null) {
      return;
    }
    this.deleteFailure.set(null);
    this.deleteInFlight.set(true);
    try {
      await this.transport.deleteComment(this.slug(), comment.id);
      // The retraction succeeded: the Comment leaves the rendered
      // conversation, the dialog closes, and focus lands on the heading —
      // the pressed control went away with it.
      this.comments.update((existing) => existing.filter((kept) => kept.id !== comment.id));
      this.deleteDialogOpen.set(false);
      this.focusOwed.set('success');
    } catch (error) {
      // The API refused: its own words speak inside the dialog — where
      // the choice was made — and Confirm accepts the retry.
      this.deleteFailure.set(this.messageFrom(error));
    } finally {
      this.deleteInFlight.set(false);
    }
  }

  /** The writer backed out. Nothing traveled; the dialog's own dismissal
   * closed it, and focus returns to the Delete control they pressed. */
  protected onDeleteCancelled(): void {
    this.commentAwaitingDelete.set(null);
    this.deleteFailure.set(null);
    this.focusOwed.set('cancel');
  }

  /**
   * The failures to attach to the composer: the transport's mapped
   * failures — a Comment's error keys are not form fields, so each failure
   * lands at the form's root, the one place a writer can act on it — or,
   * when the failure never reached the API, one voice at the root.
   */
  private failuresFrom(error: unknown): TreeValidationResult {
    if (error instanceof ApiTransportError) {
      return error.failures.map((failure) => ({
        kind: 'server',
        message: failure.message,
        fieldTree: this.commentForm,
      }));
    }
    return [{ kind: 'server', message: SERVICE_UNREACHABLE_MESSAGE }];
  }

  /** The sentence a refused retraction speaks: the API's own when it gave
   * one, an honest fallback when it did not. */
  private messageFrom(error: unknown): string {
    if (error instanceof ApiTransportError && error.failures.length > 0) {
      return error.failures[0]?.message ?? 'The Comment could not be deleted.';
    }
    return 'The Comment could not be deleted. Try again.';
  }
}
