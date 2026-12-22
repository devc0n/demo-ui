import { Component, computed, inject, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { Button } from 'demo-ui';
import type { components } from '../../../../../contracts/api';
import { ApiTransport } from '../session/api-transport';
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
 * Copy speaks the publishing domain with GLOSSARY.md vocabulary: an Article
 * names its author as a Profile (never a User), and the community's
 * reception shows as the Favorite count.
 */
@Component({
  selector: 'rw-article-detail',
  imports: [NgOptimizedImage, Button, ArticleComments],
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
          <p class="author-name">{{ loaded.author.username }}</p>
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
      </div>
      @if (toggleFailed()) {
        <p class="load-failed">The Favorite change was not saved.</p>
      }
      <rw-article-comments [slug]="slug" />
    } @else {
      <p class="loading">Loading the Article…</p>
    }
  `,
})
export class ArticleDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly transport = inject(ApiTransport);
  private readonly session = inject(SessionService);

  /** The Article this screen was opened for: the route's slug, or a loud failure. */
  private readonly slug: string;

  private readonly article = signal<components['schemas']['Article'] | null>(null);
  private readonly loadFailed = signal(false);

  /** Whether the session carries a reader: the Favorite control renders only
   * with one (glossary: Favorite is the signed-in reader's appreciation). */
  protected readonly signedIn = computed(() => this.session.user() !== null);

  /** The toggle's in-flight state: the button yields while the request
   * travels, so a second press cannot toggle twice. */
  private readonly toggleInFlight = signal(false);
  /** A Favorite toggle the API refused: the screen says so, honestly. */
  private readonly toggleFailed = signal(false);

  /** The body rendered through the sanitized markdown pipeline. */
  protected readonly bodyHtml = computed(() => renderArticleBody(this.article()?.body ?? ''));

  constructor() {
    const param = this.route.snapshot.paramMap.get('slug');
    if (param === null) {
      throw new Error('ArticleDetail was opened without an articles/:slug route param.');
    }
    this.slug = param;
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
}
