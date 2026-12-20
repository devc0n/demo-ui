import { Component } from '@angular/core';
import { CDK_ACCORDION, CdkAccordion } from '@angular/cdk/accordion';

/**
 * Accordion Molecule container.
 *
 * Extends the CDK accordion directive, which owns the expansion state engine:
 * single-open coordination by default (`multi` is false), `multi` opt-in for
 * several panels open at once, and `openAll()`/`closeAll()` (the former only
 * acts when `multi`). The CDK provides no DOM, animation or ARIA — those are
 * this library's responsibility, in the item.
 *
 * DI note: the CDK root-provides the `UniqueSelectionDispatcher` and the id
 * generator its items inject, so no extra providers are needed. Like Material
 * does for its own token, the container re-provides `CDK_ACCORDION` to itself
 * so items always resolve this subclass instance.
 */
@Component({
  selector: 'lib-accordion',
  styleUrl: './accordion.css',
  providers: [{ provide: CDK_ACCORDION, useExisting: Accordion }],
  template: `<ng-content />`,
})
export class Accordion extends CdkAccordion {}
