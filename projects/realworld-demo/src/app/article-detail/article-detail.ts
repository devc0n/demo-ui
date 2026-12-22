import { Component, computed, inject, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { ActivatedRoute } from '@angular/router';

import type { components } from '../../../../../contracts/api';
import { ApiTransport } from '../session/api-transport';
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
 * Copy speaks the publishing domain with GLOSSARY.md vocabulary: an Article
 * names its author as a Profile (never a User), and the community's
 * reception shows as the Favorite count.
 */
@Component({
  selector: 'rw-article-detail',
  imports: [NgOptimizedImage],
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
      <p class="favorites">{{ loaded.favoritesCount }} favorites</p>
    } @else {
      <p class="loading">Loading the Article…</p>
    }
  `,
})
export class ArticleDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly transport = inject(ApiTransport);

  /** The Article this screen was opened for: the route's slug, or a loud failure. */
  private readonly slug = this.route.snapshot.paramMap.get('slug');

  private readonly article = signal<components['schemas']['Article'] | null>(null);
  private readonly loadFailed = signal(false);

  /** The body rendered through the sanitized markdown pipeline. */
  protected readonly bodyHtml = computed(() => renderArticleBody(this.article()?.body ?? ''));

  constructor() {
    if (this.slug === null) {
      throw new Error('ArticleDetail was opened without an articles/:slug route param.');
    }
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
}
