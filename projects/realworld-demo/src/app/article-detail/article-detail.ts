import { afterRenderEffect, Component, computed, inject, model, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Button, ConfirmDialog, Link } from 'demo-ui';
import type { components } from '../../../../../contracts/api';
import { ApiTransport, ApiTransportError } from '../session/api-transport';
import { SessionService } from '../session/session';
import { ArticleComments } from './article-comments';
import { renderArticleBody } from './article-body';

/**
 * The article detail screen (ticket 08): a reader opens an Article and
 * reads its body rendered from markdown, the author's formatting surviving
 * to the screen — sanitized before insertion, so a malicious body cannot
 * execute scripts in the browser.
 *
 * The screen speaks to the API only through the transport (ADR 0002): the
 * Article envelope embeds the author Profile, so one request carries the
 * whole page — no separate Profile fetch exists or is needed.
 *
 * The body crosses two sanitization layers before it reaches the DOM:
 * renderArticleBody (marked parses, DOMPurify is the authoritative
 * sanitizer), then Angular's built-in [innerHTML] allowlist at insertion.
 * The second layer can only strip further, never restore — DOMPurify
 * decides what an Article body may contain (see article-body.ts).
 *
 * The engagement (ticket 09) hangs off the same screen: a signed-in reader
 * can Favorite the Article and undo it — the toggle's response replaces
 * the Article in the signal, so the count reflects the change the moment
 * the API answers — and the conversation below (ArticleComments) carries
 * the Comments, the composer and the writer's retraction. Signed-out
 * readers get neither control: the DOM proves their absence.
 *
 * The author's retraction (ticket 11) belongs to the same page: the delete
 * control renders only over the author's own Article — the session's reader
 * must be the Article's author Profile. Pressing it asks first (ticket 05):
 * the page's own Confirm dialog instance interrupts, and only a
 * confirmation sends the DELETE that removes the Article and lands the
 * author home. A reader who is not the author sees no control at all: the
 * capability is absent at the DOM level, tampering impossible, not merely
 * denied.
 *
 * Copy speaks the publishing domain with GLOSSARY.md vocabulary: an Article
 * names its author as a Profile (never a User), and the community's
 * reception shows as the Favorite count.
 */
@Component({
  selector: 'rw-article-detail',
  imports: [NgOptimizedImage, Button, ConfirmDialog, Link, ArticleComments],
  styleUrl: './article-detail.css',
  template: `
    @if (loadFailed()) {
      <p class="load-failed">This Article could not be loaded.</p>
    } @else if (article(); as loaded) {
      <h1>{{ loaded.title }}</h1>
      <!-- The two sanitization layers meet here: DOMPurify already decided
           what the body may contain; [innerHTML] re-checks at insertion. -->
      <div class="body" [innerHTML]="bodyHtml()"></div>
      <div class="author">
        @if (loaded.author.image !== null) {
          <!-- width/height reserve the image's box before it loads (no layout
               shift) and match the CSS box below: --space-8 at the default
               root font size. -->
          <img
            class="author-image"
            width="32"
            height="32"
            [ngSrc]="loaded.author.image"
            [alt]="'Profile photo of ' + loaded.author.username"
          />
        }
        <div class="author-info">
          <!-- The byline is the Profile's door — reading asks for no
               session, so every visitor gets it. The accessible name says
               Profile, never User (glossary). -->
          <p class="author-name">
            <lib-link
              [href]="'/profile/' + loaded.author.username"
              variant="ghost"
              [ariaLabel]="profileLinkLabel(loaded.author.username)"
              (click)="openProfile($event, loaded.author.username)"
              >{{ loaded.author.username }}</lib-link
            >
          </p>
          @if (loaded.author.bio !== null) {
            <p class="author-bio">{{ loaded.author.bio }}</p>
          }
        </div>
      </div>
      <div class="engagement">
        <p class="favorites">{{ loaded.favoritesCount }} favorites</p>
        @if (signedIn()) {
          <!-- The toggle's own response replaces the Article, so the count
               beside it reflects the Favorite the moment the API answers. -->
          <lib-button
            class="favorite-toggle"
            [disabled]="toggleInFlight()"
            (click)="toggleFavorite()"
          >
            {{ loaded.favorited ? 'Unfavorite' : 'Favorite' }}
          </lib-button>
        }
        @if (isAuthor()) {
          <!-- The author revises their own work at the editor's revision
               route — the same ownership gate as the retraction: a reader
               who is not the author sees no control at all. -->
          <lib-link
            class="article-edit"
            [href]="'/editor/' + slug"
            variant="outline"
            (click)="openEditor($event, slug)"
            >Edit</lib-link
          >
          <!-- The author's retraction of their own work wears the
               destructive role (ticket 11): the same pairing the sign-in
               screen's failure text audits, per its contrast precedent.
               Pressing it asks (ticket 05) — the Confirm dialog below is
               the only door to the DELETE. -->
          <lib-button class="article-delete" variant="destructive" (click)="askToDelete($event)">
            Delete
          </lib-button>
        }
      </div>
      @if (toggleFailed()) {
        <p class="load-failed">The Favorite change was not saved.</p>
      }
      <rw-article-comments [slug]="slug" />
      <!-- The retraction asks before it destroys: this page holds its own
           Confirm dialog instance (the Molecule the app composes). The
           press opens it; nothing travels until the choice is made — and
           a refusal speaks inside the dialog, not out here on the page. -->
      <lib-confirm-dialog
        heading="Delete article?"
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
    } @else {
      <p class="loading">Loading the Article…</p>
    }
  `,
})
export class ArticleDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transport = inject(ApiTransport);
  private readonly session = inject(SessionService);

  /** The Article this screen was opened for: the route's slug, or a loud failure. */
  private readonly slug: string;

  private readonly article = signal<components['schemas']['Article'] | null>(null);
  private readonly loadFailed = signal(false);

  /** Whether the session carries a reader: the Favorite control renders only
   * with one (glossary: Favorite is the signed-in reader's appreciation). */
  protected readonly signedIn = computed(() => this.session.user() !== null);

  /**
   * Whether the session's reader wrote the Article on this page: the
   * delete control renders only over the author's own work (glossary: an
   * Article names its author as a Profile). A reader who is not the author
   * sees no control at all — absence at the DOM level, not denial.
   */
  protected readonly isAuthor = computed(() => {
    const reader = this.session.user()?.username ?? null;
    const author = this.article()?.author.username ?? null;
    return reader !== null && reader === author;
  });

  /** The toggle's in-flight state: the button yields while the request
   * travels, so a second press cannot toggle twice. */
  private readonly toggleInFlight = signal(false);
  /** A Favorite toggle the API refused: the screen says so, honestly. */
  private readonly toggleFailed = signal(false);
  /** The page's own Confirm dialog state: the author's retraction asks
   * here before anything travels (ticket 05). */
  protected readonly deleteDialogOpen = model(false);
  /** The retraction's in-flight state: the DELETE travels while this
   * holds, and the dialog's pending state mirrors it — Confirm yields
   * while the request travels, the same yield the Favorite toggle wears. */
  private readonly deleteInFlight = signal(false);
  /** The words of a refused retraction, or null while none is owed: the
   * dialog speaks them in its alert region, where the retry lives (ticket 05). */
  private readonly deleteFailure = signal<string | null>(null);

  /** The Delete control's button the author pressed: where focus returns
   * when they cancel — their place on the page, never dropped. */
  private readonly pressedDeleteButton = signal<HTMLElement | null>(null);

  /**
   * Whether focus owes a landing once the dialog is gone: a cancellation
   * names it, and the after-render effect below spends it. After-render
   * hooks run after the dialog has actually closed (change detection runs
   * first in the tick), so the landing target is never inert behind the
   * open dialog.
   */
  private readonly focusOwed = signal(false);

  /** The body rendered through the sanitized markdown pipeline. */
  protected readonly bodyHtml = computed(() => renderArticleBody(this.article()?.body ?? ''));

  constructor() {
    const param = this.route.snapshot.paramMap.get('slug');
    if (param === null) {
      throw new Error('ArticleDetail was opened without an articles/:slug route param.');
    }
    this.slug = param;
    // The focus landing, spent once: the dialog is gone by the time this
    // runs, so the landing target is never inert behind the open dialog.
    afterRenderEffect(() => {
      if (!this.focusOwed()) {
        return;
      }
      this.focusOwed.set(false);
      this.pressedDeleteButton()?.focus();
    });
    // The two callbacks are the whole loading story: the Article lands in
    // the signal, or the screen says it could not load. Nothing else.
    void this.transport.getArticle(this.slug).then(
      (article) => {
        this.article.set(article);
      },
      () => {
        this.loadFailed.set(true);
      },
    );
  }

  /**
   * A Favorite toggle: the POST marks the Article as Favorite, the DELETE
   * undoes it — the same endpoint's two halves, chosen by the state the
   * response last reported. Either response replaces the Article in the
   * signal, so the count and the label reflect the change the moment the
   * API answers; a refused toggle leaves the Article untouched and speaks.
   */
  protected async toggleFavorite(): Promise<void> {
    const current = this.article();
    if (current === null || this.toggleInFlight()) {
      return;
    }
    this.toggleInFlight.set(true);
    this.toggleFailed.set(false);
    try {
      const updated = current.favorited
        ? await this.transport.unfavoriteArticle(this.slug)
        : await this.transport.favoriteArticle(this.slug);
      this.article.set(updated);
    } catch {
      this.toggleFailed.set(true);
    } finally {
      this.toggleInFlight.set(false);
    }
  }

  /**
   * The author's ask (ticket 05): pressing Delete interrupts the page with
   * the Confirm dialog instead of retracting at once — a misclick costs a
   * dialog, not the work. The pressed control itself is remembered — a
   * cancellation returns focus to it. Nothing travels here: the DELETE
   * leaves only after the dialog is confirmed. A fresh ask starts clean —
   * any refusal the last attempt spoke goes with the closed dialog.
   */
  protected askToDelete(event: Event): void {
    const button = (event.target as HTMLElement).querySelector('button');
    if (button instanceof HTMLElement) {
      this.pressedDeleteButton.set(button);
    }
    this.deleteFailure.set(null);
    this.deleteDialogOpen.set(true);
  }

  /**
   * The cancelled choice: the Article is untouched — no DELETE traveled —
   * and the author keeps their place on the page. The dialog's own
   * dismissal closed it, and the owed landing spends the after-render
   * effect: focus returns to the Delete control they pressed, so the
   * keyboard user is never dropped.
   */
  protected onDeleteCancelled(): void {
    this.deleteFailure.set(null);
    this.focusOwed.set(true);
  }

  /**
   * The confirmed choice (ticket 05): the DELETE travels now — the route's
   * slug, nothing invented. The dialog's pending state mirrors the request
   * while it travels; on the API's acceptance the dialog closes and the
   * author lands home. A refusal speaks inside the dialog — the API's own
   * words when it gave them, one honest voice when it did not — and the
   * dialog stays the author's door: Confirm accepts the retry. A press
   * while one travels is refused, so the retraction travels once.
   */
  protected async onDeleteConfirmed(): Promise<void> {
    if (this.deleteInFlight()) {
      return;
    }
    this.deleteInFlight.set(true);
    // Every attempt starts clean: the last one's words go with it.
    this.deleteFailure.set(null);
    try {
      await this.transport.deleteArticle(this.slug);
      this.deleteDialogOpen.set(false);
      await this.router.navigate(['/']);
    } catch (error) {
      this.deleteFailure.set(this.messageFrom(error));
    } finally {
      this.deleteInFlight.set(false);
    }
  }

  /** The sentence a refused retraction speaks: the API's own when it gave
   * one, an honest fallback when it did not. */
  private messageFrom(error: unknown): string {
    if (error instanceof ApiTransportError && error.failures.length > 0) {
      return error.failures[0]?.message ?? 'The Article could not be deleted.';
    }
    return 'The Article could not be deleted. Try again.';
  }

  /** Open the author Profile at their profile route — a Profile, never a
   * User (glossary). Every reader gets the door: reading asks for no
   * session. */
  protected openProfile(event: MouseEvent, username: string): void {
    this.navigateTo(event, `/profile/${username}`);
  }

  /** Revise this Article at the editor's revision route. The Edit control
   * renders only behind the author's gate; the route it travels is this
   * very Article's — the route's slug, not an invented one. */
  protected openEditor(event: MouseEvent, slug: string): void {
    this.navigateTo(event, `/editor/${slug}`);
  }

  /**
   * The accessible name of a Profile link: the anchor's visible text is
   * only the username, and the name says where it travels — in the
   * glossary's words (Profile, never User).
   */
  protected profileLinkLabel(username: string): string {
    return `View ${username}'s Profile`;
  }

  /**
   * SPA navigation for the page's doors, the shell's own pattern
   * (App.navigateTo): the anchor's native full-reload navigation is
   * cancelled and the Router swaps the screen inside the outlet instead.
   * Modified clicks pass through untouched — the href's open-in-new-tab
   * behaviour stays intact.
   */
  private navigateTo(event: MouseEvent, path: string): void {
    if (event.button !== 0 || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) {
      return;
    }
    event.preventDefault();
    void this.router.navigate([path]);
  }
}
