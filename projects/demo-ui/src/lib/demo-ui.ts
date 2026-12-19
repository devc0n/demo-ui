import { Component, input } from '@angular/core';

@Component({
  imports: [],
  selector: 'lib-demo-ui',
  styles: ``,
  template: ` <p>{{ name() }} works!</p> `,
})
export class DemoUi {
  readonly name = input('demo-ui');
}
