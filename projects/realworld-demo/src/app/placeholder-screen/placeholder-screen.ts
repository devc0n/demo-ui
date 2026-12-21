import { Component } from '@angular/core';
import { Accordion, AccordionItem, Button, Icon, Link } from 'demo-ui';

/**
 * The placeholder screen (ticket 02): proves the app boots against the
 * demo-ui library's BUILT artifact — every lib- element below is a component
 * from the shipped public API — styled through the Styles entry (the app's
 * styles.css imports demo-ui/styles; this file's CSS consumes the Semantic
 * tier it supplies, per ADR 0001).
 *
 * The copy speaks the publishing domain with GLOSSARY.md vocabulary: Users
 * sign in, Profiles write Articles, Comments reply, Tags label, and the Feed
 * aggregates. The Accordion presents Article, Comment and Tag with their
 * verbatim glossary definitions, so the demo's vocabulary cannot drift from
 * the glossary unnoticed.
 *
 * No logic yet: screens with state land with the RealWorld features
 * (tickets 06+); this screen exists to prove the consumption route.
 */
@Component({
  selector: 'rw-placeholder-screen',
  imports: [Button, Link, Icon, Accordion, AccordionItem],
  styleUrl: './placeholder-screen.css',
  template: `
    <h1>RealWorld demo</h1>
    <p class="intro">
      Users register and sign in; Profiles write Articles, which carry Comments and are labeled by
      Tags. The Feed lists the Articles of the Profiles you follow.
    </p>
    <div class="actions">
      <lib-button>Browse the Feed</lib-button>
      <lib-link href="https://github.com/gothinkster/realworld" target="_blank">
        RealWorld project
      </lib-link>
    </div>
    <p class="status">
      <lib-icon name="triangle-alert" />
      Placeholder screen: the library components render, but no API data flows yet.
    </p>
    <lib-accordion>
      <lib-accordion-item title="Article">
        <p>
          A published work with a title, description, markdown body and Tag list, written by a
          Profile and carrying Comments.
        </p>
      </lib-accordion-item>
      <lib-accordion-item title="Comment">
        <p>A short reply attached to an Article; only the Profile that wrote it may delete it.</p>
      </lib-accordion-item>
      <lib-accordion-item title="Tag">
        <p>A short label attached to an Article; the home list can be filtered by Tag.</p>
      </lib-accordion-item>
    </lib-accordion>
  `,
})
export class PlaceholderScreen {}
