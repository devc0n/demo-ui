import { Component, computed, input } from '@angular/core';
import { Icon } from '../icon/icon';
import type { Variant } from '../../variants';

/**
 * Surface intent of a Link — the same set as Button (one shared union, so
 * the two atoms cannot drift apart), rendered on an anchor so navigational
 * text matches the library's button aesthetic. Link has no sizes.
 */
export type LinkVariant = Variant;

/**
 * The scheme prefix of an absolute URL (RFC 3986): a letter, then letters,
 * digits, "+", "-" or ".", up to the ":". Case-insensitive.
 */
const SCHEME_PATTERN = /^[a-z][a-z\d+.-]*:/i;

/**
 * Externalness rule (glossary: External link): an href leaves the
 * application when it is protocol-relative (//host) or carries a URI scheme
 * (https://host, mailto:…). Everything else — relative, root-relative,
 * fragment and query hrefs — stays inside (glossary: Internal link).
 */
function isExternalHref(href: string): boolean {
  return href.startsWith('//') || SCHEME_PATTERN.test(href);
}

@Component({
  selector: 'lib-link',
  imports: [Icon],
  styleUrls: ['./link.css', '../surfaces.css'],
  template: `
    <a
      [class]="classes()"
      [href]="href()"
      [attr.target]="target()"
      [attr.rel]="rel()"
      [attr.aria-label]="ariaLabel()"
    >
      @if (external()) {
        <lib-icon name="external-link" />
      }
      <ng-content />
    </a>
  `,
})
export class Link {
  /**
   * Where the link navigates. Required, so a Link can never render an
   * anchor that goes nowhere: the compiler rejects a consumer that omits
   * it (the same mechanism as Icon's name).
   */
  readonly href = input.required<string>();

  /** Visual surface intent; the same set as Button, but Link has no sizes. */
  readonly variant = input<LinkVariant>('default');

  /**
   * The anchor's target, caller-controlled: the Link never sets it
   * automatically. Opening in a new tab stays the caller's choice.
   */
  readonly target = input<string | null>(null);

  /**
   * The anchor's accessible name, caller-controlled — the same stance as
   * target and rel: the Link never invents a name of its own. The
   * projected label may not say where the link travels (a bare username,
   * for example); when it does not, the caller supplies a name that
   * does. null renders no attribute — the visible label stays the name.
   */
  readonly ariaLabel = input<string | null>(null);

  /**
   * Base class plus one variant class, styled by the Component-tier Design
   * tokens in link.css.
   *
   * protected rather than private: this ngc setup validates template
   * expressions but does not count template reads toward noUnusedLocals,
   * so a private member bound only in the template fails typecheck.
   */
  protected readonly classes = computed(() => `lib-link lib-link-${this.variant()}`);

  /**
   * Whether the href leaves the application, derived from the href itself —
   * never a separate flag that could drift from the URL. Drives the
   * external-link icon the template renders in front of the label.
   */
  protected readonly external = computed(() => isExternalHref(this.href()));

  /**
   * rel hardening: target="_blank" automatically gains
   * "noopener noreferrer" — and only then. null renders no rel attribute.
   */
  protected readonly rel = computed(() =>
    this.target() === '_blank' ? 'noopener noreferrer' : null,
  );
}
