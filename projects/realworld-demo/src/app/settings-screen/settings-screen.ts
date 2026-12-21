import { Component } from '@angular/core';

/**
 * The settings placeholder (ticket 06): the guarded destination the
 * signed-in shell's navigation targets. The real settings screen lands with
 * ticket 12; this stub exists so the guard and the signed-in navigation are
 * exercised end-to-end now — the ticket-03 stub-screen precedent.
 */
@Component({
  selector: 'rw-settings-screen',
  template: `
    <h1>Settings</h1>
    <p>Placeholder screen: the account settings land with a later ticket.</p>
  `,
})
export class SettingsScreen {}
