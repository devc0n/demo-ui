import { Component } from '@angular/core';

/**
 * The sign-up route's stub screen (ticket 03): the shell's header navigation
 * lands here and the route lazy-loads, proving the wiring end to end. The
 * real screen — Signal Forms registering a User — lands with ticket 06 and
 * replaces this stub.
 */
@Component({
  selector: 'rw-register-screen',
  template: `
    <h1>Sign up</h1>
    <p>
      Stub screen: Users register here to create their account; the sign-up form lands with ticket
      06.
    </p>
  `,
})
export class RegisterScreen {}
