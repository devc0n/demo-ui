import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/**
 * The application shell (ticket 02): one router outlet that swaps screens as
 * routes change. It owns no state — screens own theirs — and `npm run dev`
 * boots it through main.ts. Kept inline: there is no template logic here.
 */
@Component({
  selector: 'rw-root',
  imports: [RouterOutlet],
  template: `<router-outlet />`,
})
export class App {}
