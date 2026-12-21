import { Component, type InputSignal, model } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { axe } from 'vitest-axe';
import { Input } from './input';
import { Input as InputFromPublicApi } from '../../../public-api';

/**
 * Consumer template: proves the atom works the way consumers write it —
 * two-way [(value)] binding (AGENTS.md mandates model() for two-way
 * state), a placeholder hint, and a required accessible name.
 */
@Component({
  imports: [Input],
  template: `<lib-input label="Email" placeholder="you@example.com" [(value)]="email" />`,
})
class InputTestHost {
  readonly email = model('');
}

describe('Input', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Input, InputTestHost],
    }).compileComponents();
  });

  // Fixtures are created per test, never shared: under the zoneless testbed
  // a component created without its required input schedules a render job,
  // and a later detectChanges() elsewhere flushes that job into NG0950
  // (the icon.spec.ts pattern — Input's label is required, like Icon's name).
  function createInput(): ComponentFixture<Input> {
    const fixture = TestBed.createComponent(Input);
    fixture.componentRef.setInput('label', 'Email');
    fixture.detectChanges();
    return fixture;
  }

  function requireField(fixture: ComponentFixture<Input>): HTMLInputElement {
    const field = (fixture.nativeElement as HTMLElement).querySelector('input');
    if (field === null) {
      throw new Error('Expected the Input to render an <input> element');
    }
    return field;
  }

  it('renders the input element carrying the lib-input class', () => {
    const field = requireField(createInput());
    // Compare the exact set of classes, not their DOM order (button.spec.ts
    // pattern): [class]-style bindings update via class diffing, and this
    // assertion also pins the template's class string against mutants.
    expect([...field.classList].sort()).toEqual(['lib-input']);
  });

  describe('label', () => {
    it('gives the field its accessible name from the required label', () => {
      expect(requireField(createInput()).getAttribute('aria-label')).toBe('Email');
    });

    it('is required at the type level', () => {
      // Canary: label is input.required<string>(), whose signal type is
      // InputSignal<string> — an optional input would type as
      // InputSignal<string | undefined>, and this annotation would fail
      // typecheck. The consumer-side proof is compile-time: a template
      // that omits label fails the moment it renders (NG0950, see the
      // createInput comment above).
      const label: InputSignal<string> = createInput().componentInstance.label;
      expect(label()).toBe('Email');
    });
  });

  describe('placeholder', () => {
    it('renders no placeholder hint by default', () => {
      expect(requireField(createInput()).hasAttribute('placeholder')).toBe(false);
    });

    it("passes the caller's hint through", () => {
      const fixture = createInput();
      fixture.componentRef.setInput('placeholder', 'you@example.com');
      fixture.detectChanges();
      expect(requireField(fixture).getAttribute('placeholder')).toBe('you@example.com');
    });

    it('drops the placeholder when the caller clears it', () => {
      const fixture = createInput();
      fixture.componentRef.setInput('placeholder', 'Email');
      fixture.detectChanges();
      expect(requireField(fixture).hasAttribute('placeholder')).toBe(true);
      fixture.componentRef.setInput('placeholder', null);
      fixture.detectChanges();
      expect(requireField(fixture).hasAttribute('placeholder')).toBe(false);
    });
  });

  describe('type', () => {
    it('defaults to "text" so the field is a plain text control', () => {
      expect(requireField(createInput()).getAttribute('type')).toBe('text');
    });

    it('is overridable by the caller ("password")', () => {
      const fixture = createInput();
      fixture.componentRef.setInput('type', 'password');
      fixture.detectChanges();
      expect(requireField(fixture).getAttribute('type')).toBe('password');
    });
  });

  describe('value', () => {
    it('starts out empty', () => {
      expect(requireField(createInput()).value).toBe('');
    });

    it('reflects the caller set through the model', () => {
      const fixture = createInput();
      fixture.componentRef.setInput('value', 'hello');
      fixture.detectChanges();
      expect(requireField(fixture).value).toBe('hello');
    });

    it('reflects the caller clearing the model', () => {
      const fixture = createInput();
      fixture.componentRef.setInput('value', 'hello');
      fixture.detectChanges();
      fixture.componentRef.setInput('value', '');
      fixture.detectChanges();
      expect(requireField(fixture).value).toBe('');
    });

    it('pushes typed text into the model when the field receives input', () => {
      const fixture = createInput();
      const field = requireField(fixture);
      field.value = 'typed';
      field.dispatchEvent(new Event('input'));
      expect(fixture.componentInstance.value()).toBe('typed');
    });

    it('pushes an emptied field back into the model', () => {
      const fixture = createInput();
      fixture.componentRef.setInput('value', 'hello');
      fixture.detectChanges();
      const field = requireField(fixture);
      field.value = '';
      field.dispatchEvent(new Event('input'));
      expect(fixture.componentInstance.value()).toBe('');
    });
  });

  describe('two-way binding through [(value)]', () => {
    // The consumer template is the contract: [(value)]="email" writes
    // through to the field and pushes typing back into the consumer's
    // model — the exact syntax AGENTS.md prescribes for model() state.
    let fixture: ComponentFixture<InputTestHost>;
    let host: InputTestHost;

    beforeEach(() => {
      fixture = TestBed.createComponent(InputTestHost);
      host = fixture.componentInstance;
      fixture.detectChanges();
    });

    function field(): HTMLInputElement {
      const input = (fixture.nativeElement as HTMLElement).querySelector('input');
      if (input === null) {
        throw new Error('Expected the consumer template to render an <input> element');
      }
      return input;
    }

    it('reflects the consumer model into the rendered field', () => {
      host.email.set('you@example.com');
      fixture.detectChanges();
      expect(field().value).toBe('you@example.com');
    });

    it('pushes typing back into the consumer model', async () => {
      const typedField = field();
      typedField.value = 'typed';
      typedField.dispatchEvent(new Event('input'));
      await fixture.whenStable();
      expect(host.email()).toBe('typed');
    });

    it('clears both sides when the consumer clears the model', () => {
      host.email.set('you@example.com');
      fixture.detectChanges();
      host.email.set('');
      fixture.detectChanges();
      expect(field().value).toBe('');
    });
  });

  it('is exported from the public API', () => {
    expect(InputFromPublicApi).toBe(Input);
  });

  it('is usable as <lib-input> in a consumer template', () => {
    const consumerFixture = TestBed.createComponent(InputTestHost);
    consumerFixture.detectChanges();
    expect((consumerFixture.nativeElement as HTMLElement).querySelector('input')).not.toBeNull();
  });

  it('has no axe violations', async () => {
    const hostFixture = TestBed.createComponent(InputTestHost);
    await hostFixture.whenStable();
    expect(await axe(hostFixture.nativeElement as HTMLElement)).toHaveNoViolations();
  });
});
