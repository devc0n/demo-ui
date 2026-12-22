import { Component, input } from '@angular/core';
import { Button } from 'demo-ui';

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
 */
@Component({
  selector: 'rw-article-list',
  imports: [Button],
  styleUrls: ['./article-list.css'],
  template: `
    <ul class="articles">
      @for (article of articles(); track article.slug) {
        <li class="entry">
          <h2 class="entry-title">{{ article.title }}</h2>
          <p class="entry-description">{{ article.description }}</p>
          <p class="entry-byline">Written by {{ article.author.username }}</p>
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
}
