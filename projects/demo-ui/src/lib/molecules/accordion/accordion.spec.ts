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
});
