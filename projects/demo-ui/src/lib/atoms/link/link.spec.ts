import { Component, type InputSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { axe } from 'vitest-axe';
import { Link } from './link';
import { Link as LinkFromPublicApi } from '../../../public-api';

/**
 * A consumer template: proves the lib- selector works the way consumers
 * write it — href given, label projected.
 */
@Component({
  imports: [Link],
  template: `<lib-link href="docs/intro">Introduction</lib-link>`,
})
class LinkConsumer {}

/**
 * Host templates for projection and axe: TestBed cannot project content
 * into the component under test directly, and the projected labels are
 * what give the anchors their accessible names.
 */
@Component({
  imports: [Link],
  template: `
    <lib-link href="/docs/getting-started">Getting started</lib-link>
    <lib-link href="https://example.com/docs" target="_blank">Read the docs elsewhere</lib-link>
  `,
})
class LinkTestHost {}

/**
 * The href shapes that define the externalness boundary, recorded
 * independently of the component's own rule so a detection change cannot
 * slip through unreviewed (glossary: Internal link / External link).
 */
const HREF_CASES: readonly { href: string; external: boolean }[] = [
  // External: absolute URLs (scheme-based), however they are written.
  { href: 'https://example.com/docs', external: true },
  { href: 'http://example.com', external: true },
  { href: 'HTTPS://Example.COM/Path', external: true },
  { href: 'mailto:hello@example.com', external: true },
  { href: '//cdn.example.com/app.js', external: true },
  // Internal: relative, root-relative, fragment and query hrefs — including
  // hrefs that carry a colon which is NOT a scheme separator (the scheme
  // would have to start the reference; a colon in a query never does).
  { href: '/docs/getting-started', external: false },
  { href: 'docs/intro', external: false },
  { href: './intro', external: false },
  { href: '../changelog', external: false },
  { href: '#section-heading', external: false },
  { href: '?q=search', external: false },
  { href: 'docs/page?tab=2#results', external: false },
  { href: 'docs/page?q=x:y', external: false },
];

/**
 * The class set each variant renders — Button's naming scheme, no sizes.
 * Tuple cases so it.each gets literal variant types (button.spec.ts pattern).
 */
const VARIANT_CLASS_CASES = [
  ['default', ['lib-link', 'lib-link-default']],
  ['secondary', ['lib-link', 'lib-link-secondary']],
  ['outline', ['lib-link', 'lib-link-outline']],
  ['ghost', ['lib-link', 'lib-link-ghost']],
  ['destructive', ['lib-link', 'lib-link-destructive']],
] as const;

describe('Link', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Link],
    }).compileComponents();
  });

  // Fixtures are created per test, never shared: under the zoneless testbed
  // a component created without its required input schedules a render job,
  // and a later detectChanges() elsewhere flushes that job into NG0950.
  function createLink(href: string): ComponentFixture<Link> {
    const fixture = TestBed.createComponent(Link);
    fixture.componentRef.setInput('href', href);
    fixture.detectChanges();
    return fixture;
  }

  function requireAnchor(fixture: ComponentFixture<Link>): HTMLAnchorElement {
    const anchor = (fixture.nativeElement as HTMLElement).querySelector('a');
    if (anchor === null) {
      throw new Error('Expected the Link to render an <a> element');
    }
    return anchor;
  }

  function anchorByHref(host: HTMLElement, href: string): HTMLAnchorElement {
    const anchor = host.querySelector<HTMLAnchorElement>(`a[href="${href}"]`);
    if (anchor === null) {
      throw new Error(`Expected an anchor with href "${href}"`);
    }
    return anchor;
  }

  it('should create', () => {
    expect(createLink('/docs').componentInstance).toBeTruthy();
  });

  describe('href', () => {
    it('renders the href it was given', () => {
      expect(requireAnchor(createLink('docs/intro')).getAttribute('href')).toBe('docs/intro');
    });

    it('is required at the type level', () => {
      // Canary: href is input.required<string>(), whose signal type is
      // InputSignal<string> — an optional input would type as
      // InputSignal<string | undefined>, and this annotation would fail
      // typecheck. The compile gate is the proof on both sides: a consumer
      // template that omits href fails with NG8008 (verified with a
      // throwaway consumer during development), and loosening href to
      // optional breaks this assignment.
      const href: InputSignal<string> = createLink('/docs').componentInstance.href;
      expect(href()).toBe('/docs');
    });
  });

  describe('variant', () => {
    it.each(VARIANT_CLASS_CASES)('renders the "%s" variant class', (variant, classes) => {
      const fixture = createLink('/docs');
      fixture.componentRef.setInput('variant', variant);
      fixture.detectChanges();
      // [class] bindings update via class diffing, so compare the exact
      // set of classes, not their DOM order.
      expect([...requireAnchor(fixture).classList].sort()).toEqual([...classes].sort());
    });

    it('defaults to the default variant', () => {
      expect([...requireAnchor(createLink('/docs')).classList].sort()).toEqual(
        ['lib-link', 'lib-link-default'].sort(),
      );
    });
  });

  describe('externalness is derived from the href', () => {
    it.each(HREF_CASES)('marks "%s" external=%s', ({ href, external }) => {
      const anchor = requireAnchor(createLink(href));
      const icon = anchor.querySelector('lib-icon');
      if (external) {
        expect(icon).not.toBeNull();
      } else {
        expect(icon).toBeNull();
      }
    });

    it('re-derives externalness when the href changes', () => {
      const fixture = createLink('/docs');
      expect(requireAnchor(fixture).querySelector('lib-icon')).toBeNull();

      fixture.componentRef.setInput('href', 'https://example.com');
      fixture.detectChanges();
      expect(requireAnchor(fixture).querySelector('lib-icon')).not.toBeNull();
    });
  });

  describe('the external-link icon', () => {
    it('is rendered in front of the projected label', async () => {
      const hostFixture = TestBed.createComponent(LinkTestHost);
      await hostFixture.whenStable();
      const anchor = anchorByHref(
        hostFixture.nativeElement as HTMLElement,
        'https://example.com/docs',
      );

      // The icon is the anchor's first element child — in front of the
      // label that follows it in the projection.
      expect(anchor.firstElementChild?.tagName.toLowerCase()).toBe('lib-icon');
      expect(anchor.querySelector('lib-icon svg')).not.toBeNull();
      expect(anchor.textContent.trim()).toBe('Read the docs elsewhere');
    });

    it('is absent for an internal link', async () => {
      const hostFixture = TestBed.createComponent(LinkTestHost);
      await hostFixture.whenStable();
      const anchor = anchorByHref(
        hostFixture.nativeElement as HTMLElement,
        '/docs/getting-started',
      );
      expect(anchor.querySelector('lib-icon')).toBeNull();
    });
  });

  describe('target', () => {
    it('is caller-controlled: no target by default', () => {
      expect(requireAnchor(createLink('/docs')).hasAttribute('target')).toBe(false);
    });

    it.each(['_self', '_parent', '_top'] as const)('passes "%s" through untouched', (target) => {
      const fixture = createLink('/docs');
      fixture.componentRef.setInput('target', target);
      fixture.detectChanges();
      expect(requireAnchor(fixture).getAttribute('target')).toBe(target);
    });
  });

  describe('ariaLabel', () => {
    it('renders the accessible name it was given', () => {
      const fixture = createLink('/docs');
      fixture.componentRef.setInput('ariaLabel', 'Read the getting-started guide');
      fixture.detectChanges();
      // The name lands on the anchor itself — the element screen readers
      // announce — not on the lib-link host.
      expect(requireAnchor(fixture).getAttribute('aria-label')).toBe(
        'Read the getting-started guide',
      );
    });

    it('renders no attribute by default — the visible label is the name', () => {
      expect(requireAnchor(createLink('/docs')).hasAttribute('aria-label')).toBe(false);
    });
  });

  describe('rel hardening', () => {
    it('applies rel="noopener noreferrer" automatically for target="_blank"', () => {
      const fixture = createLink('https://example.com');
      fixture.componentRef.setInput('target', '_blank');
      fixture.detectChanges();
      expect(requireAnchor(fixture).getAttribute('rel')).toBe('noopener noreferrer');
    });

    it.each(['_self', '_parent', '_top'] as const)('adds no rel for target="%s"', (target) => {
      const fixture = createLink('/docs');
      fixture.componentRef.setInput('target', target);
      fixture.detectChanges();
      expect(requireAnchor(fixture).hasAttribute('rel')).toBe(false);
    });

    it('adds no rel when there is no target', () => {
      expect(requireAnchor(createLink('/docs')).hasAttribute('rel')).toBe(false);
    });
  });

  it('is exported from the public API', () => {
    expect(LinkFromPublicApi).toBe(Link);
  });

  it('is usable as <lib-link> in a consumer template', () => {
    const consumerFixture = TestBed.createComponent(LinkConsumer);
    consumerFixture.detectChanges();
    const anchor = (consumerFixture.nativeElement as HTMLElement).querySelector('a');
    expect(anchor).not.toBeNull();
    expect(anchor?.textContent.trim()).toBe('Introduction');
  });

  it('has no axe violations', async () => {
    const hostFixture = TestBed.createComponent(LinkTestHost);
    await hostFixture.whenStable();
    expect(await axe(hostFixture.nativeElement as HTMLElement)).toHaveNoViolations();
  });
});
