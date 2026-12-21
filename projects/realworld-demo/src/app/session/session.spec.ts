import { TestBed } from '@angular/core/testing';
import type { components } from '../../../../../contracts/api';
import { SessionService } from './session';

// The contract-typed fixture (ADR 0002): the session stores the whole User —
// token included — so the fixture is the exact shape the service persists.
const userFixture: components['schemas']['User'] = {
  email: 'jake@jake.jake',
  token: 'token_0162c29ee88663f7d35d8cfa43bd8258',
  username: 'jake',
  bio: null,
  image: null,
};

/**
 * The session's contract with the outside world is storage: signIn writes,
 * the next boot reads (the acceptance criterion "the session survives page
 * reloads" is exactly this pair). The specs assert through real
 * localStorage — the one fake-free seam — so a key or shape change fails
 * here, not in the browser.
 */
describe('SessionService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('boots signed out when nothing is stored', () => {
    const session = TestBed.inject(SessionService);
    expect(session.user()).toBeNull();
  });

  it('boots signed in from a session an earlier visit stored', () => {
    localStorage.setItem('rw-session', JSON.stringify(userFixture));
    const session = TestBed.inject(SessionService);
    expect(session.user()).toEqual(userFixture);
  });

  it('treats corrupt storage as signed out instead of crashing the boot', () => {
    localStorage.setItem('rw-session', 'not json');
    const session = TestBed.inject(SessionService);
    expect(session.user()).toBeNull();
  });

  it('treats storage that is not a User object as signed out', () => {
    localStorage.setItem('rw-session', '"just a string"');
    const session = TestBed.inject(SessionService);
    expect(session.user()).toBeNull();
  });

  it('signIn publishes the User and stores it verbatim for the next boot', () => {
    const session = TestBed.inject(SessionService);
    session.signIn(userFixture);
    expect(session.user()).toEqual(userFixture);
    expect(localStorage.getItem('rw-session')).toBe(JSON.stringify(userFixture));
  });
});
