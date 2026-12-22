import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Button, Textarea } from 'demo-ui';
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
  imports: [DatePipe, Button, Textarea],
  styleUrl: './article-comments.css',
  template: `
    <section class="comments">
      <h2 class="comments-heading">Comments</h2>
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
                  (click)="retract(comment)"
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
      @if (retractFailure(); as message) {
        <p class="form-error">{{ message }}</p>
      }
    </section>
  `,
})
export class ArticleComments implements OnInit {
  /** The Article whose conversation this section carries: the slug the
   * article screen was opened with, bound by the parent's template. */
  readonly slug = input.required<string>();

  private readonly transport = inject(ApiTransport);
  private readonly session = inject(SessionService);

  /** The Conversation the API listed, in the order it arrived. */
  private readonly comments = signal<ArticleComment[]>([]);
  /** The conversation the section could not load: an honest empty state. */
  private readonly loadFailed = signal(false);
  /** The words of a refused retraction, or null while none is owed. */
  private readonly retractFailure = signal<string | null>(null);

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

  /**
   * A retraction: the DELETE on the Comment's own endpoint, naming it by
   * the id the API gave it. The retracted Comment leaves the conversation;
   * a refused retraction leaves it untouched, and the API's own words
   * speak.
   */
  protected async retract(comment: ArticleComment): Promise<void> {
    this.retractFailure.set(null);
    try {
      await this.transport.deleteComment(this.slug(), comment.id);
      this.comments.update((existing) => existing.filter((kept) => kept.id !== comment.id));
    } catch (error) {
      this.retractFailure.set(this.messageFrom(error));
    }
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
