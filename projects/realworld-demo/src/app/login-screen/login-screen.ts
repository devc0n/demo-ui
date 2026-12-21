import { Component } from '@angular/core';

/**
 * The sign-in route's stub screen (ticket 03): the shell's header navigation
 * lands here and the route lazy-loads, proving the wiring end to end. The
 * real screen — Signal Forms over the User session — lands with ticket 06
 * and replaces this stub.
 */
@Component({
  selector: 'rw-login-screen',
  template: `
    <h1>Sign in</h1>
    <p>
      Stub screen: Users sign in here to reach their Feed; the sign-in form lands with ticket 06.
    </p>
  `,
})
export class LoginScreen {}
