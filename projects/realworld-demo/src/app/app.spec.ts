import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

/**
 * Boot spec: proves the wiring `main.ts` relies on — the shell renders its
 * router outlet, the router resolves the root route, and the placeholder
 * screen lands in the DOM. The screen's own rendering (library components,
 * glossary vocabulary, axe) is asserted in placeholder-screen.spec.ts.
 */
describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('boots the placeholder screen at the root route', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('rw-placeholder-screen h1')?.textContent).toContain('RealWorld demo');
  });
});
