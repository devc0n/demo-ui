import type { Meta, StoryObj } from '@storybook/angular-vite';
import { Button } from './button';
import type { ButtonSize, ButtonVariant } from './button';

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
          'variant × size × disabled matrix; use the themes switcher to verify both Themes ' +
          '(light is the default; dark activates via `data-theme="dark"` on an ancestor).',
      },
    },
  },
};

export default meta;
type Story = StoryObj<Button>;

const variants: readonly ButtonVariant[] = [
  'default',
  'secondary',
  'outline',
  'ghost',
  'destructive',
];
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
        ${variants
          .map(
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
          )
          .join('')}
      </div>
    `,
  }),
};
