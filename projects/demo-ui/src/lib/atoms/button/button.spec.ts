import { Component } from '@angular/core';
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
