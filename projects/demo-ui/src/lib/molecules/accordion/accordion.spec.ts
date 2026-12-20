import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Accordion } from './accordion';
import { AccordionItem } from './accordion-item';

/**
 * Consumer template: proves the molecule works the way consumers write it —
 * items projected inside the container, open state driven by bindings.
 * Signals on the host keep every state change observable from outside.
 */
@Component({
  imports: [Accordion, AccordionItem],
  template: `
    <lib-accordion [multi]="multi()">
      <lib-accordion-item title="First" [isOpen]="openFirst()">First content</lib-accordion-item>
      <lib-accordion-item title="Second" [isOpen]="openSecond()">Second content</lib-accordion-item>
      <lib-accordion-item title="Third" [disabled]="disabledThird()"
        >Third content</lib-accordion-item
      >
    </lib-accordion>
  `,
})
class AccordionTestHost {
  readonly multi = signal(false);
  readonly openFirst = signal(false);
  readonly openSecond = signal(false);
  readonly disabledThird = signal(false);
}

describe('Accordion molecule', () => {
  let fixture: ComponentFixture<AccordionTestHost>;
  let root: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AccordionTestHost],
    }).compileComponents();

    fixture = TestBed.createComponent(AccordionTestHost);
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
});
