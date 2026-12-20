import type { Meta, StoryObj } from '@storybook/angular-vite';
import { Icon, type IconName } from './icon';

const meta: Meta<Icon> = {
  title: 'Atoms/Icon',
  component: Icon,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        story:
          'Icon atom: hand-rolled lucide-style stroke SVGs rendered inline — no external icon ' +
          'dependency. Icons inherit colour from the surrounding text via `currentColor` and ' +
          'take their size from the `--lib-icon-size` Component-tier token (default: ' +
          '`var(--font-size-base)`). Decorative by default — the svg is `aria-hidden` because ' +
          'meaningful icons in this library are paired with visible text. The AllIcons story ' +
          'renders every icon in both Themes at once: the dark panel is pinned with ' +
          '`data-theme="dark"` on its wrapper; the light panel follows the themes switcher ' +
          '(light is the default, no attribute needed).',
      },
    },
  },
};

export default meta;
type Story = StoryObj<Icon>;

const ICON_NAMES: readonly IconName[] = [
  'chevron-down',
  'chevron-up',
  'check',
  'x',
  'plus',
  'minus',
  'search',
  'arrow-right',
  'triangle-alert',
  'external-link',
];

const iconsMarkup = ICON_NAMES.map((name) => `<lib-icon name="${name}" />`).join('');

const panelStyle = 'display: flex; flex-wrap: wrap; gap: var(--space-5); align-items: center';
const labelStyle =
  'margin: 0 0 var(--space-3); font-size: var(--font-size-sm); color: var(--muted-foreground)';

/** All ten icons of the typed union at the token size, in both Themes. */
export const AllIcons: Story = {
  render: () => ({
    template: `
      <div style="display: flex; flex-direction: column; gap: var(--space-5); color: var(--foreground)">
        <section>
          <h3 style="${labelStyle}">Light theme (default)</h3>
          <div style="${panelStyle}">${iconsMarkup}</div>
        </section>
        <section
          data-theme="dark"
          style="background: var(--background); color: var(--foreground); padding: var(--space-5); border-radius: var(--radius-lg)"
        >
          <h3 style="${labelStyle}">Dark theme</h3>
          <div style="${panelStyle}">${iconsMarkup}</div>
        </section>
      </div>
    `,
  }),
};

/** currentColor in action: each icon picks up the colour of its text. */
export const InheritsTextColor: Story = {
  render: () => ({
    template: `
      <div
        style="display: flex; flex-direction: column; gap: var(--space-4); font-size: var(--font-size-lg)"
      >
        <p style="color: var(--foreground); margin: 0">
          Default text: <lib-icon name="arrow-right" /> inherits --foreground.
        </p>
        <p style="color: var(--primary); margin: 0">
          Primary text: <lib-icon name="arrow-right" /> inherits --primary.
        </p>
        <p style="color: var(--muted-foreground); margin: 0">
          Muted text: <lib-icon name="search" /> inherits --muted-foreground.
        </p>
        <p style="color: var(--destructive); margin: 0">
          Destructive text: <lib-icon name="triangle-alert" /> inherits --destructive.
        </p>
      </div>
    `,
  }),
};
