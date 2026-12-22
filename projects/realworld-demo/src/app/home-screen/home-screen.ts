import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Button, Link, type ButtonVariant } from 'demo-ui';

import { ArticleList } from '../article-list/article-list';
import { SERVICE_UNREACHABLE_MESSAGE } from '../failure-copy';
import {
  ApiTransport,
  ApiTransportError,
  type ArticleListResponse,
} from '../session/api-transport';
import { SessionService } from '../session/session';

/**
 * Which list the reader is reading. The tabs are offered only to signed-in
 * Users (glossary: User, Feed); an anonymous reader stays on the global list.
 */
type Tab = 'feed' | 'global';

/**
 * What the current list read is: which list, from which page, under which
 * filter. The two shapes are the two operations' own queries — the Feed
 * takes the pagination pair and no filters.
 */
type Request =
  { kind: 'global'; tag: string | undefined; offset: number } | { kind: 'feed'; offset: number };

/**
 * The fixed page size: bounded pagination — the offset/limit pair travels
 * explicit on every read, never the API's default.
 */
const PAGE_SIZE = 20;

/**
 * The home screen (ticket 07): the Article list — Conventions for everyone,
 * the personal Feed for signed-in Users — with the Tag filter and the
 * bounded page walk alongside.
 *
 * The screen speaks to the API only through the transport (ADR 0002): the
 * reads it composes are the operations' own queries, and a rejected read
 * arrives as ApiTransportError — the screen never sees an HTTP shape.
 *
 * State is signals end to end: the reader's position (which list, how far
 * into it, under which Tag filter) composes the current read through a
 * computed, so every position change recomposes — and re-travels —
 * exactly one list read. A page that lands after a newer read is dropped:
 * the reader is already looking at a different page.
 */
@Component({
  selector: 'rw-home-screen',
  imports: [Button, Link, ArticleList],
  styleUrls: ['./home-screen.css'],
  template: `
    <div class="screen-header">
      <h1>Conventions</h1>
      @if (!signedOut()) {
        <!-- The writing door (the navigation graph's gap, closed here): a
             signed-in visitor composes a new Article at /editor; the
             anonymous visitor gets no door at all — the capability is
             absent, not denied. -->
        <lib-link href="/editor" variant="ghost" (click)="navigateTo($event, '/editor')"
          >New Article</lib-link
        >
      }
    </div>
    @if (!signedOut()) {
      <div class="tabs" role="group" aria-label="Article list">
        <lib-button variant="ghost" (click)="selectTab('feed')">Your Feed</lib-button>
        <lib-button variant="default" (click)="selectTab('global')">Global</lib-button>
      </div>
    }
    <div class="feed-layout">
      @if (tab() === 'global') {
        <nav class="tag-filters" aria-label="Filter by Tag">
          @for (tag of tags(); track tag) {
            <lib-button size="sm" [variant]="chipVariant(tag)" (click)="selectTag(tag)">
              {{ tag }}
            </lib-button>
          } @empty {
            @if (tagsError(); as message) {
              <p class="tags-error">{{ message }}</p>
            }
          }
        </nav>
      }
      <div class="list-column">
        @if (loading()) {
          <p class="loading">Loading the Articles…</p>
        } @else if (listError(); as message) {
          <p class="list-error">{{ message }}</p>
        } @else {
          @if (entries().length === 0) {
            <p class="empty">No Articles to show.</p>
          } @else {
            <rw-article-list [articles]="entries()" [tagPicked]="pickTagChip" />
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
      </div>
    </div>
  `,
})
export class HomeScreen {
  private readonly router = inject(Router);
  private readonly transport = inject(ApiTransport);
  private readonly session = inject(SessionService);

  /** Which list the reader is reading. */
  readonly tab = signal<Tab>('global');

  /** How far into the current list the reader has walked: always a multiple
   * of the fixed page size. */
  readonly offset = signal(0);

  /** The Tag the global list is filtered by; undefined is unfiltered. */
  readonly tag = signal<string | undefined>(undefined);

  /** The Tag inventory the sidebar offers — the transport's own report. */
  readonly tags = signal<string[]>([]);

  /** The current page, or null until the first page lands. */
  readonly page = signal<ArticleListResponse | null>(null);

  /** The visible failure of the current list read, or null. */
  readonly listError = signal<string | null>(null);

  /** The visible failure of the Tag inventory, or null. */
  readonly tagsError = signal<string | null>(null);

  /** Whether a list read is in flight — the visible wait. */
  readonly loading = signal(true);

  /** The newest list read this screen dispatched. A page that lands after a
   * newer read is dropped against it. */
  private latest = 0;

  /** The reader's position: the three dimensions every read is composed from. */
  private readonly position = computed(() => ({
    tab: this.tab(),
    offset: this.offset(),
    tag: this.tag(),
  }));

  /**
   * The read the reader's position calls for. Every position change
   * recomposes it — and switching lists restarts the walk at the first page,
   * because a different list starts from the top.
   */
  private readonly request = computed<Request>(() => {
    const { tab, offset, tag } = this.position();
    return tab === 'feed' ? { kind: 'feed', offset } : { kind: 'global', tag, offset };
  });

  constructor() {
    // The read the position calls for travels; a newer read supersedes it.
    effect(() => {
      void this.loadPage(this.request());
    });

    // The Tag inventory travels once: it is the sidebar's whole world.
    effect(() => {
      void this.loadTags();
    });
  }

  /** Whether no session exists — the tabs are offered only to signed-in Users. */
  protected readonly signedOut = computed(() => this.session.user() === null);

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

  /** Switch the list the reader reads; the walk restarts at the first page. */
  protected selectTab(next: Tab): void {
    if (this.tab() === next) {
      return;
    }
    this.tab.set(next);
    this.offset.set(0);
    this.tag.set(undefined);
  }

  /**
   * Filter the global list by a Tag — or lift the filter when the active Tag
   * is picked again. A new filter starts from the first page.
   */
  protected selectTag(tag: string): void {
    this.tag.set(this.tag() === tag ? undefined : tag);
    this.offset.set(0);
  }

  /**
   * The Tag-pick handler the shared article list travels to, bound to this
   * screen: a bare method reference would lose the screen it filters. An
   * entry chip's pick filters the list exactly like the sidebar's does.
   */
  protected readonly pickTagChip = (tag: string): void => {
    this.selectTag(tag);
  };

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

  /** The surface a Tag chip wears: the active Tag is the pressed surface. */
  protected chipVariant(tag: string): ButtonVariant {
    return this.tag() === tag ? 'default' : 'ghost';
  }

  /**
   * One page of the current list travels. A page that lands after a newer
   * read is dropped — the reader is already looking at a different page —
   * and the wait only lifts for the read that is still current.
   */
  private async loadPage(request: Request): Promise<void> {
    const dispatched = ++this.latest;
    this.loading.set(true);
    try {
      const page =
        request.kind === 'feed'
          ? await this.transport.listFeed({ offset: request.offset, limit: PAGE_SIZE })
          : await this.transport.listArticles({
              tag: request.tag,
              offset: request.offset,
              limit: PAGE_SIZE,
            });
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

  /** The Tag inventory travels once. */
  private async loadTags(): Promise<void> {
    try {
      this.tags.set(await this.transport.listTags());
      this.tagsError.set(null);
    } catch (error) {
      this.tagsError.set(this.messageOf(error));
    }
  }

  /**
   * SPA navigation for the header's New Article door, the shell's own
   * pattern (App.navigateTo): the anchor's native full-reload navigation is
   * cancelled and the Router swaps the screen inside the outlet instead.
   * Modified clicks pass through untouched — the href's open-in-new-tab
   * behaviour stays intact. Protected, not private: the template binds it.
   */
  protected navigateTo(event: MouseEvent, path: string): void {
    if (event.button !== 0 || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) {
      return;
    }
    event.preventDefault();
    void this.router.navigate([path]);
  }

  /**
   * A failure speaks in its own words; one that never reached the API gets
   * the plain-words fallback.
   */
  private messageOf(error: unknown): string {
    return error instanceof ApiTransportError
      ? error.failures.map((failure) => failure.message).join(' ')
      : SERVICE_UNREACHABLE_MESSAGE;
  }
}
