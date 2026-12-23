import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { Button, Link } from 'demo-ui';

import type { ArticleListResponse } from '../session/api-transport';

/**
 * One entry of the Article list: the list-item shape the contract's
 * MultipleArticlesResponse carries — NARROWER than the schema's Article (no
 * `body` per item), so it is derived from the operation, not the schema
 * (the delta contracts/api-consumer.ts records).
 */
export type ArticleListEntry = ArticleListResponse['articles'][number];

/**
 * The one Article-list presentation (ticket 13): the entry design the home
 * feed established — title, description, the author Profile's byline and
 * the Tag chips — lifted out of the screen that grew it, so every screen
 * that lists Articles renders the same design. There is one list design,
 * not one per screen.
 *
 * The component renders; the screens own the state around it: which page
 * travels, the walk through it, and what a Tag pick means. The home screen
 * hands over its Tag filter as the pick handler; screens without a Tag
 * filter pass none, and the chips render inert — the design is shared, the
 * behaviour belongs to the screen.
 *
 * Every entry is also a door (the navigation graph's gap, closed here at
 * the seam): the title travels to the Article's detail route and the
 * byline's username to the author's profile route, both through the
 * library's Link atom. The screens render the list; they do not own these
 * doors — every screen that lists Articles gets them together, or none.
 */
@Component({
  selector: 'rw-article-list',
  imports: [Button, Link],
  styleUrls: ['./article-list.css'],
  template: `
    <ul class="articles">
      @for (article of articles(); track article.slug) {
        <li class="entry">
          <h2 class="entry-title">
            <lib-link
              [href]="'/articles/' + article.slug"
              variant="ghost"
              (click)="openArticle($event, article.slug)"
              >{{ article.title }}</lib-link
            >
          </h2>
          <p class="entry-description">{{ article.description }}</p>
          <p class="entry-byline">
            Written by
            <lib-link
              [href]="'/profile/' + article.author.username"
              variant="ghost"
              [ariaLabel]="profileLinkLabel(article.author.username)"
              (click)="openProfile($event, article.author.username)"
              >{{ article.author.username }}</lib-link
            >
          </p>
          <div class="entry-tags">
            @for (tag of article.tagList; track tag) {
              <lib-button size="sm" variant="ghost" (click)="pickTag(tag)">
                {{ tag }}
              </lib-button>
            }
          </div>
        </li>
      }
    </ul>
  `,
})
export class ArticleList {
  private readonly router = inject(Router);

  /** The entries the list renders, in the order the screen gives them. */
  readonly articles = input.required<ArticleListEntry[]>();

  /**
   * What the screen does when a reader picks a Tag chip — the home screen
   * filters its list by it. Left unset, the chips render inert: a screen
   * without a Tag filter has nowhere for the pick to travel.
   */
  readonly tagPicked = input<((tag: string) => void) | undefined>(undefined);

  /** A chip's pick travels to the screen's handler, when it handed one over. */
  protected pickTag(tag: string): void {
    this.tagPicked()?.(tag);
  }

  /** Open the entry's Article at its detail route. */
  protected openArticle(event: MouseEvent, slug: string): void {
    this.navigateTo(event, `/articles/${slug}`);
  }

  /** Open the entry's author at their profile route — a Profile, never a
   * User (glossary). */
  protected openProfile(event: MouseEvent, username: string): void {
    this.navigateTo(event, `/profile/${username}`);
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
   * SPA navigation for the entry links, the shell's own pattern
   * (App.navigateTo): the anchor's native full-reload navigation is
   * cancelled and the Router swaps the screen inside the outlet instead.
   * Modified clicks (non-primary buttons, ctrl/shift/alt/meta) pass
   * through untouched — the browser's open-in-new-tab behaviour on the
   * href stays intact.
   */
  private navigateTo(event: MouseEvent, path: string): void {
    if (event.button !== 0 || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) {
      return;
    }
    event.preventDefault();
    void this.router.navigate([path]);
  }
}
