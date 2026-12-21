import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { Link } from 'demo-ui';
import { ThemeToggle, type Theme } from './theme-toggle/theme-toggle';
import { SessionService } from './session/session';

/**
 * The application shell (ticket 03): the persistent chrome every screen
 * shares — header navigation around the router outlet. The shell never
 * unmounts as routes change; screens swap inside the outlet.
 *
 * The navigation is session-aware (ticket 06): a signed-out visitor is
 * offered Sign in and Sign up; a signed-in visitor is offered Settings.
 * The session — the one door to the stored User — is the shell's only
 * source of truth, so the header re-renders the moment a screen signs the
 * visitor in.
 *
 * Navigation stays inside the app: the library's Link is href-only by
 * design (the library spec's Out of Scope bars router-aware links), so the
 * shell's click handler cancels the anchor's native full-reload navigation
 * and hands the path to the Router instead — a full reload would destroy
 * the shell's own state. Modified clicks (non-primary buttons,
 * ctrl/shift/alt/meta) pass through untouched: the browser's
 * open-in-new-tab behaviour on href stays intact, mirroring RouterLink's
 * own modifier-key passthrough.
 *
 * The shell also owns the page's Theme: its Theme signal lands on the
 * wrapper as data-theme="dark" (or is removed for light), the switch the
 * library's Semantic tier already styles — every component re-skins
 * instantly, and the app needs no second dark stylesheet.
 */
@Component({
  selector: 'rw-root',
  imports: [RouterOutlet, Link, ThemeToggle],
  styleUrl: './app.css',
  template: `
    <div class="rw-shell" [attr.data-theme]="themeAttr()">
      <header class="rw-header">
        <nav class="rw-nav">
          <lib-link href="/" variant="ghost" (click)="navigateTo($event, '/')">Home</lib-link>
          @if (signedOut()) {
            <lib-link href="/login" variant="ghost" (click)="navigateTo($event, '/login')"
              >Sign in</lib-link
            >
            <lib-link href="/register" variant="ghost" (click)="navigateTo($event, '/register')"
              >Sign up</lib-link
            >
          } @else {
            <lib-link href="/settings" variant="ghost" (click)="navigateTo($event, '/settings')"
              >Settings</lib-link
            >
          }
          <rw-theme-toggle [(theme)]="theme" />
        </nav>
      </header>
      <main>
        <router-outlet />
      </main>
    </div>
  `,
})
export class App {
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);

  /** The page's Theme; the toggle in the header owns neither state nor copy. */
  readonly theme = signal<Theme>('light');

  /**
   * Whether no session exists — the shell's navigation reads this to offer
   * Sign in / Sign up or Settings. Protected, not private: the template
   * binds it (strictTemplates rejects private reads).
   */
  protected readonly signedOut = computed(() => this.session.user() === null);

  /**
   * The wrapper's Theme attribute, straight from the Theme value: dark
   * activates the Semantic tier's overrides, light removes the attribute
   * entirely. No translation table — the value mirrors the selector.
   */
  protected readonly themeAttr = computed(() => (this.theme() === 'dark' ? 'dark' : null));

  /**
   * SPA navigation for the header links: the anchor's native navigation is
   * cancelled and the Router swaps the screen inside the outlet instead.
   */
  protected navigateTo(event: MouseEvent, path: string): void {
    // Modified clicks belong to the browser (new tab/window via href) —
    // the same passthrough RouterLink applies to its own anchors.
    if (event.button !== 0 || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) {
      return;
    }
    event.preventDefault();
    void this.router.navigate([path]);
  }
}
