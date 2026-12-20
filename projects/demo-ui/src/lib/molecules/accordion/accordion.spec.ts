import { Component, model, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { axe } from 'vitest-axe';
import { Accordion } from './accordion';
import { AccordionItem } from './accordion-item';

// jsdom never applies Angular's styleUrl sheets, so the animation contract
// (including its reduced-motion guard) is asserted on the stylesheet text
// itself; Vite's ?raw suffix yields the file contents as a string. The
// module type comes from vite/client (see tsconfig.spec.json "types").
import accordionItemCss from './accordion-item.css?raw';

/**
 * Consumer template: proves the molecule works the way consumers write it —
 * items projected inside the container, open state driven by two-way
 * `model()` bindings so every state change (in either direction) is
 * observable from outside.
 */
@Component({
  imports: [Accordion, AccordionItem],
  template: `
    <lib-accordion [multi]="multi()">
      <lib-accordion-item title="First" [(isOpen)]="openFirst">First content</lib-accordion-item>
      <lib-accordion-item title="Second" [(isOpen)]="openSecond">Second content</lib-accordion-item>
      <lib-accordion-item title="Third" [disabled]="disabledThird()"
        >Third content</lib-accordion-item
      >
    </lib-accordion>
  `,
})
class AccordionTestHost {
  readonly multi = signal(false);
  readonly openFirst = model(false);
  readonly openSecond = model(false);
  readonly disabledThird = signal(false);
}

/** An item outside any accordion: the CDK documents standalone operation. */
@Component({
  imports: [AccordionItem],
  template: `<lib-accordion-item title="Solo" [(isOpen)]="open">Solo content</lib-accordion-item>`,
})
class StandaloneItemHost {
  readonly open = model(false);
}

describe('Accordion molecule', () => {
  let fixture: ComponentFixture<AccordionTestHost>;
  let host: AccordionTestHost;
  let root: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AccordionTestHost, StandaloneItemHost],
    }).compileComponents();

    fixture = TestBed.createComponent(AccordionTestHost);
    host = fixture.componentInstance;
    root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  function headers(): HTMLButtonElement[] {
    return [...root.querySelectorAll<HTMLButtonElement>('lib-accordion-item button')];
  }

  function panels(): HTMLElement[] {
    return [...root.querySelectorAll<HTMLElement>('lib-accordion-item .lib-accordion-panel')];
  }

  function headerAt(index: number): HTMLButtonElement {
    const button = headers()[index];
    if (button === undefined) {
      throw new Error(`Expected item ${String(index)} to render a header button`);
    }
    return button;
  }

  function panelAt(index: number): HTMLElement {
    const panel = panels()[index];
    if (panel === undefined) {
      throw new Error(`Expected item ${String(index)} to render a panel`);
    }
    return panel;
  }

  function panelBodyAt(index: number): HTMLElement {
    const body = panelAt(index).querySelector<HTMLElement>('.lib-accordion-panel-body');
    if (body === null) {
      throw new Error(`Expected item ${String(index)} to render a panel body`);
    }
    return body;
  }

  /**
   * The chevron geometry the Icon atom publishes, copied here as this spec's
   * independent source of truth: closed shows chevron-down, open shows
   * chevron-up (the shadcn rotate-180 look, without depending on transforms).
   */
  const CHEVRON_DOWN = 'M6 9l6 6 6-6';
  const CHEVRON_UP = 'M6 15l6-6 6 6';

  function chevronGeometry(button: HTMLButtonElement): string {
    const path = button.querySelector('lib-icon svg path');
    if (path === null) {
      throw new Error('Expected the header button to render a chevron icon');
    }
    return path.getAttribute('d') ?? '';
  }

  describe('structure', () => {
    it('should create the molecule: a container projecting three items', () => {
      expect(root.querySelector('lib-accordion')).toBeTruthy();
      expect(headers()).toHaveLength(3);
    });

    it('renders each item title inside its header button', () => {
      expect(headers().map((button) => button.textContent.trim())).toEqual([
        'First',
        'Second',
        'Third',
      ]);
    });

    it('renders the chevron icon inside every header button', () => {
      for (const button of headers()) {
        expect(button.querySelector('lib-icon svg')).toBeTruthy();
      }
    });

    it('projects each item content into its panel', () => {
      expect(panels().map((panel) => panel.textContent.trim())).toEqual([
        'First content',
        'Second content',
        'Third content',
      ]);
    });
  });

  describe('header toggle', () => {
    it('opens on click: aria-expanded flips to true and the panel opens', async () => {
      headerAt(0).click();
      await fixture.whenStable();
      expect(headerAt(0).getAttribute('aria-expanded')).toBe('true');
      expect(panelAt(0).classList.contains('lib-accordion-panel--open')).toBe(true);
      expect(chevronGeometry(headerAt(0))).toBe(CHEVRON_UP);
    });

    it('closes on a second click: aria-expanded flips back to false', async () => {
      headerAt(0).click();
      await fixture.whenStable();
      headerAt(0).click();
      await fixture.whenStable();
      expect(headerAt(0).getAttribute('aria-expanded')).toBe('false');
      expect(panelAt(0).classList.contains('lib-accordion-panel--open')).toBe(false);
      expect(chevronGeometry(headerAt(0))).toBe(CHEVRON_DOWN);
    });

    it('starts collapsed: every header reports aria-expanded false', () => {
      expect(headers().map((button) => button.getAttribute('aria-expanded'))).toEqual([
        'false',
        'false',
        'false',
      ]);
    });
  });

  describe('ARIA wiring', () => {
    it('wires aria-controls on the header to the panel id', () => {
      expect(headerAt(0).getAttribute('aria-controls')).toBe(panelAt(0).id);
      expect(panelAt(0).id).toContain('cdk-accordion-child-');
    });

    it('labels the panel region with the header id', () => {
      expect(panelAt(0).getAttribute('role')).toBe('region');
      expect(panelAt(0).getAttribute('aria-labelledby')).toBe(headerAt(0).id);
      expect(headerAt(0).id).toContain('lib-accordion-header-');
    });

    it('gives every item unique ids, so the wiring never collides', () => {
      const itemIds = panels().map((panel) => panel.id);
      const headerIds = headers().map((button) => button.id);
      expect(new Set(itemIds).size).toBe(3);
      expect(new Set(headerIds).size).toBe(3);
      expect(itemIds).not.toContain('');
      expect(headerIds).not.toContain('');
    });
  });

  describe('collapsed panel content', () => {
    // Panels carry arbitrary markup (spec US 27), so a projected link or
    // button must not stay focusable while its panel is collapsed — WCAG
    // focus management. overflow: hidden alone hides the content visually
    // but leaves it in the tab order and the accessibility tree; the panel
    // body carries the inert attribute exactly while closed, which removes
    // it from both.
    it('is inert while the panel is collapsed and released when it opens', async () => {
      expect(panelBodyAt(0).hasAttribute('inert')).toBe(true);

      headerAt(0).click();
      await fixture.whenStable();
      expect(panelBodyAt(0).hasAttribute('inert')).toBe(false);

      headerAt(0).click();
      await fixture.whenStable();
      expect(panelBodyAt(0).hasAttribute('inert')).toBe(true);
    });
  });

  describe('model() bridge', () => {
    // Consumer → molecule: the binding writes through to the rendered state.
    it('reflects consumer bindings into the rendered open state', async () => {
      host.openFirst.set(true);
      await fixture.whenStable();
      expect(headerAt(0).getAttribute('aria-expanded')).toBe('true');
      expect(panelAt(0).classList.contains('lib-accordion-panel--open')).toBe(true);
    });

    it('closes again when the consumer binding goes back to false', async () => {
      host.openFirst.set(true);
      await fixture.whenStable();
      host.openFirst.set(false);
      await fixture.whenStable();
      expect(headerAt(0).getAttribute('aria-expanded')).toBe('false');
      expect(panelAt(0).classList.contains('lib-accordion-panel--open')).toBe(false);
    });

    // Molecule → consumer: CDK state changes flow back into the model(),
    // so two-way bindings observe clicks and single-open coordination.
    it('pushes CDK state back to the consumer when the header opens the item', async () => {
      headerAt(1).click();
      await fixture.whenStable();
      expect(host.openSecond()).toBe(true);
    });

    it('pushes CDK state back to the consumer when the header closes it', async () => {
      headerAt(1).click();
      await fixture.whenStable();
      headerAt(1).click();
      await fixture.whenStable();
      expect(host.openSecond()).toBe(false);
    });

    it('works standalone: an item with no container still toggles', async () => {
      const standalone = TestBed.createComponent(StandaloneItemHost);
      const standaloneRoot = standalone.nativeElement as HTMLElement;
      standalone.detectChanges();
      await standalone.whenStable();

      const button = standaloneRoot.querySelector('button');
      if (button === null) {
        throw new Error('Expected the standalone item to render a header button');
      }

      button.click();
      await standalone.whenStable();
      expect(button.getAttribute('aria-expanded')).toBe('true');
      expect(standalone.componentInstance.open()).toBe(true);
    });
  });

  describe('single-open coordination', () => {
    // Characterization of the CDK engine through the molecule: whichever
    // item opens last closes the one before it.
    it('closes the previously open item when another opens (default)', async () => {
      headerAt(0).click();
      await fixture.whenStable();
      headerAt(1).click();
      await fixture.whenStable();
      expect(headerAt(0).getAttribute('aria-expanded')).toBe('false');
      expect(headerAt(1).getAttribute('aria-expanded')).toBe('true');
      expect(host.openFirst()).toBe(false);
      expect(host.openSecond()).toBe(true);
    });

    it('keeps several items open at once with multi', async () => {
      host.multi.set(true);
      await fixture.whenStable();
      headerAt(0).click();
      headerAt(1).click();
      await fixture.whenStable();
      expect(headerAt(0).getAttribute('aria-expanded')).toBe('true');
      expect(headerAt(1).getAttribute('aria-expanded')).toBe('true');
    });
  });

  describe('disabled', () => {
    it('blocks toggling: a disabled header click leaves the item closed', async () => {
      host.disabledThird.set(true);
      await fixture.whenStable();
      headerAt(2).click();
      await fixture.whenStable();
      expect(headerAt(2).getAttribute('aria-expanded')).toBe('false');
      expect(panelAt(2).classList.contains('lib-accordion-panel--open')).toBe(false);
    });

    it('is reflected in the render: the header button renders disabled', async () => {
      host.disabledThird.set(true);
      await fixture.whenStable();
      expect(headerAt(2).disabled).toBe(true);
      expect(headerAt(2).hasAttribute('disabled')).toBe(true);

      host.disabledThird.set(false);
      await fixture.whenStable();
      expect(headerAt(2).disabled).toBe(false);
      expect(headerAt(2).hasAttribute('disabled')).toBe(false);
    });
  });

  describe('accessibility', () => {
    it('has no axe violations', async () => {
      expect(await axe(root)).toHaveNoViolations();
    });
  });

  describe('animation', () => {
    // jsdom cannot compute styles, so the contract lives in the stylesheet
    // text: a transition on the panel, disabled under reduced motion.
    it('transitions the panel between collapsed and open', () => {
      expect(accordionItemCss).toContain('transition');
    });

    it('skips the animation for users who request reduced motion', () => {
      const mediaQuery = accordionItemCss.indexOf('@media (prefers-reduced-motion: reduce)');
      expect(mediaQuery).toBeGreaterThanOrEqual(0);
      expect(accordionItemCss.slice(mediaQuery)).toContain('transition: none');
    });
  });
});
