import { Service, signal } from '@angular/core';
import type { components } from '../../../../../contracts/api';

type User = components['schemas']['User'];

/**
 * The storage key the session lives under. The spec names the storage, not
 * the key, so this is the app's own choice — stable once signed, because a
 * stored session is only ever read back under this same key.
 */
const SESSION_KEY = 'rw-session';

/**
 * The signed-in User's session (glossary: User). The User — token included —
 * is the session: one signal, one storage entry, no second copy.
 *
 * Reload survival comes from construction: the service is provisioned at
 * boot, and boot reads whatever an earlier visit stored, so a visitor who
 * registered or signed in yesterday lands signed in today. Storage is the
 * service's own concern; no other file reads or writes the session (the
 * transport reads it through `user()`, the one typed door).
 */
@Service()
export class SessionService {
  /** The signed-in User, or null while signed out. */
  readonly user = signal<User | null>(this.readStoredSession());

  /**
   * Sign in: publish the User and persist it verbatim, so the next boot of
   * the app restores the same session from storage.
   */
  signIn(user: User): void {
    this.user.set(user);
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  }

  /**
   * Replace the stored session User after an account update (ticket 12):
   * the API's canonical User lands in both halves — the signal and storage —
   * so the session reflects the change and the next boot reads back what
   * the User now maintains.
   */
  updateUser(user: User): void {
    this.user.set(user);
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  }

  /**
   * End the session (ticket 12): reset the signal and clear storage, so
   * signed-out readers see the change now and the next boots see it too.
   * Logout is client-side — the API has no revoke endpoint — and the
   * transport's token injection stops by itself, because it reads this
   * signal on every request and a null User carries no token.
   */
  signOut(): void {
    this.user.set(null);
    localStorage.removeItem(SESSION_KEY);
  }

  /**
   * The stored session, if any. Storage that is not a User object — corrupt
   * JSON, or JSON that isn't an object — reads as signed out rather than
   * crashing the boot: a broken session is a reason to sign in again, never
   * a reason the app refuses to start.
   */
  private readStoredSession(): User | null {
    const stored = localStorage.getItem(SESSION_KEY);
    if (stored === null) {
      return null;
    }
    try {
      const parsed: unknown = JSON.parse(stored);
      if (typeof parsed !== 'object' || parsed === null) {
        return null;
      }
      return parsed as User;
    } catch {
      return null;
    }
  }
}
