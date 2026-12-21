import { ComponentFixture, TestBed } from '@angular/core/testing';
import { axe } from 'vitest-axe';
import { PlaceholderScreen } from './placeholder-screen';

/**
 * Screen-level integration spec (the seam the app spec declares): the screen
 * boots through TestBed against the demo-ui library's BUILT artifact — every
 * lib- element below was rendered by the shipped public API, and the styling
 * arrives through the Styles entry. Assertions stay on externally visible
 * rendered DOM, per the quality-gates philosophy ("should create" alone never
 * reaches the mutation floor).
 */
describe('PlaceholderScreen', () => {
  let fixture: ComponentFixture<PlaceholderScreen>;
  let host: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlaceholderScreen],
    }).compileComponents();

    fixture = TestBed.createComponent(PlaceholderScreen);
    host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  function heading(): HTMLElement {
    const element = host.querySelector<HTMLElement>('h1');
    if (element === null) {
      throw new Error('Expected the screen to render an <h1> heading');
    }
    return element;
  }

  function intro(): HTMLElement {
    const element = host.querySelector<HTMLElement>('.intro');
    if (element === null) {
      throw new Error('Expected the screen to render an intro paragraph');
    }
    return element;
  }

  function button(): HTMLButtonElement {
    const element = host.querySelector<HTMLButtonElement>('button.lib-button');
    if (element === null) {
      throw new Error('Expected the screen to render the library Button');
    }
    return element;
  }

  function link(): HTMLAnchorElement {
    const element = host.querySelector<HTMLAnchorElement>('a.lib-link');
    if (element === null) {
      throw new Error('Expected the screen to render the library Link');
    }
    return element;
  }

  function status(): HTMLElement {
    const element = host.querySelector<HTMLElement>('.status');
    if (element === null) {
      throw new Error('Expected the screen to render a status paragraph');
    }
    return element;
  }

  function headers(): HTMLButtonElement[] {
    return [
      ...host.querySelectorAll<HTMLButtonElement>('lib-accordion-item button.lib-accordion-header'),
    ];
  }

  function headerAt(index: number): HTMLButtonElement {
    const header = headers()[index];
    if (header === undefined) {
      throw new Error(`Expected item ${String(index)} to render a header button`);
    }
    return header;
  }

  function panelAt(index: number): HTMLElement {
    const panel = host.querySelectorAll<HTMLElement>('.lib-accordion-panel')[index];
    if (panel === undefined) {
      throw new Error(`Expected item ${String(index)} to render a panel`);
    }
    return panel;
  }

  /**
   * The publishing-domain glossary (GLOSSARY.md) as this spec's independent
   * record: the Accordion Molecule presents Article, Comment and Tag with
   * their verbatim definitions, so the demo's vocabulary cannot drift from
   * the glossary unnoticed.
   */
  const DOMAIN_ITEMS: readonly [string, string][] = [
    [
      'Article',
      'A published work with a title, description, markdown body and Tag list, written by a Profile and carrying Comments.',
    ],
    [
      'Comment',
      'A short reply attached to an Article; only the Profile that wrote it may delete it.',
    ],
    ['Tag', 'A short label attached to an Article; the home list can be filtered by Tag.'],
  ];

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders the demo heading', () => {
    expect(heading().textContent).toContain('RealWorld demo');
  });

  it('introduces the publishing domain with glossary vocabulary', () => {
    // The app speaks the glossary verbatim: Users, Profiles, Articles,
    // Comments, Tags and the Feed - never "post", "blog" or "timeline".
    const text = intro().textContent;
    expect(text).toContain('Users');
    expect(text).toContain('Profiles');
    expect(text).toContain('Feed');
  });

  it('renders the library Button from the built artifact', () => {
    expect(button().textContent.trim()).toBe('Browse the Feed');
    expect(button().type).toBe('button');
    expect(button().disabled).toBe(false);
  });

  it('renders the library Link as a hardened external link', () => {
    expect(link().getAttribute('href')).toBe('https://github.com/gothinkster/realworld');
    // Externalness is derived from the href, so an external Link renders the
    // external-link icon in front of its label.
    expect(link().querySelector('lib-icon svg')).toBeTruthy();
    // target="_blank" is the caller's choice, and it hardens rel automatically.
    expect(link().getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('announces the placeholder state with the Icon atom', () => {
    expect(status().querySelector('lib-icon svg')).toBeTruthy();
    expect(status().textContent).toContain('Placeholder screen');
  });

  it('presents the domain glossary through the Accordion molecule', () => {
    expect(
      headers().map((header) => header.querySelector('.lib-accordion-title')?.textContent.trim()),
    ).toEqual(DOMAIN_ITEMS.map(([title]) => title));

    DOMAIN_ITEMS.forEach(([, definition], index) => {
      const paragraph = panelAt(index).querySelector('p');
      if (paragraph === null) {
        throw new Error(
          `Expected item ${String(index)} to project its definition into a paragraph`,
        );
      }
      // The template wraps long definitions across lines; the DOM normalizes
      // that whitespace, so the comparison trims the rendered text.
      expect(paragraph.textContent.trim()).toBe(definition);
    });
  });

  it('starts every item collapsed', () => {
    expect(headers().map((header) => header.getAttribute('aria-expanded'))).toEqual([
      'false',
      'false',
      'false',
    ]);
  });

  it('expands an item when its header is clicked', async () => {
    headerAt(0).click();
    await fixture.whenStable();

    expect(headerAt(0).getAttribute('aria-expanded')).toBe('true');
    expect(panelAt(0).classList.contains('lib-accordion-panel--open')).toBe(true);
    // The collapsed-panel inert contract: opening releases the panel body.
    expect(panelAt(0).querySelector('.lib-accordion-panel-body')?.hasAttribute('inert')).toBe(
      false,
    );
  });

  it('has no axe violations', async () => {
    expect(await axe(host)).toHaveNoViolations();
  });
});
