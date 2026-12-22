import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { Router } from '@angular/router';
import { Button, type ButtonVariant } from 'demo-ui';
import type { components } from '../../../../../contracts/api';

import { ArticleList } from '../article-list/article-list';
import {
  ApiTransport,
  ApiTransportError,
  type ArticleListQuery,
  type ArticleListResponse,
} from '../session/api-transport';

type Profile = components['schemas']['Profile'];

/**
 * Which of the Profile's lists the reader is reading — the two canonical
 * routes' views: the Articles the Profile has written (the default view of
 * the profile route) and the Articles it has favorited (the canonical
 * favorites sub-route).
 */
type View = 'written' | 'favorites';

/**
 * The fixed page size: bounded pagination — the offset/limit pair travels
 * explicit on every read, never the API's default.
 */
const PAGE_SIZE = 20;

/**
 * The Profile screen (ticket 13): the public face of an account — bio and
 * image — with the Articles that Profile has written, and the Articles it
 * has favorited at the canonical favorites route. One screen design serves
 * both routes: the route's own inputs say whose Profile and which list,
 * bound by the router, never reached into by hand.
 *
 * The screen speaks to the API only through the transport (ADR 0002): the
 * Profile read and the list reads it composes are the operations' own
 * queries — the contract has no dedicated Profile-list endpoints, so the
 * lists ride the list endpoint's author and favorited filters — and a
 * rejected read arrives as ApiTransportError; the screen never sees an HTTP
 * shape.
 *
 * State is signals end to end, exactly the home feed's shape: the reader's
 * position (how far into the list) recomposes the current read through a
 * computed, so every walk step re-travels exactly one list read. A page
 * that lands after a newer read is dropped: the reader is already looking
 * at a different page.
 */
@Component({
  selector: 'rw-profile-screen',
  imports: [Button, ArticleList, NgOptimizedImage],
  styleUrls: ['./profile-screen.css'],
  template: `
    <h1>{{ username() }}</h1>
    @if (profile()?.image; as image) {
      <!--
        The avatar travels ngSrc, the platform's own image input (the lint
        rule demands it over a bound src): the loader rewrites the URL and
        the width/height pair reserves the square the avatar renders at,
        so the image never shifts the page it lands on.
      -->
      <img class="avatar" [ngSrc]="image" width="32" height="32" [alt]="username()" />
    }
    @if (profile()?.bio; as bio) {
      <p class="bio">{{ bio }}</p>
    }
    @if (profileError(); as message) {
      <p class="profile-error">{{ message }}</p>
    }
    <div class="tabs" role="group" aria-label="The Profile's Article lists">
      <lib-button
        size="sm"
        [variant]="viewButtonVariant('written')"
        (click)="selectView('written')"
      >
        Written Articles
      </lib-button>
      <lib-button
        size="sm"
        [variant]="viewButtonVariant('favorites')"
        (click)="selectView('favorites')"
      >
        Favorited Articles
      </lib-button>
    </div>
    @if (loading()) {
      <p class="loading">Loading the Articles…</p>
    } @else if (listError(); as message) {
      <p class="list-error">{{ message }}</p>
    } @else {
      @if (entries().length === 0) {
        <p class="empty">No Articles to show.</p>
      } @else {
        <rw-article-list [articles]="entries()" />
      }
      @if (showPagination()) {
        <div class="pagination">
          <lib-button size="sm" variant="outline" [disabled]="!canGoBack()" (click)="goBack()">
            Back
          </lib-button>
          <lib-button size="sm" variant="outline" [disabled]="!canGoNext()" (click)="goNext()">
            Next
          </lib-button>
        </div>
      }
    }
  `,
})
export class ProfileScreen {
  private readonly transport = inject(ApiTransport);
  private readonly router = inject(Router);

  /** Whose Profile the reader is reading — the route's own parameter. */
  readonly username = input.required<string>();

  /** Which of the Profile's lists the reader is reading — the route's own view. */
  readonly view = input<View>('written');

  /** The Profile's public face, or null until it lands. */
  readonly profile = signal<Profile | null>(null);

  /** The visible failure of the Profile read, or null. */
  readonly profileError = signal<string | null>(null);

  /** How far into the current list the reader has walked: always a multiple
   * of the fixed page size. */
  readonly offset = signal(0);

  /** The current page, or null until the first page lands. */
  readonly page = signal<ArticleListResponse | null>(null);

  /** The visible failure of the current list read, or null. */
  readonly listError = signal<string | null>(null);

  /** Whether a list read is in flight — the visible wait. */
  readonly loading = signal(true);

  /** The newest list read this screen dispatched. A page that lands after a
   * newer read is dropped against it. */
  private latest = 0;

  /**
   * The read the reader's position calls for: the view's own filter —
   * author for the written list, favorited for the favorites list — and the
   * pagination pair, which always travels explicit.
   */
  private readonly request = computed<ArticleListQuery>(() => {
    const username = this.username();
    const offset = this.offset();
    return this.view() === 'favorites'
      ? { favorited: username, offset, limit: PAGE_SIZE }
      : { author: username, offset, limit: PAGE_SIZE };
  });

  constructor() {
    // The read the position calls for travels; a newer read supersedes it.
    effect(() => {
      void this.loadPage(this.request());
    });

    // The Profile's public face travels once: it is the page's whole header.
    effect(() => {
      void this.loadProfile();
    });
  }

  /** The entries the current page renders. */
  protected readonly entries = computed(() => this.page()?.articles ?? []);

  /** Whether a page exists before the reader's walk. */
  protected readonly canGoBack = computed(() => this.offset() > 0);

  /** Whether a whole page exists ahead of the reader's walk. */
  protected readonly canGoNext = computed(() => {
    const loaded = this.page();
    return loaded !== null && loaded.articlesCount - this.offset() > PAGE_SIZE;
  });

  /** Whether the pagination has anything to walk. */
  protected readonly showPagination = computed(() => this.entries().length > 0);

  /** The surface a view button wears: the active view is the pressed surface. */
  protected viewButtonVariant(target: View): ButtonVariant {
    return this.view() === target ? 'default' : 'ghost';
  }

  /**
   * Switch the list the reader reads by walking to the view's own canonical
   * route: the Profile screen is one design across both routes, and each
   * route boots its own screen — so the walk restarts at the first page.
   */
  protected selectView(target: View): void {
    if (this.view() === target) {
      return;
    }
    const path =
      target === 'favorites'
        ? `/profile/${this.username()}/favorites`
        : `/profile/${this.username()}`;
    void this.router.navigate([path]);
  }

  /** Walk one page back. */
  protected goBack(): void {
    if (!this.canGoBack()) {
      return;
    }
    this.offset.update((current) => current - PAGE_SIZE);
  }

  /** Walk one page forward. */
  protected goNext(): void {
    if (!this.canGoNext()) {
      return;
    }
    this.offset.update((current) => current + PAGE_SIZE);
  }

  /**
   * One page of the current list travels. A page that lands after a newer
   * read is dropped — the reader is already looking at a different page —
   * and the wait only lifts for the read that is still current.
   */
  private async loadPage(query: ArticleListQuery): Promise<void> {
    const dispatched = ++this.latest;
    this.loading.set(true);
    try {
      const page = await this.transport.listArticles(query);
      if (this.latest !== dispatched) {
        return;
      }
      this.page.set(page);
      this.listError.set(null);
    } catch (error) {
      if (this.latest !== dispatched) {
        return;
      }
      this.listError.set(this.messageOf(error));
    } finally {
      if (this.latest === dispatched) {
        this.loading.set(false);
      }
    }
  }

  /** The Profile's public face travels once. */
  private async loadProfile(): Promise<void> {
    try {
      this.profile.set(await this.transport.getProfile(this.username()));
      this.profileError.set(null);
    } catch (error) {
      this.profileError.set(this.messageOf(error));
    }
  }

  /**
   * A failure speaks in its own words; one that never reached the API gets
   * the plain-words fallback.
   */
  private messageOf(error: unknown): string {
    return error instanceof ApiTransportError
      ? error.failures.map((failure) => failure.message).join(' ')
      : 'The service could not be reached. Try again.';
  }
}
