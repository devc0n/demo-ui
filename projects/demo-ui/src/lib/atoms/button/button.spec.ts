import { Component, input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { axe } from 'vitest-axe';
import { Button } from './button';

describe('Button', () => {
  let fixture: ComponentFixture<Button>;
  let host: HTMLElement;
  let button: HTMLButtonElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Button],
    }).compileComponents();

    fixture = TestBed.createComponent(Button);
    host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();

    const rendered = host.querySelector<HTMLButtonElement>('button');
    if (rendered === null) {
      throw new Error('Expected the Button to render a <button> element');
    }
    button = rendered;
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  describe('type', () => {
    it('defaults to "button" so it can never accidentally submit a form', () => {
      expect(button.getAttribute('type')).toBe('button');
    });

    it.each(['submit', 'reset'] as const)('is overridable by the caller ("%s")', async (type) => {
      fixture.componentRef.setInput('type', type);
      await fixture.whenStable();
      expect(button.getAttribute('type')).toBe(type);
    });
  });

  describe('variant', () => {
    const variantClassCases = [
      ['default', 'lib-button lib-button-default lib-button-md'],
      ['secondary', 'lib-button lib-button-secondary lib-button-md'],
      ['outline', 'lib-button lib-button-outline lib-button-md'],
      ['ghost', 'lib-button lib-button-ghost lib-button-md'],
      ['destructive', 'lib-button lib-button-destructive lib-button-md'],
    ] as const;

    it.each(variantClassCases)('renders the "%s" variant class', async (variant, classes) => {
      fixture.componentRef.setInput('variant', variant);
      await fixture.whenStable();
      // [class] bindings update via class diffing, so compare the exact set
      // of classes, not their DOM order.
      expect([...button.classList].sort()).toEqual([...classes.split(' ')].sort());
    });
  });

  describe('size', () => {
    const sizeClassCases = [
      ['sm', 'lib-button lib-button-default lib-button-sm'],
      ['md', 'lib-button lib-button-default lib-button-md'],
      ['lg', 'lib-button lib-button-default lib-button-lg'],
    ] as const;

    it.each(sizeClassCases)('renders the "%s" size class', async (size, classes) => {
      fixture.componentRef.setInput('size', size);
      await fixture.whenStable();
      expect([...button.classList].sort()).toEqual([...classes.split(' ')].sort());
    });
  });

  it('defaults to the default variant at medium size', () => {
    expect([...button.classList].sort()).toEqual(
      ['lib-button', 'lib-button-default', 'lib-button-md'].sort(),
    );
  });

  it('reflects variant and size together', async () => {
    fixture.componentRef.setInput('variant', 'destructive');
    fixture.componentRef.setInput('size', 'lg');
    await fixture.whenStable();
    expect([...button.classList].sort()).toEqual(
      ['lib-button', 'lib-button-destructive', 'lib-button-lg'].sort(),
    );
  });

  describe('disabled', () => {
    it('is interactive by default', () => {
      expect(button.disabled).toBe(false);
      expect(button.hasAttribute('disabled')).toBe(false);
    });

    it('renders the disabled state, which is non-interactive', async () => {
      fixture.componentRef.setInput('disabled', true);
      await fixture.whenStable();
      // The rendered disabled attribute is what makes the button
      // non-interactive; button.css de-emphasises it via the muted pair.
      expect(button.disabled).toBe(true);
      expect(button.hasAttribute('disabled')).toBe(true);
    });
  });

  describe('busy', () => {
    it('exposes no aria-busy and stays interactive by default', () => {
      expect(button.hasAttribute('aria-busy')).toBe(false);
      expect(button.disabled).toBe(false);
    });

    it('exposes aria-busy="true" while busy, without the disabled attribute', async () => {
      fixture.componentRef.setInput('busy', true);
      await fixture.whenStable();
      // aria-busy is the consumer-facing signal that the button refuses
      // activation while a request is in flight. Unlike disabled, the
      // native disabled attribute is NOT rendered: a busy button must
      // stay a keyboard focus stop.
      expect(button.getAttribute('aria-busy')).toBe('true');
      expect(button.disabled).toBe(false);
      expect(button.hasAttribute('disabled')).toBe(false);
    });

    it('clears aria-busy when the button stops being busy', async () => {
      fixture.componentRef.setInput('busy', true);
      await fixture.whenStable();
      fixture.componentRef.setInput('busy', false);
      await fixture.whenStable();
      expect(button.hasAttribute('aria-busy')).toBe(false);
    });

    it('stays a keyboard focus stop while busy', async () => {
      button.blur();
      fixture.componentRef.setInput('busy', true);
      await fixture.whenStable();
      // No native disabled attribute is rendered, so the button can still
      // take focus while busy.
      button.focus();
      expect(document.activeElement).toBe(button);
    });

    it('keeps the focus it held when it becomes busy', async () => {
      // Unlike disabled — which drops focus to the page — a busy Button
      // keeps focus, so a keyboard user does not lose their place while
      // waiting (Confirm dialog, user story 14).
      button.focus();
      expect(document.activeElement).toBe(button);
      fixture.componentRef.setInput('busy', true);
      await fixture.whenStable();
      expect(document.activeElement).toBe(button);
    });
  });

  describe('busy activation', () => {
    // Consumer seam: an app binds (click) on <lib-button> the way the
    // Confirm dialog will. A busy Button must refuse activation, so those
    // clicks must never reach the binding — and its default action (form
    // submission for a submit-type Button) must be refused too.
    @Component({
      selector: 'lib-button-activation-host',
      imports: [Button],
      template: '<lib-button [busy]="busy()" (click)="onClick()">Save changes</lib-button>',
    })
    class ButtonActivationHost {
      readonly busy = input(false);
      activations = 0;

      onClick(): void {
        this.activations += 1;
      }
    }

    /** The rendered inner button, with a loud guard like the outer fixture. */
    const renderedButton = (
      hostFixture: ComponentFixture<ButtonActivationHost>,
    ): HTMLButtonElement => {
      const rendered = (hostFixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
        'button',
      );
      if (rendered === null) {
        throw new Error('Expected the host to render a <button> element');
      }
      return rendered;
    };

    /** A user-like click: bubbles to the consumer binding, cancelable. */
    const click = (target: HTMLButtonElement): void => {
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    };

    it('reports clicks to the consumer when not busy', async () => {
      const hostFixture = TestBed.createComponent(ButtonActivationHost);
      await hostFixture.whenStable();
      click(renderedButton(hostFixture));
      expect(hostFixture.componentInstance.activations).toBe(1);
    });

    it('ignores click activation while busy', async () => {
      const hostFixture = TestBed.createComponent(ButtonActivationHost);
      await hostFixture.whenStable();
      hostFixture.componentRef.setInput('busy', true);
      await hostFixture.whenStable();
      const target = renderedButton(hostFixture);
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      // The click never reaches the consumer binding...
      expect(hostFixture.componentInstance.activations).toBe(0);
      // ...and the platform sees the activation as refused, so a
      // submit-type busy Button cannot submit its form either.
      expect(event.defaultPrevented).toBe(true);
    });

    it('does not refuse the default action of a click when not busy', async () => {
      const hostFixture = TestBed.createComponent(ButtonActivationHost);
      await hostFixture.whenStable();
      const target = renderedButton(hostFixture);
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
      expect(hostFixture.componentInstance.activations).toBe(1);
    });

    it('ignores keyboard activation while busy', async () => {
      // Browsers deliver Enter/Space activation on a button as a click
      // event — which the click guard above refuses — so keyboard
      // activation is covered by the same seam. These raw key events pin
      // that keying the busy Button produces no activation of its own.
      const hostFixture = TestBed.createComponent(ButtonActivationHost);
      await hostFixture.whenStable();
      hostFixture.componentRef.setInput('busy', true);
      await hostFixture.whenStable();
      const target = renderedButton(hostFixture);
      target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      target.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
      expect(hostFixture.componentInstance.activations).toBe(0);
    });

    it('has no axe violations while busy', async () => {
      const hostFixture = TestBed.createComponent(ButtonActivationHost);
      hostFixture.componentRef.setInput('busy', true);
      await hostFixture.whenStable();
      expect(await axe(hostFixture.nativeElement as HTMLElement)).toHaveNoViolations();
    });
  });

  describe('content projection', () => {
    // Projection needs a host template; the label also gives the rendered
    // button its accessible name for the axe check below.
    @Component({
      selector: 'lib-button-test-host',
      imports: [Button],
      template: '<lib-button>Save changes</lib-button>',
    })
    class ButtonTestHost {}

    it('projects its label into the button', async () => {
      const hostFixture = TestBed.createComponent(ButtonTestHost);
      await hostFixture.whenStable();
      const renderedButton = (hostFixture.nativeElement as HTMLElement).querySelector('button');
      expect(renderedButton?.textContent.trim()).toBe('Save changes');
    });

    it('has no axe violations', async () => {
      const hostFixture = TestBed.createComponent(ButtonTestHost);
      await hostFixture.whenStable();
      expect(await axe(hostFixture.nativeElement as HTMLElement)).toHaveNoViolations();
    });
  });
});
