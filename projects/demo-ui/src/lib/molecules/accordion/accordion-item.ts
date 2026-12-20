import { Component, DestroyRef, effect, inject, input, model } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CDK_ACCORDION, CdkAccordionItem } from '@angular/cdk/accordion';
import { _IdGenerator } from '@angular/cdk/a11y';
import { Icon } from '../../atoms/icon/icon';

/**
 * Accordion Item — the Molecule's item, extending the CDK accordion-item
 * directive (documented to be extended and decorated as a component).
 *
 * The CDK owns the state engine: the `expanded` property with its
 * `expandedChange`/`opened`/`closed` events, single-open coordination via the
 * unique-selection dispatcher, and the `disabled` gate on toggle()/open()/
 * close(). This component renders that state: a header button carrying the
 * chevron icon and the title, and a `region` panel for the projected content.
 * Collapsed content is removed from the tab order and the accessibility tree
 * with the `inert` attribute on the panel body — clipping it visually is not
 * enough for WCAG focus management when panels project arbitrary markup.
 * The ARIA contract mirrors Material: the header exposes aria-expanded and
 * points aria-controls at the panel; the panel is a labelled region whose
 * aria-labelledby points back at the header.
 *
 * DI note: the item self-provides `CDK_ACCORDION` as undefined (mirroring
 * Material's panel) and the CDK injects it with `skipSelf`, so an item
 * outside any accordion still works standalone, while inside a container the
 * ancestor's `useExisting` provider wins.
 */
@Component({
  selector: 'lib-accordion-item',
  styleUrl: './accordion-item.css',
  imports: [Icon],
  providers: [{ provide: CDK_ACCORDION, useValue: undefined }],
  template: `
    <button
      type="button"
      class="lib-accordion-header"
      [id]="headerId"
      [attr.aria-controls]="id"
      [attr.aria-expanded]="expanded"
      [disabled]="disabled"
      (click)="toggle()"
    >
      <lib-icon [name]="expanded ? 'chevron-up' : 'chevron-down'" />
      <span class="lib-accordion-title">{{ title() }}</span>
    </button>
    <div
      class="lib-accordion-panel"
      role="region"
      [id]="id"
      [attr.aria-labelledby]="headerId"
      [class.lib-accordion-panel--open]="expanded"
    >
      <div class="lib-accordion-panel-body" [attr.inert]="expanded ? null : ''">
        <ng-content />
      </div>
    </div>
  `,
})
export class AccordionItem extends CdkAccordionItem {
  /** The item's heading, rendered as the header button's label. */
  readonly title = input.required<string>();

  /**
   * Two-way-bindable open state. Bridged to the CDK's `expanded` property and
   * events in both directions (see the bridge below).
   */
  readonly isOpen = model(false);

  /**
   * The header's element id: the panel region is labelled by it
   * (aria-labelledby), mirroring Material's header/panel wiring.
   */
  readonly headerId = inject(_IdGenerator).getId('lib-accordion-header-');

  constructor() {
    super();

    const destroyRef = inject(DestroyRef);

    // Consumer → CDK: every isOpen change writes the inherited `expanded`
    // setter. Its same-value guard makes the round-trip below loop-free.
    effect(() => {
      this.expanded = this.isOpen();
    });

    // CDK → consumer: header clicks, openAll()/closeAll() and single-open
    // coordination all surface as expandedChange, which feeds the model().
    // The CDK never completes the stream on destroy, so the subscription is
    // torn down with the component.
    this.expandedChange.pipe(takeUntilDestroyed(destroyRef)).subscribe((expanded) => {
      this.isOpen.set(expanded);
    });
  }
}
