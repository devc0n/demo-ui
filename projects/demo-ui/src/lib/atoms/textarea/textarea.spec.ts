import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { axe } from 'vitest-axe';
import { Textarea } from './textarea';
import { Textarea as TextareaFromPublicApi } from '../../../public-api';

/**
 * A consumer template: proves the lib- selector works the way consumers
 * write it.
 */
@Component({
  imports: [Textarea],
  template: `<lib-textarea label="Article body" />`,
})
class TextareaConsumer {}

describe('Textarea', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Textarea],
    }).compileComponents();
  });

  // Fixtures are created per test, never shared: under the zoneless testbed
  // a component created without its required input schedules a render job,
  // and a later detectChanges() elsewhere flushes that job into NG0950.
  function createFixture(): ComponentFixture<Textarea> {
    return TestBed.createComponent(Textarea);
  }

  /**
   * Renders a labelled Textarea and returns its pieces, so each test drives
   * one input and asserts on the rendered DOM — the seam this library tests
   * at: rendered output and the accessibility tree, never internals.
   */
  function renderTextarea(label = 'Article body'): {
    fixture: ComponentFixture<Textarea>;
    labelElement: HTMLLabelElement;
    textarea: HTMLTextAreaElement;
  } {
    const fixture = createFixture();
    fixture.componentRef.setInput('label', label);
    fixture.detectChanges();
    const rendered = fixture.nativeElement as HTMLElement;
    const labelElement = rendered.querySelector('label');
    const textarea = rendered.querySelector('textarea');
    if (labelElement === null) {
      throw new Error('Expected the Textarea to render a <label> element');
    }
    if (textarea === null) {
      throw new Error('Expected the Textarea to render a <textarea> element');
    }
    return { fixture, labelElement, textarea };
  }

  it('should create', () => {
    expect(createFixture().componentInstance).toBeTruthy();
  });

  it('gives the textarea an accessible name through an explicit label association', () => {
    const { labelElement, textarea } = renderTextarea();
    // The <label for> must point at the textarea's own id: explicit
    // association is the deterministic accessible-name mechanism (a wrapped
    // label would also name the field's typed text).
    const fieldId = textarea.getAttribute('id');
    if (fieldId === null) {
      throw new Error('Expected the textarea to carry an id');
    }
    // The id carries the library's component namespace, so ids never
    // collide across components or applications sharing a document.
    expect(fieldId.startsWith('lib-textarea-')).toBe(true);
    expect(labelElement.getAttribute('for')).toBe(fieldId);
    expect(labelElement.textContent.trim()).toBe('Article body');
  });

  describe('value', () => {
    it('starts empty so the field can never carry stale text', () => {
      const { textarea } = renderTextarea();
      expect(textarea.value).toBe('');
    });

    it('reflects a value the consumer sets', () => {
      const { fixture, textarea } = renderTextarea();
      fixture.componentRef.setInput('value', '# Heading');
      fixture.detectChanges();
      expect(textarea.value).toBe('# Heading');
    });

    it('mirrors typed text back into the two-way value model', () => {
      const { fixture, textarea } = renderTextarea();
      textarea.value = '## Section';
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      // The model is the public two-way surface: consumers bind [(value)]
      // to their own signal and must see every keystroke.
      expect(fixture.componentInstance.value()).toBe('## Section');
    });
  });

  describe('placeholder', () => {
    it('renders no placeholder hint by default', () => {
      const { textarea } = renderTextarea();
      expect(textarea.hasAttribute('placeholder')).toBe(false);
    });

    it('renders the hint the consumer sets', () => {
      const { fixture, textarea } = renderTextarea();
      fixture.componentRef.setInput('placeholder', 'Write the article body…');
      fixture.detectChanges();
      expect(textarea.getAttribute('placeholder')).toBe('Write the article body…');
    });
  });

  describe('disabled', () => {
    it('renders an interactive textarea by default', () => {
      const { textarea } = renderTextarea();
      expect(textarea.hasAttribute('disabled')).toBe(false);
    });

    it('deactivates the field when disabled', () => {
      const { fixture, textarea } = renderTextarea();
      fixture.componentRef.setInput('disabled', true);
      fixture.detectChanges();
      // The rendered disabled attribute is what deactivates the field (and
      // the CSS pair keys off of it).
      expect(textarea.hasAttribute('disabled')).toBe(true);
    });
  });

  it('is exported from the public API', () => {
    expect(TextareaFromPublicApi).toBe(Textarea);
  });

  it('is usable as <lib-textarea> in a consumer template', () => {
    const consumerFixture = TestBed.createComponent(TextareaConsumer);
    consumerFixture.detectChanges();
    expect(
      (consumerFixture.nativeElement as HTMLElement).querySelector('lib-textarea label'),
    ).toBeTruthy();
    expect(
      (consumerFixture.nativeElement as HTMLElement).querySelector('lib-textarea textarea'),
    ).toBeTruthy();
  });

  it('has no axe violations', async () => {
    const fixture = createFixture();
    fixture.componentRef.setInput('label', 'Article body');
    fixture.detectChanges();
    expect(await axe(fixture.nativeElement as HTMLElement)).toHaveNoViolations();
  });
});
