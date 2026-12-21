import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { axe } from 'vitest-axe';
import { Icon, type IconName } from './icon';
import { Icon as IconFromPublicApi } from '../../../public-api';

/**
 * A consumer template: proves the lib- selector works the way consumers
 * write it.
 */
@Component({
  imports: [Icon],
  template: `<lib-icon name="check" />`,
})
class IconConsumer {}

/**
 * The twelve-icon set — this spec's independent record of what each icon
 * should render, so a geometry change cannot slip through unreviewed.
 */
const ICON_NAMES: IconName[] = [
  'chevron-down',
  'chevron-up',
  'check',
  'x',
  'plus',
  'minus',
  'search',
  'arrow-right',
  'triangle-alert',
  'external-link',
  'sun',
  'moon',
];

const EXPECTED_GEOMETRY: Record<IconName, readonly string[]> = {
  'chevron-down': ['M6 9l6 6 6-6'],
  'chevron-up': ['M6 15l6-6 6 6'],
  check: ['M4 12l5 5L20 6'],
  x: ['M6 6l12 12', 'M18 6L6 18'],
  plus: ['M5 12h14', 'M12 5v14'],
  minus: ['M5 12h14'],
  search: ['M11 3a8 8 0 1 0 0 16a8 8 0 1 0 0-16Z', 'm21 21-4.3-4.3'],
  'arrow-right': ['M5 12h14', 'm12 5 7 7-7 7'],
  'triangle-alert': ['M12 4l9 15H3Z', 'M12 9v4', 'M12 16h.01'],
  'external-link': ['M21 12v9H3V3h9', 'M15 3h6v6', 'm10 14 11-11'],
  // The Theme toggle's glyphs (ticket 03): lucide's sun/moon, hand-transcribed
  // — the sun's circle as two semicircular arcs, the same shape search uses.
  sun: [
    'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8Z',
    'M12 2v2',
    'M12 20v2',
    'm4.93 4.93 1.41 1.41',
    'm17.66 17.66 1.41 1.41',
    'M2 12h2',
    'M20 12h2',
    'm6.34 17.66-1.41 1.41',
    'm19.07 4.93-1.41 1.41',
  ],
  moon: [
    'M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401',
  ],
};

describe('Icon', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Icon],
    }).compileComponents();
  });

  // Fixtures are created per test, never shared: under the zoneless testbed
  // a component created without its required input schedules a render job,
  // and a later detectChanges() elsewhere flushes that job into NG0950.
  function createFixture(): ComponentFixture<Icon> {
    return TestBed.createComponent(Icon);
  }

  function renderIcon(name: IconName): SVGSVGElement {
    const fixture = createFixture();
    fixture.componentRef.setInput('name', name);
    fixture.detectChanges();
    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg');
    if (svg === null) {
      throw new Error(`lib-icon rendered no SVG for "${name}"`);
    }
    return svg;
  }

  it('should create', () => {
    expect(createFixture().componentInstance).toBeTruthy();
  });

  it.each(ICON_NAMES)('renders %s as inline SVG paths', (name) => {
    const svg = renderIcon(name);
    const rendered = Array.from(svg.querySelectorAll('path'), (path) => path.getAttribute('d'));
    expect(rendered).toEqual([...EXPECTED_GEOMETRY[name]]);
  });

  it('is stroke-based geometry in a 24x24 viewBox', () => {
    const svg = renderIcon('check');
    expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg.getAttribute('fill')).toBe('none');
    expect(svg.getAttribute('stroke-width')).toBe('2');
  });

  it('inherits colour from the surrounding text via currentColor', () => {
    const svg = renderIcon('search');
    expect(svg.getAttribute('stroke')).toBe('currentColor');
  });

  it('is decorative by default - hidden from the accessibility tree', () => {
    const svg = renderIcon('check');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
  });

  it('sizes itself from the --lib-icon-size Component-tier token', () => {
    const svg = renderIcon('minus');
    expect(svg.style.width).toBe('var(--lib-icon-size)');
    expect(svg.style.height).toBe('var(--lib-icon-size)');
  });

  it('rejects icon names outside the union at compile time', () => {
    // Canary: this assignment must fail the type check. The directive makes
    // the rejection permanent — if IconName is ever widened, the directive
    // becomes unused and typecheck fails.
    // @ts-expect-error -- 'spinner' is not a member of the IconName union
    const notAnIconName: IconName = 'spinner';
    // The assertion only keeps the binding used (noUnusedLocals).
    expect(notAnIconName).toBe('spinner');
  });

  it('is exported from the public API', () => {
    expect(IconFromPublicApi).toBe(Icon);
  });

  it('is usable as <lib-icon> in a consumer template', () => {
    const consumerFixture = TestBed.createComponent(IconConsumer);
    consumerFixture.detectChanges();
    expect(
      (consumerFixture.nativeElement as HTMLElement).querySelector('lib-icon svg'),
    ).toBeTruthy();
  });

  it('has no axe violations', async () => {
    const fixture = createFixture();
    fixture.componentRef.setInput('name', 'check');
    fixture.detectChanges();
    expect(await axe(fixture.nativeElement as HTMLElement)).toHaveNoViolations();
  });
});
