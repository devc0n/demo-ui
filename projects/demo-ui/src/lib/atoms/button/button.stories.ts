import type { Meta, StoryObj } from '@storybook/angular-vite';
import { Button } from './button';
import type { ButtonSize, ButtonVariant } from './button';
import { VARIANTS, headingStyle, darkPanelStyle } from '../../story-shared';

const meta: Meta<Button> = {
  title: 'Atoms/Button',
  component: Button,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        story:
          'The Button Atom, styled shadcn-inspired from Design tokens alone (ADR 0001): variant surfaces, ' +
          'hover and focus states, radii and sizes all resolve through the Component and Semantic tiers, ' +
          'so nothing here needs a dark-mode-specific rule. The showcase renders the full ' +
          'variant × size × disabled matrix, plus the busy state — the Confirm dialog shows its ' +
          'pending Confirm button this way; use the themes switcher to verify both Themes ' +
          '(light is the default; dark activates via `data-theme="dark"` on an ancestor).',
      },
    },
  },
};

export default meta;
type Story = StoryObj<Button>;

const sizes: readonly ButtonSize[] = ['sm', 'md', 'lg'];

/**
 * Every size of one variant, enabled and disabled side by side.
 *
 * The disabled half needs an explicit `[disabled]="true"` binding: a bare
 * `disabled` attribute on a component element reaches the signal input as
 * the empty string, which is falsy — HTML's boolean-attribute semantics
 * ("presence means true") only apply to native elements, not components.
 */
const buttonsFor = (variant: ButtonVariant): string =>
  sizes
    .flatMap((size) => [
      `<lib-button variant="${variant}" size="${size}">Button</lib-button>`,
      `<lib-button variant="${variant}" size="${size}" [disabled]="true">Button</lib-button>`,
    ])
    .join('\n      ');

export const Combinations: Story = {
  render: () => ({
    template: `
      <div
        style="display: flex; flex-direction: column; gap: var(--space-6); font-family: system-ui, sans-serif"
      >
        ${VARIANTS.map(
          (variant) => `
        <section style="display: flex; flex-direction: column; gap: var(--space-3)">
          <h2
            style="margin: 0; font-size: var(--font-size-sm); color: var(--muted-foreground)"
          >
            ${variant}
          </h2>
          <div
            style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3)"
          >
            ${buttonsFor(variant)}
          </div>
        </section>`,
        ).join('')}
      </div>
    `,
  }),
};

/**
 * The busy state: activation by click and keyboard is refused, the button
 * exposes aria-busy="true", and it stays a keyboard focus stop — unlike
 * disabled, which drops focus to the page. The Confirm dialog shows its
 * pending Confirm button this way, so a keyboard user keeps their place
 * while the request is in flight.
 *
 * The busy half needs an explicit `[busy]="true"` binding for the same
 * reason the disabled half does: a bare `busy` attribute on a component
 * element reaches the signal input as the empty string, which is falsy —
 * HTML's boolean-attribute semantics only apply to native elements.
 */
const busyPairFor = (variant: ButtonVariant): string =>
  `<lib-button variant="${variant}">Button</lib-button>
      <lib-button variant="${variant}" [busy]="true">Button</lib-button>`;

/** The busy state in both Themes at once. */
export const Busy: Story = {
  render: () => ({
    template: `
      <div
        style="display: flex; flex-direction: column; gap: var(--space-5); font-family: system-ui, sans-serif"
      >
        <section>
          <h3 style="${headingStyle}">Light theme (default)</h3>
          <p
            style="margin: 0 0 var(--space-3); font-size: var(--font-size-sm); color: var(--muted-foreground)"
          >
            A busy Button refuses click and keyboard activation and exposes
            aria-busy="true", but stays focusable and keeps the focus it
            holds — focus a busy button and press Enter: nothing happens.
            Styling de-emphasises the surface through the muted token pair,
            so both Themes resolve it with no dark-mode-specific rule.
          </p>
          <div
            style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3)"
          >
            ${VARIANTS.map((variant) => busyPairFor(variant)).join('\n          ')}
          </div>
        </section>
        <section data-theme="dark" style="${darkPanelStyle}">
          <h3 style="${headingStyle}">Dark theme</h3>
          <div
            style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3)"
          >
            ${VARIANTS.map((variant) => busyPairFor(variant)).join('\n          ')}
          </div>
        </section>
      </div>
    `,
  }),
};
