import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { axe } from 'vitest-axe';
import { ThemeToggle, type Theme } from './theme-toggle';

/**
 * A consumer template: proves the [(theme)] two-way binding works the way
 * consumers write it — the host owns the Theme signal, the toggle writes it.
 */
@Component({
  imports: [ThemeToggle],
  template: `<rw-theme-toggle [(theme)]="theme" />`,
})
class ThemeToggleConsumer {
  readonly theme = signal<Theme>('light');
}

/**
 * The glyph signatures the toggle pairs with each Theme — moon while light
 * (offering dark), sun while dark (offering light). Pinned here so the
 * icon-to-Theme pairing cannot drift; the library's geometry record itself
 * lives in the Icon atom's spec.
 */
const MOON_PATH =
  'M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401';
const SUN_CIRCLE = 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8Z';

describe('ThemeToggle', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ThemeToggle],
    }).compileComponents();
  });

  function createFixture(): ComponentFixture<ThemeToggle> {
    return TestBed.createComponent(ThemeToggle);
  }

  /** The first rendered path `d` of the toggle's icon, or a loud failure. */
  function renderedIconPath(host: HTMLElement): string {
    const svg = host.querySelector('svg');
    if (svg === null) {
      throw new Error('The toggle rendered no icon SVG');
    }
    const path = svg.querySelector('path');
    if (path === null) {
      throw new Error('The toggle icon rendered no paths');
    }
    const d = path.getAttribute('d');
    if (d === null) {
      throw new Error('The toggle icon rendered a path without geometry');
    }
    return d;
  }

  /** The toggle's rendered button, or a loud failure. */
  function toggleButton(host: HTMLElement): HTMLButtonElement {
    const button = host.querySelector<HTMLButtonElement>('button');
    if (button === null) {
      throw new Error('The toggle rendered no native button');
    }
    return button;
  }

  it('should create', () => {
    expect(createFixture().componentInstance).toBeTruthy();
  });

  it('while light, offers dark: the moon glyph and a "Dark theme" label', () => {
    const fixture = createFixture();
    expect(fixture.componentInstance.theme()).toBe('light');
    fixture.detectChanges();
    expect(toggleButton(fixture.nativeElement as HTMLElement).textContent.trim()).toBe(
      'Dark theme',
    );
    expect(renderedIconPath(fixture.nativeElement as HTMLElement)).toBe(MOON_PATH);
  });

  it('while dark, offers light: the sun glyph and a "Light theme" label', () => {
    const fixture = createFixture();
    fixture.componentInstance.theme.set('dark');
    fixture.detectChanges();
    expect(toggleButton(fixture.nativeElement as HTMLElement).textContent.trim()).toBe(
      'Light theme',
    );
    expect(renderedIconPath(fixture.nativeElement as HTMLElement)).toBe(SUN_CIRCLE);
  });

  it('toggles the bound Theme on click, two-way', () => {
    const consumerFixture = TestBed.createComponent(ThemeToggleConsumer);
    consumerFixture.detectChanges();

    toggleButton(consumerFixture.nativeElement as HTMLElement).dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true }),
    );
    consumerFixture.detectChanges();
    expect(consumerFixture.componentInstance.theme()).toBe('dark');

    toggleButton(consumerFixture.nativeElement as HTMLElement).dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true }),
    );
    consumerFixture.detectChanges();
    expect(consumerFixture.componentInstance.theme()).toBe('light');
  });

  it('is keyboard-operable, with its accessible name from the visible text', () => {
    const fixture = createFixture();
    fixture.detectChanges();
    // Keyboard operation comes from the native button element itself: it is
    // focusable, and the browser activates it on Enter/Space. The accessible
    // name is the visible text — no aria-label needed, so the name can never
    // drift from what sighted users read.
    expect(toggleButton(fixture.nativeElement as HTMLElement).textContent.trim()).toBe(
      'Dark theme',
    );
  });

  it('has no axe violations', async () => {
    const fixture = createFixture();
    fixture.detectChanges();
    expect(await axe(fixture.nativeElement as HTMLElement)).toHaveNoViolations();
  });
});
